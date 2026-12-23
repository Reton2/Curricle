import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { IndexedResource, Program } from '../../core/api/models/curriculum.model';
import { CourseStats } from '../../core/api/models/stats.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { StatsApiService } from '../../core/api/services/stats-api.service';

@Component({
  selector: 'app-library-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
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
            <article class="flex flex-col justify-between rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
              <div>
                <div class="flex items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
                  <span class="small-caps font-mono">{{ kindLabel(item.resource.kind) }}</span>
                  @if (item.resource.edition) {
                    <span>{{ item.resource.edition }}</span>
                  }
                </div>
                <h2 class="mt-1 font-serif text-lg font-semibold text-[var(--ink)]">
                  @if (item.resource.url) {
                    <a
                      [href]="item.resource.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="hover:text-[var(--accent)] hover:underline"
                    >
                      {{ item.resource.title }} ↗
                    </a>
                  } @else {
                    {{ item.resource.title }}
                  }
                </h2>
                <p class="mt-1 text-xs text-[var(--ink-muted)]">
                  {{ item.resource.authors.join(', ') }}
                  @if (item.resource.institution) {
                    · {{ item.resource.institution }}
                  }
                </p>
              </div>

              @if (item.used_by.length > 0) {
                <div class="mt-3 flex flex-wrap gap-1.5">
                  @for (u of item.used_by; track u.course_id) {
                    <a
                      [routerLink]="['/courses', u.course_slug]"
                      class="rounded bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)] hover:text-[var(--accent)]"
                    >
                      {{ u.course_title }}
                    </a>
                  }
                </div>
              }
            </article>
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
