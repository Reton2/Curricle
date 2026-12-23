import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, forkJoin, Subject, switchMap } from 'rxjs';
import { IndexedResource, Program } from '../../core/api/models/curriculum.model';
import { CourseStats } from '../../core/api/models/stats.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';
import { taxonomyLabel } from '../../core/utils/taxonomy';

@Injectable()
export class LibraryStore {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly statsApi = inject(StatsApiService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly refresh$ = new Subject<void>();

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly program = signal<Program | null>(null);
  readonly resources = signal<IndexedResource[]>([]);
  readonly courses = signal<CourseStats[]>([]);
  readonly query = signal('');
  readonly selectedKind = signal('');
  readonly selectedCourse = signal('');

  readonly kinds = computed(() => {
    const tax = this.program()?.taxonomies.resource_kinds;
    const seen = new Set(this.resources().map((r) => r.resource.kind));
    return Array.from(seen).map((id) => ({ id, label: taxonomyLabel(tax, id) }));
  });

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const kind = this.selectedKind();
    const courseId = this.selectedCourse();
    return this.resources().filter((item) => {
      if (kind && item.resource.kind !== kind) return false;
      if (courseId && !item.used_by.some((u) => u.course_id === courseId)) return false;
      if (q) {
        const hay = [
          item.resource.title,
          item.resource.authors.join(' '),
          item.resource.institution ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  constructor() {
    this.refresh$
      .pipe(
        switchMap(() => {
          this.loading.set(true);
          this.error.set(null);
          return forkJoin({
            program: this.curriculumApi.getProgram(),
            resources: this.curriculumApi.listResources(),
            stats: this.statsApi.get(),
          }).pipe(
            catchError(() => {
              this.error.set('Failed to load resource library.');
              this.loading.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ program, resources, stats }) => {
        this.program.set(program);
        this.resources.set(resources);
        this.courses.set(stats.courses);
        this.loading.set(false);
      });
  }

  load(): void {
    this.refresh$.next();
  }

  kindLabel(kind: string): string {
    return taxonomyLabel(this.program()?.taxonomies.resource_kinds, kind);
  }
}
