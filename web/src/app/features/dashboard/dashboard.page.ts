import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { KatexPipe } from '../../shared/pipes/katex.pipe';
import { CourseFolioCardComponent } from './components/course-folio-card.component';
import { DashboardStore } from './dashboard.store';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormsModule, KatexPipe, CourseFolioCardComponent],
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
                class="flex flex-col justify-between gap-4 rounded-md border border-[var(--accent)] bg-[var(--accent-soft)] p-5 sm:flex-row sm:items-center"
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
                  class="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Open Lesson →
                </a>
              </section>
            }

            <section class="space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    (click)="store.filter.set('all')"
                    [class]="pillClass(store.filter() === 'all')"
                  >
                    All Plans
                  </button>
                  <button
                    type="button"
                    (click)="store.filter.set('ongoing')"
                    [class]="
                      store.filter() === 'ongoing'
                        ? 'h-8 cursor-pointer rounded-md bg-amber-700 px-3 text-xs font-medium text-white transition'
                        : pillInactive
                    "
                  >
                    Ongoing
                  </button>
                  @for (planKey of store.planKeys(); track planKey) {
                    <button
                      type="button"
                      (click)="store.filter.set(planKey)"
                      [class]="pillClass(store.filter() === planKey)"
                    >
                      {{ prog.taxonomies.plans[planKey].label }}
                    </button>
                  }
                  <button
                    type="button"
                    (click)="store.filter.set('completed')"
                    [class]="
                      store.filter() === 'completed'
                        ? 'h-8 cursor-pointer rounded-md bg-[var(--stamp-blue)] px-3 text-xs font-medium text-white transition'
                        : pillInactive
                    "
                  >
                    Completed
                  </button>
                  <button
                    type="button"
                    (click)="store.filter.set('review')"
                    [class]="
                      store.filter() === 'review'
                        ? 'h-8 cursor-pointer rounded-md bg-rose-700 px-3 text-xs font-medium text-white transition'
                        : pillInactive
                    "
                  >
                    Needs Review
                  </button>
                </div>

                <div class="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Filter by track"
                    [ngModel]="selectedTrack()"
                    (ngModelChange)="selectedTrack.set($event)"
                    class="h-8 cursor-pointer rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="all">All Tracks</option>
                    @for (tKey of trackKeys(); track tKey) {
                      <option [value]="tKey">{{ prog.taxonomies.tracks[tKey].label }}</option>
                    }
                  </select>
                  <span class="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    {{ visibleCourses().length }}
                    {{ visibleCourses().length === 1 ? 'folio' : 'folios' }} ·
                    {{ visibleHours() }}h
                  </span>
                </div>
              </div>

              @if (visibleCourses().length === 0) {
                <div
                  class="rounded-md border border-dashed border-[var(--rule-strong)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--ink-muted)]"
                >
                  No courses match the selected filters.
                </div>
              } @else {
                <div class="grid gap-6 md:grid-cols-2">
                  @for (course of visibleCourses(); track course.courseId; let idx = $index) {
                    <app-course-folio-card
                      [course]="course"
                      [orderNumber]="orderByCourseId()[course.courseId] ?? idx + 1"
                      [taxonomies]="prog.taxonomies"
                    />
                  }
                </div>
              }
            </section>
          </div>
        }
      }
    }
  `,
})
export class DashboardPage implements OnInit {
  readonly store = inject(DashboardStore);
  readonly selectedTrack = signal('all');

  readonly pillInactive =
    'h-8 cursor-pointer rounded-md border border-[var(--rule)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--rule-strong)] hover:text-[var(--ink)]';

  readonly trackKeys = computed(() => {
    const prog = this.store.program();
    return prog ? Object.keys(prog.taxonomies.tracks) : [];
  });

  readonly orderByCourseId = computed(() => {
    const map: Record<string, number | undefined> = {};
    (this.store.stats()?.courses ?? []).forEach((c, i) => {
      map[c.courseId] = i + 1;
    });
    return map;
  });

  readonly visibleCourses = computed(() => {
    const track = this.selectedTrack();
    const list = this.store.filteredCourses();
    return track === 'all' ? list : list.filter((c) => c.track === track);
  });

  readonly visibleHours = computed(() =>
    this.visibleCourses().reduce((sum, c) => sum + c.estimatedHours, 0)
  );

  ngOnInit(): void {
    this.store.load();
  }

  pillClass(active: boolean): string {
    return active
      ? 'h-8 cursor-pointer rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white transition'
      : this.pillInactive;
  }
}
