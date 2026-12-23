import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Program } from '../../core/api/models/curriculum.model';
import { CourseStats, ProgramStats } from '../../core/api/models/stats.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';

export type DashboardFilter = 'all' | 'ongoing' | 'completed' | 'review' | string;

@Injectable()
export class DashboardStore {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly statsApi = inject(StatsApiService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly program = signal<Program | null>(null);
  readonly stats = signal<ProgramStats | null>(null);
  readonly filter = signal<DashboardFilter>('all');

  readonly planKeys = computed(() => {
    const prog = this.program();
    return prog ? Object.keys(prog.taxonomies.plans) : [];
  });

  readonly filteredCourses = computed<CourseStats[]>(() => {
    const courses = this.stats()?.courses ?? [];
    const active = this.filter();
    switch (active) {
      case 'all':
        return courses;
      case 'ongoing':
        return courses.filter(
          (c) => (c.doneLessons > 0 || c.inProgress > 0) && c.doneLessons < c.totalLessons
        );
      case 'completed':
        return courses.filter((c) => c.totalLessons > 0 && c.doneLessons === c.totalLessons);
      case 'review':
        return courses.filter((c) => c.needsReview > 0);
      default:
        return courses.filter((c) => c.plan === active);
    }
  });

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      program: this.curriculumApi.getProgram(),
      stats: this.statsApi.get(),
    }).subscribe({
      next: ({ program, stats }) => {
        this.program.set(program);
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load curriculum dashboard.');
        this.loading.set(false);
      },
    });
  }
}
