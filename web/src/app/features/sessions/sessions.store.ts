import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Course, Program } from '../../core/api/models/curriculum.model';
import { SessionRequest, StudySession } from '../../core/api/models/tracking.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { ToastService } from '../../core/services/toast.service';

export interface WeeklyHabitBucket {
  label: string;
  startDate: string;
  minutes: number;
  hours: number;
  pctOfTarget: number;
}

function getMondayISO(d: Date): string {
  const copy = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = copy.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diff);
  return copy.toISOString().slice(0, 10);
}

@Injectable()
export class SessionsStore {
  private readonly sessionApi = inject(SessionApiService);
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly program = signal<Program | null>(null);
  readonly courses = signal<Course[]>([]);
  readonly sessions = signal<StudySession[]>([]);
  readonly courseFilter = signal('');

  readonly filteredSessions = computed(() => {
    const cid = this.courseFilter();
    const list = this.sessions();
    return cid ? list.filter((s) => s.courseId === cid) : list;
  });

  readonly totalMinutes = computed(() =>
    this.filteredSessions().reduce((sum, s) => sum + s.minutes, 0)
  );

  readonly weeklyTargetHours = computed(() => this.program()?.weekly_hour_target ?? 10);

  readonly fourWeekHabit = computed<WeeklyHabitBucket[]>(() => {
    const targetMin = this.weeklyTargetHours() * 60;
    const now = new Date();
    const buckets: WeeklyHabitBucket[] = [];

    for (let i = 3; i >= 0; i--) {
      const ref = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i * 7));
      const monday = getMondayISO(ref);
      const end = new Date(Date.parse(monday) + 6 * 86_400_000).toISOString().slice(0, 10);
      const mins = this.sessions()
        .filter((s) => s.sessionDate >= monday && s.sessionDate <= end)
        .reduce((sum, s) => sum + s.minutes, 0);
      buckets.push({
        label: i === 0 ? 'This week' : monday.slice(5),
        startDate: monday,
        minutes: mins,
        hours: Math.round((mins / 60) * 10) / 10,
        pctOfTarget: Math.min(100, Math.round((mins / Math.max(1, targetMin)) * 100)),
      });
    }
    return buckets;
  });

  load(): void {
    this.loading.set(true);
    forkJoin({
      program: this.curriculumApi.getProgram(),
      courses: this.curriculumApi.listCourses(),
      sessions: this.sessionApi.list(),
    }).subscribe({
      next: ({ program, courses, sessions }) => {
        this.program.set(program);
        this.courses.set(courses);
        this.sessions.set(sessions);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Failed to load study sessions.');
        this.loading.set(false);
      },
    });
  }

  logSession(req: SessionRequest): void {
    this.sessionApi.create(req).subscribe({
      next: (saved) => {
        this.sessions.update((list) => [saved, ...list]);
        this.toast.info(`Logged ${saved.minutes}m session.`);
      },
      error: () => this.toast.error('Failed to log study session.'),
    });
  }

  updateSession(id: number, req: SessionRequest): void {
    this.sessionApi.update(id, req).subscribe({
      next: (saved) => {
        this.sessions.update((list) => list.map((s) => (s.id === id ? saved : s)));
        this.toast.info('Session updated.');
      },
      error: () => this.toast.error('Failed to update study session.'),
    });
  }

  deleteSession(id: number): void {
    this.sessionApi.delete(id).subscribe({
      next: () => {
        this.sessions.update((list) => list.filter((s) => s.id !== id));
      },
      error: () => this.toast.error('Failed to delete study session.'),
    });
  }
}
