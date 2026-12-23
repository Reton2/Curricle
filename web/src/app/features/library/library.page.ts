import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { IndexedResource, Program } from '../../core/api/models/curriculum.model';
import { CourseStats } from '../../core/api/models/stats.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';
import { ResourceCardComponent } from './components/resource-card.component';

@Component({
  selector: 'app-library-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, ResourceCardComponent],
  template: `
    <div class="space-y-6">
      <div class="editorial-rule pb-5">
        <h1 class="heading-double font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Resource Library
        </h1>
        <p class="mt-2 text-sm text-[var(--ink-muted)]">
          All books, open courses, papers, and video series referenced across the curriculum.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <input
          type="search"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
          placeholder="Search title, author, institution..."
          class="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm sm:w-72"
        />

        <select
          [ngModel]="selectedKind()"
          (ngModelChange)="selectedKind.set($event)"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
        >
          <option value="">All types</option>
          @for (k of kinds(); track k.id) {
            <option [value]="k.id">{{ k.label }}</option>
          }
        </select>

        <select
          [ngModel]="selectedCourse()"
          (ngModelChange)="selectedCourse.set($event)"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
        >
          <option value="">All courses</option>
          @for (c of courses(); track c.courseId) {
            <option [value]="c.courseId">{{ c.title }}</option>
          }
        </select>
      </div>

      @if (loading()) {
        <p class="text-sm text-[var(--ink-muted)]">Loading library...</p>
      } @else {
        <div class="grid gap-4 sm:grid-cols-2">
          @for (item of filtered(); track item.id) {
            <app-resource-card [item]="item" [kindLabel]="kindLabel(item.resource.kind)" />
          } @empty {
            <p class="col-span-full py-8 text-center text-sm text-[var(--ink-subtle)]">
              No matching resources found.
            </p>
          }
        </div>
      }
    </div>
  `,
})
export class LibraryPage implements OnInit {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly statsApi = inject(StatsApiService);

  readonly loading = signal(true);
  readonly program = signal<Program | null>(null);
  readonly resources = signal<IndexedResource[]>([]);
  readonly courses = signal<CourseStats[]>([]);
  readonly query = signal('');
  readonly selectedKind = signal('');
  readonly selectedCourse = signal('');

  readonly kinds = computed(() => {
    const tax = this.program()?.taxonomies.resource_kinds ?? {};
    const seen = new Set(this.resources().map((r) => r.resource.kind));
    return Array.from(seen).map((id) => ({ id, label: tax[id]?.label ?? id }));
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

  ngOnInit(): void {
    forkJoin({
      program: this.curriculumApi.getProgram(),
      resources: this.curriculumApi.listResources(),
      stats: this.statsApi.get(),
    }).subscribe({
      next: ({ program, resources, stats }) => {
        this.program.set(program);
        this.resources.set(resources);
        this.courses.set(stats.courses);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  kindLabel(kind: string): string {
    return this.program()?.taxonomies.resource_kinds[kind]?.label ?? kind;
  }
}
