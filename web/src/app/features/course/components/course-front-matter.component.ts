import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Course, IndexedResource } from '../../../core/api/models/curriculum.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';

@Component({
  selector: 'app-course-front-matter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, KatexPipe],
  template: `
    <div class="editorial-rule pb-6">
      <a routerLink="/" class="text-xs text-[var(--ink-subtle)] hover:text-[var(--accent)]">
        ← Dashboard
      </a>
      <div class="mt-2 flex flex-wrap items-baseline justify-between gap-3">
        <h1 class="heading-double font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          {{ course().title }}
        </h1>
        <span class="font-mono text-xs text-[var(--ink-muted)]">
          {{ course().duration_weeks }}w · {{ course().total_hours }}h ·
          {{ doneLessons() }}/{{ totalLessons() }} ({{ completionPct() }}%)
        </span>
      </div>

      <p class="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">{{ course().motivation }}</p>

      @if (course().learning_outcomes.length > 0) {
        <div class="mt-4">
          <h2 class="small-caps font-mono text-xs font-semibold text-[var(--ink-subtle)]">
            Learning Outcomes
          </h2>
          <ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[var(--ink-muted)]">
            @for (lo of course().learning_outcomes; track lo) {
              <li [innerHTML]="lo | katex"></li>
            }
          </ul>
        </div>
      }

      @if (
        course().primary_resources.length > 0 ||
        course().supplementary_resources.length > 0 ||
        course().optional_open_courses.length > 0
      ) {
        <div class="mt-5 grid gap-3 sm:grid-cols-2">
          @if (course().primary_resources.length > 0) {
            <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3 text-xs">
              <div class="small-caps font-mono font-semibold text-[var(--ink-subtle)]">
                Primary Resources
              </div>
              <ul class="mt-1.5 space-y-1 text-[var(--ink-muted)]">
                @for (ref of course().primary_resources; track ref.resource_id) {
                  <li>
                    <span class="font-medium text-[var(--ink)]">
                      {{ resourcesById()[ref.resource_id]?.resource?.title ?? ref.resource_id }}
                    </span>
                    @if (ref.focus) {
                      — {{ ref.focus }}
                    }
                  </li>
                }
              </ul>
            </div>
          }
          @if (
            course().supplementary_resources.length > 0 ||
            course().optional_open_courses.length > 0
          ) {
            <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3 text-xs">
              <div class="small-caps font-mono font-semibold text-[var(--ink-subtle)]">
                Supplementary &amp; Open Courses
              </div>
              <ul class="mt-1.5 space-y-1 text-[var(--ink-muted)]">
                @for (ref of course().supplementary_resources; track ref.resource_id) {
                  <li>
                    <span class="font-medium text-[var(--ink)]">
                      {{ resourcesById()[ref.resource_id]?.resource?.title ?? ref.resource_id }}
                    </span>
                    @if (ref.focus) {
                      — {{ ref.focus }}
                    }
                  </li>
                }
                @for (ref of course().optional_open_courses; track ref.resource_id) {
                  <li>
                    <span class="font-medium text-[var(--ink)]">
                      {{ resourcesById()[ref.resource_id]?.resource?.title ?? ref.resource_id }}
                    </span>
                    @if (ref.focus) {
                      — {{ ref.focus }}
                    }
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class CourseFrontMatterComponent {
  readonly course = input.required<Course>();
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
  readonly doneLessons = input.required<number>();
  readonly totalLessons = input.required<number>();
  readonly completionPct = input.required<number>();
}
