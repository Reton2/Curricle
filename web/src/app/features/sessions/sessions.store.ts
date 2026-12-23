import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Course, Program } from '../../core/api/models/curriculum.model';
import { StudySession } from '../../core/api/models/tracking.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';

@Injectable()
export class SessionsStore {
  private readonly sessionApi = inject(SessionApiService);
  private readonly curriculumApi = inject(CurriculumApiService);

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
      error: () => this.loading.set(false),
    });
  }

  logSession(lessonId: string, minutes: number, sessionDate: string, notes: string): void {
    this.sessionApi
      .create({ lessonId, minutes, sessionDate, notes: notes.trim() || null })
      .subscribe({
        next: (saved) => this.sessions.update((list) => [saved, ...list]),
      });
  }

  deleteSession(id: number): void {
    this.sessionApi.delete(id).subscribe({
      next: () => this.sessions.update((list) => list.filter((s) => s.id !== id)),
    });
  }
}
