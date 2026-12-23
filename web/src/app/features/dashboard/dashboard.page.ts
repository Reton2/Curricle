import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KatexPipe } from '../../shared/pipes/katex.pipe';
import { CourseFolioCardComponent } from './components/course-folio-card.component';
import { DashboardStore } from './dashboard.store';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, KatexPipe, CourseFolioCardComponent],
  providers: [DashboardStore],
  template: `
    @if (store.loading()) {
      <p class="text-sm text-[var(--ink-muted)]">Loading curriculum...</p>
    } @else if (store.error()) {
      <p class="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
        {{ store.error() }}
      </p>
    } @else {
      @if (store.program(); as prog) {
      @if (store.stats(); as st) {
        <div class="space-y-8">
          <section class="editorial-rule pb-6">
            <p class="small-caps font-mono text-xs text-[var(--ink-subtle)]">
              v{{ prog.version }} · Updated {{ prog.updated }}
            </p>
            <h1 class="heading-double mt-1 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              {{ prog.title }}
            </h1>
            <p class="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--ink-muted)]">
              {{ prog.description }}
            </p>

            <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3">
                <div class="text-xs text-[var(--ink-subtle)]">Progress</div>
                <div class="mt-0.5 font-serif text-xl font-semibold">
                  {{ st.doneLessons }} / {{ st.totalLessons }}
                  <span class="font-mono text-xs text-[var(--ink-muted)]">({{ st.completionPct }}%)</span>
                </div>
              </div>
              <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3">
                <div class="text-xs text-[var(--ink-subtle)]">Courses Done</div>
                <div class="mt-0.5 font-serif text-xl font-semibold">
                  {{ st.doneCourses }} / {{ st.totalCourses }}
                </div>
              </div>
              <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3">
                <div class="text-xs text-[var(--ink-subtle)]">Study Time</div>
                <div class="mt-0.5 font-serif text-xl font-semibold">
                  {{ (st.totalMinutes / 60).toFixed(1) }}h
                  <span class="font-mono text-xs text-[var(--ink-muted)]">/ {{ st.totalHours }}h</span>
                </div>
              </div>
              <div class="rounded-md border border-[var(--rule)] bg-[var(--surface)] p-3">
                <div class="text-xs text-[var(--ink-subtle)]">Needs Review</div>
                <div class="mt-0.5 font-serif text-xl font-semibold">{{ st.reviewCount }}</div>
              </div>
            </div>
          </section>

          @if (st.nextUp; as next) {
            <section
              class="flex flex-col justify-between gap-4 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div class="small-caps font-mono text-xs font-semibold text-[var(--accent)]">
                  Continue Studying · {{ next.courseTitle }} · Week {{ next.week }}
                </div>
                <div
                  class="mt-1 font-serif text-lg font-semibold text-[var(--ink)]"
                  [innerHTML]="next.lessonTitle | katex"
                ></div>
              </div>
              <a
                [routerLink]="['/courses', next.courseSlug]"
                [fragment]="next.lessonId"
                class="inline-flex shrink-0 items-center justify-center rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
              >
                Open Lesson →
              </a>
            </section>
          }

          <section class="space-y-4">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                (click)="store.filter.set('all')"
                class="rounded-md border px-3 py-1 text-xs font-medium transition"
                [class]="tabClass(store.filter() === 'all')"
              >
                All ({{ st.courses.length }})
              </button>
              @for (planKey of store.planKeys(); track planKey) {
                <button
                  type="button"
                  (click)="store.filter.set(planKey)"
                  class="rounded-md border px-3 py-1 text-xs font-medium transition"
                  [class]="tabClass(store.filter() === planKey)"
                >
                  {{ prog.taxonomies.plans[planKey].label }}
                </button>
              }
              <button
                type="button"
                (click)="store.filter.set('ongoing')"
                class="rounded-md border px-3 py-1 text-xs font-medium transition"
                [class]="tabClass(store.filter() === 'ongoing')"
              >
                Ongoing
              </button>
              <button
                type="button"
                (click)="store.filter.set('completed')"
                class="rounded-md border px-3 py-1 text-xs font-medium transition"
                [class]="tabClass(store.filter() === 'completed')"
              >
                Completed
              </button>
              <button
                type="button"
                (click)="store.filter.set('review')"
                class="rounded-md border px-3 py-1 text-xs font-medium transition"
                [class]="tabClass(store.filter() === 'review')"
              >
                Needs Review
              </button>
            </div>

            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (course of store.filteredCourses(); track course.courseId) {
                <app-course-folio-card [course]="course" [taxonomies]="prog.taxonomies" />
              } @empty {
                <p class="col-span-full py-8 text-center text-sm text-[var(--ink-subtle)]">
                  No courses match this filter.
                </p>
              }
            </div>
          </section>
        </div>
      }
    }
    }
  `,
})
export class DashboardPage implements OnInit {
  readonly store = inject(DashboardStore);

  ngOnInit(): void {
    this.store.load();
  }

  tabClass(active: boolean): string {
    return active
      ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
      : 'border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]';
  }
}
