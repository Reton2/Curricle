import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, forkJoin, Subject, switchMap } from 'rxjs';
import { Course, Program } from '../../core/api/models/curriculum.model';
import { SessionRequest, StudySession } from '../../core/api/models/tracking.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { ToastService } from '../../core/services/toast.service';

function sortSessionsDesc(list: StudySession[]): StudySession[] {
  return [...list].sort((a, b) => b.sessionDate.localeCompare(a.sessionDate) || b.id - a.id);
}

@Injectable()
export class SessionsStore {
  private readonly sessionApi = inject(SessionApiService);
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly sessionEvents = inject(SessionEventsService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly refresh$ = new Subject<void>();

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busyIds = signal<ReadonlySet<number>>(new Set());
  readonly program = signal<Program | null>(null);
  readonly courses = signal<Course[]>([]);
  readonly sessions = signal<StudySession[]>([]);
  readonly dateFrom = signal('');
  readonly dateTo = signal('');

  readonly hasDateFilter = computed(() => Boolean(this.dateFrom() || this.dateTo()));

  readonly filteredSessions = computed(() => {
    const from = this.dateFrom();
    const to = this.dateTo();
    return this.sessions().filter((s) => {
      if (from && s.sessionDate < from) return false;
      if (to && s.sessionDate > to) return false;
      return true;
    });
  });

  readonly weeklyTargetHours = computed(() => this.program()?.weeklyHourTarget ?? 10);

  readonly courseMap = computed(() => {
    const map = new Map<string, Course>();
    for (const c of this.courses()) map.set(c.id, c);
    return map;
  });

  constructor() {
    this.refresh$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set(null);
          return forkJoin({
            program: this.curriculumApi.getProgram(),
            courses: this.curriculumApi.listCourses(),
            sessions: this.sessionApi.list(),
          }).pipe(
            catchError(() => {
              this.error.set('Failed to load study sessions.');
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ program, courses, sessions }) => {
        this.program.set(program);
        this.courses.set(courses);
        this.sessions.set(sortSessionsDesc(sessions));
        this.loading.set(false);
      });

    this.sessionEvents.sessionCreated$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((saved) => this.prependSession(saved));
  }

  load(): void {
    this.refresh$.next();
  }

  prependSession(saved: StudySession): void {
    this.sessions.update((list) =>
      sortSessionsDesc([saved, ...list.filter((s) => s.id !== saved.id)])
    );
  }

  updateSession(id: number, req: SessionRequest, onDone?: () => void): void {
    this.setBusy(id, true);
    this.error.set(null);
    this.sessionApi
      .update(id, req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.sessions.update((list) =>
            sortSessionsDesc(list.map((s) => (s.id === id ? saved : s)))
          );
          this.setBusy(id, false);
          onDone?.();
        },
        error: () => {
          this.error.set('Could not save changes. Check your values and try again.');
          this.setBusy(id, false);
        },
      });
  }

  deleteSession(id: number, onDone?: () => void): void {
    this.setBusy(id, true);
    this.error.set(null);
    this.sessionApi
      .delete(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sessions.update((list) => list.filter((s) => s.id !== id));
          this.setBusy(id, false);
          onDone?.();
        },
        error: () => {
          this.error.set('Could not delete session. Please try again.');
          this.setBusy(id, false);
          this.toast.error('Failed to delete study session.');
        },
      });
  }

  private setBusy(id: number, busy: boolean): void {
    this.busyIds.update((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
