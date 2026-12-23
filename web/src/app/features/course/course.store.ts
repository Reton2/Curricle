import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, forkJoin, groupBy, mergeMap, Subject, switchMap } from 'rxjs';
import { Course, IndexedResource, Lesson, Program } from '../../core/api/models/curriculum.model';
import {
  ActiveTimer,
  CheckpointLog,
  ObjectiveProgress,
  ObjectiveStatus,
  StudySession,
} from '../../core/api/models/tracking.model';
import { CheckpointApiService } from '../../core/api/services/checkpoint-api.service';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { ProgressApiService } from '../../core/api/services/progress-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { StopwatchApiService } from '../../core/api/services/stopwatch-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { ToastService } from '../../core/services/toast.service';
import { indexBy } from '../../core/utils/collection';

interface ProgressUpdateEvent {
  lessonId: string;
  status: ObjectiveStatus;
  confidence?: number;
}

function sortCheckpointsDesc(list: CheckpointLog[]): CheckpointLog[] {
  return [...list].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt) || b.id - a.id);
}

@Injectable()
export class CourseStore {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly progressApi = inject(ProgressApiService);
  private readonly sessionApi = inject(SessionApiService);
  private readonly stopwatchApi = inject(StopwatchApiService);
  private readonly checkpointApi = inject(CheckpointApiService);
  private readonly sessionEvents = inject(SessionEventsService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly slug$ = new Subject<string>();
  private readonly progressUpdate$ = new Subject<ProgressUpdateEvent>();
  private readonly timerBusyIds = new Set<string>();

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly program = signal<Program | null>(null);
  readonly course = signal<Course | null>(null);
  readonly resourcesById = signal<Record<string, IndexedResource | undefined>>({});

  readonly progressMap = signal<Record<string, ObjectiveProgress | undefined>>({});
  readonly minutesByLesson = signal<Record<string, number | undefined>>({});
  readonly activeTimerMap = signal<Record<string, ActiveTimer | undefined>>({});
  readonly checkpointsByLesson = signal<Record<string, CheckpointLog[] | undefined>>({});
  readonly activeCheckpointLesson = signal<Lesson | null>(null);

  readonly totalLessons = computed(
    () => this.course()?.weeks.reduce((sum, w) => sum + w.lessons.length, 0) ?? 0
  );

  readonly doneLessons = computed(() => {
    const map = this.progressMap();
    let done = 0;
    for (const w of this.course()?.weeks ?? []) {
      for (const l of w.lessons) {
        if (map[l.id]?.status === 'done') done++;
      }
    }
    return done;
  });

  readonly completionPct = computed(() => {
    const total = this.totalLessons();
    return total > 0 ? Math.round((this.doneLessons() / total) * 100) : 0;
  });

  // Auto-focus priority: in_progress > review > todo; stay at top if all todo or all done
  readonly focusLessonId = computed<string | null>(() => {
    const course = this.course();
    if (!course) return null;
    const allLessons = course.weeks.flatMap((w) => w.lessons);
    if (allLessons.length === 0) return null;

    const map = this.progressMap();
    const statuses = allLessons.map((l) => map[l.id]?.status ?? 'todo');
    const allTodo = statuses.every((s) => s === 'todo');
    const allDone = statuses.every((s) => s === 'done');
    if (allTodo || allDone) return null;

    for (const priority of ['in_progress', 'review', 'todo'] as const) {
      const idx = statuses.indexOf(priority);
      if (idx !== -1) return allLessons[idx].id;
    }
    return null;
  });

  constructor() {
    this.slug$
      .pipe(
        switchMap((slug) => {
          this.resetCourseState();
          this.loading.set(true);
          this.error.set(null);
          return forkJoin({
            program: this.curriculumApi.getProgram(),
            course: this.curriculumApi.getCourseBySlug(slug),
            resources: this.curriculumApi.listResources(),
          }).pipe(
            switchMap(({ program, course, resources }) => {
              this.program.set(program);
              this.course.set(course);
              this.resourcesById.set(indexBy(resources, (r) => r.id));

              return forkJoin({
                progress: this.progressApi.list(course.id),
                sessions: this.sessionApi.list(course.id),
                timers: this.stopwatchApi.list(course.id),
                checkpoints: this.checkpointApi.list({ courseId: course.id }),
              });
            }),
            catchError(() => {
              this.resetCourseState();
              this.error.set('Course not found or failed to load.');
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ progress, sessions, timers, checkpoints }) => {
        this.applyProgress(progress);
        this.applySessions(sessions);
        this.applyTimers(timers);
        this.applyCheckpoints(checkpoints);
        this.loading.set(false);
      });

    // Serialize progress updates per lesson so rapid clicks cannot resolve out of order
    this.progressUpdate$
      .pipe(
        groupBy((ev) => ev.lessonId),
        mergeMap((lesson$) =>
          lesson$.pipe(
            switchMap((ev) =>
              this.progressApi
                .upsert({
                  objectiveId: ev.lessonId,
                  status: ev.status,
                  confidence: ev.confidence,
                })
                .pipe(
                  catchError(() => {
                    this.toast.error('Failed to save lesson progress.');
                    return EMPTY;
                  })
                )
            )
          )
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((saved) => {
        this.progressMap.update((m) => ({ ...m, [saved.objectiveId]: saved }));
      });

    this.sessionEvents.sessionCreated$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => {
        if (saved.courseId !== this.course()?.id) return;
        this.minutesByLesson.update((m) => ({
          ...m,
          [saved.lessonId]: (m[saved.lessonId] ?? 0) + saved.minutes,
        }));
      });
  }

  load(slug: string): void {
    this.slug$.next(slug);
  }

  updateProgress(lessonId: string, status: ObjectiveStatus, confidence?: number): void {
    this.progressUpdate$.next({ lessonId, status, confidence });
  }

  startTimer(lessonId: string): void {
    if (this.timerBusyIds.has(lessonId)) return;
    this.timerBusyIds.add(lessonId);
    this.stopwatchApi
      .start({ lessonId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (timer) => {
          this.timerBusyIds.delete(lessonId);
          this.activeTimerMap.update((m) => ({ ...m, [timer.lessonId]: timer }));
        },
        error: () => {
          this.timerBusyIds.delete(lessonId);
          this.toast.error('Failed to start timer.');
        },
      });
  }

  stopTimer(lessonId: string): void {
    if (this.timerBusyIds.has(lessonId)) return;
    this.timerBusyIds.add(lessonId);
    this.stopwatchApi
      .stop(lessonId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ saved, elapsedMinutes }) => {
          this.timerBusyIds.delete(lessonId);
          this.activeTimerMap.update((m) => {
            const next = { ...m };
            delete next[lessonId];
            return next;
          });
          this.minutesByLesson.update((m) => ({
            ...m,
            [saved.lessonId]: (m[saved.lessonId] ?? 0) + elapsedMinutes,
          }));
          this.toast.info(`Logged ${elapsedMinutes}m study session.`);
        },
        error: () => {
          this.timerBusyIds.delete(lessonId);
          this.toast.error('Failed to stop timer.');
        },
      });
  }

  logCheckpoint(objectiveId: string, passed: boolean, reflection: string): void {
    const trimmed = reflection.trim();
    this.checkpointApi
      .create({ objectiveId, passed, reflection: trimmed || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.checkpointsByLesson.update((m) => ({
            ...m,
            [saved.objectiveId]: sortCheckpointsDesc([saved, ...(m[saved.objectiveId] ?? [])]),
          }));
        },
        error: () => this.toast.error('Failed to log checkpoint attempt.'),
      });
  }

  deleteCheckpoint(objectiveId: string, id: number): void {
    this.checkpointApi
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.checkpointsByLesson.update((m) => ({
            ...m,
            [objectiveId]: (m[objectiveId] ?? []).filter((c) => c.id !== id),
          }));
        },
        error: () => this.toast.error('Failed to delete checkpoint log.'),
      });
  }

  private resetCourseState(): void {
    this.course.set(null);
    this.progressMap.set({});
    this.minutesByLesson.set({});
    this.activeTimerMap.set({});
    this.checkpointsByLesson.set({});
    this.activeCheckpointLesson.set(null);
    this.timerBusyIds.clear();
  }

  private applyProgress(rows: ObjectiveProgress[]): void {
    this.progressMap.set(indexBy(rows, (r) => r.objectiveId));
  }

  private applySessions(rows: StudySession[]): void {
    const mins: Record<string, number> = {};
    for (const s of rows) mins[s.lessonId] = (mins[s.lessonId] ?? 0) + s.minutes;
    this.minutesByLesson.set(mins);
  }

  private applyTimers(rows: ActiveTimer[]): void {
    this.activeTimerMap.set(indexBy(rows, (t) => t.lessonId));
  }

  private applyCheckpoints(rows: CheckpointLog[]): void {
    const grouped: Record<string, CheckpointLog[]> = {};
    for (const c of rows) {
      grouped[c.objectiveId] = [...(grouped[c.objectiveId] ?? []), c];
    }
    for (const key of Object.keys(grouped)) {
      grouped[key] = sortCheckpointsDesc(grouped[key]);
    }
    this.checkpointsByLesson.set(grouped);
  }
}
