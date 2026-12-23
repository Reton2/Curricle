import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, forkJoin, Subject, switchMap } from 'rxjs';
import { Program } from '../../core/api/models/curriculum.model';
import { CourseStats, ProgramStats } from '../../core/api/models/stats.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { isCourseCompleted, isCourseOngoing } from '../../core/utils/course-stats';

export type DashboardFilter = 'all' | 'ongoing' | 'completed' | 'review' | string;

@Injectable()
export class DashboardStore {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly statsApi = inject(StatsApiService);
  private readonly sessionEvents = inject(SessionEventsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly refresh$ = new Subject<void>();

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly program = signal<Program | null>(null);
  readonly stats = signal<ProgramStats | null>(null);
  readonly filter = signal<DashboardFilter>('all');

  readonly planKeys = computed(() => {
    const prog = this.program();
    return prog ? Object.keys(prog.taxonomies.plans) : [];
  });

  readonly ongoingCount = computed(
    () => (this.stats()?.courses ?? []).filter(isCourseOngoing).length
  );

  readonly completedCount = computed(
    () => (this.stats()?.courses ?? []).filter(isCourseCompleted).length
  );

  readonly reviewCourseCount = computed(
    () => (this.stats()?.courses ?? []).filter((c) => c.needsReview > 0).length
  );

  readonly filteredCourses = computed<CourseStats[]>(() => {
    const courses = this.stats()?.courses ?? [];
    const active = this.filter();
    return courses.filter((c) => {
      const completed = isCourseCompleted(c);
      if (active === 'completed') return completed;
      if (active === 'ongoing') return isCourseOngoing(c);
      if (active === 'review') return c.needsReview > 0;
      if (completed) return false;
      return active === 'all' || c.plan === active;
    });
  });

  constructor() {
    this.refresh$
      .pipe(
        switchMap(() => {
          this.loading.set(this.stats() === null);
          this.error.set(null);
          return forkJoin({
            program: this.curriculumApi.getProgram(),
            stats: this.statsApi.get(),
          }).pipe(
            catchError(() => {
              this.error.set('Failed to load curriculum dashboard.');
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ program, stats }) => {
        this.program.set(program);
        this.stats.set(stats);
        this.loading.set(false);
      });

    this.sessionEvents.sessionCreated$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.refresh$.next());
  }

  load(): void {
    this.refresh$.next();
  }
}
