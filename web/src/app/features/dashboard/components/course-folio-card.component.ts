import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Taxonomies } from '../../../core/api/models/curriculum.model';
import { CourseStats } from '../../../core/api/models/stats.model';
import { isCourseCompleted, isCourseOngoing } from '../../../core/utils/course-stats';
import { taxonomyLabel } from '../../../core/utils/taxonomy';
import { ProgressBarComponent, UiCardDirective } from '../../../shared/ui';

const TAB_TOP_COLOR: Record<string, string> = {
  blue: 'border-t-sky-700 dark:border-t-sky-500',
  violet: 'border-t-violet-700 dark:border-t-violet-400',
  emerald: 'border-t-emerald-800 dark:border-t-emerald-500',
  amber: 'border-t-amber-700 dark:border-t-amber-500',
  indigo: 'border-t-indigo-700 dark:border-t-indigo-400',
  rose: 'border-t-rose-700 dark:border-t-rose-400',
  teal: 'border-t-teal-700 dark:border-t-teal-400',
  cyan: 'border-t-cyan-700 dark:border-t-cyan-400',
  orange: 'border-t-orange-700 dark:border-t-orange-400',
  slate: 'border-t-stone-500 dark:border-t-stone-400',
};

@Component({
  selector: 'app-course-folio-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProgressBarComponent, UiCardDirective],
  host: { class: 'block' },
  template: `
    <a [routerLink]="['/courses', course().slug]" class="group block">
      <div class="flex items-end justify-between pl-2">
        <div
          class="inline-flex items-center gap-2 rounded-t-md border border-t-[3px] border-b-0 border-[var(--rule)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] tracking-wider uppercase transition group-hover:border-[var(--rule-strong)]"
          [class]="tabTopClass()"
        >
          <span class="font-bold text-[var(--ink)]">{{ course().courseId }}</span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span class="text-[var(--ink-muted)]">{{ trackLabel() }}</span>
        </div>
        <span
          class="pr-2 pb-1 font-mono text-[10px] tracking-wider text-[var(--ink-subtle)] uppercase"
        >
          {{ planLabel() }}
        </span>
      </div>

      <div
        uiCard
        [interactive]="true"
        class="relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-tl-none p-5 group-hover:border-[var(--rule-strong)]"
      >
        @if (isOngoing()) {
          <span
            class="bookmark-ribbon absolute -top-px right-4 h-5 w-3.5 bg-[var(--accent)] opacity-85"
            title="Active bookmark"
            aria-hidden="true"
          ></span>
        }

        <span
          class="pointer-events-none absolute right-4 bottom-8 font-serif text-5xl font-bold text-[var(--rule)] opacity-70 select-none"
          aria-hidden="true"
        >
          {{ folioNumber() }}
        </span>

        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h3
              class="font-serif text-lg font-semibold tracking-tight text-[var(--ink)] underline decoration-transparent decoration-1 underline-offset-4 transition group-hover:text-[var(--accent)] group-hover:decoration-[var(--accent)]"
            >
              {{ course().title }}
            </h3>
            <p class="mt-1.5 text-xs text-[var(--ink-muted)]">
              {{ levelLabel() }} · {{ course().durationWeeks }} weeks ·
              {{ course().estimatedHours }}h
              @if (course().prerequisites.length > 0) {
                <span class="text-[var(--ink-subtle)]">
                  · Prereqs: {{ course().prerequisites.join(', ') }}
                </span>
              }
            </p>
          </div>

          <div
            class="flex min-h-[44px] min-w-[92px] shrink-0 flex-col items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-center"
          >
            @if (isCompleted()) {
              <span class="ink-stamp">Completed</span>
            } @else if (course().needsReview > 0) {
              <span class="pencil-mark text-xs font-medium text-rose-700 dark:text-rose-400">
                Review ({{ course().needsReview }})
              </span>
            } @else if (isOngoing()) {
              <span class="pencil-mark text-xs text-[var(--ink-muted)]">In Progress</span>
            } @else if (course().prereqState !== 'none') {
              <span
                class="text-[10px] font-medium"
                [class]="prereqClass()"
                [title]="'Prerequisites: ' + course().prerequisites.join(', ')"
              >
                {{ prereqLabel() }}
              </span>
            } @else {
              <span
                class="font-mono text-[10px] tracking-widest text-[var(--ink-subtle)] uppercase"
              >
                Ready
              </span>
            }
          </div>
        </div>

        <div
          class="relative z-10 mt-5 flex items-center justify-between border-t border-[var(--rule)] pt-2.5 font-mono text-[11px] tabular-nums"
        >
          <span class="text-[var(--ink-muted)]">
            {{ course().doneLessons }}/{{ course().totalLessons }} lessons
          </span>
          <span
            class="font-semibold"
            [class]="isCompleted() ? 'text-[var(--stamp-blue)]' : 'text-[var(--ink-muted)]'"
          >
            {{ completionPctRounded() }}%
          </span>
        </div>

        <app-progress-bar
          class="absolute right-0 bottom-0 left-0"
          size="xs"
          [tone]="isCompleted() ? 'stamp' : 'accent'"
          [value]="course().completionPct"
          [ariaLabel]="course().title + ' completion'"
        />
      </div>
    </a>
  `,
})
export class CourseFolioCardComponent {
  readonly course = input.required<CourseStats>();
  readonly orderNumber = input.required<number>();
  readonly taxonomies = input.required<Taxonomies>();

  readonly folioNumber = computed(() => String(this.orderNumber()).padStart(2, '0'));
  readonly completionPctRounded = computed(() => Math.round(this.course().completionPct));
  readonly isCompleted = computed(() => isCourseCompleted(this.course()));
  readonly isOngoing = computed(() => isCourseOngoing(this.course()));

  readonly trackLabel = computed(() =>
    taxonomyLabel(this.taxonomies().tracks, this.course().track)
  );
  readonly planLabel = computed(() => taxonomyLabel(this.taxonomies().plans, this.course().plan));
  readonly levelLabel = computed(() =>
    taxonomyLabel(this.taxonomies().levels, this.course().level)
  );

  readonly tabTopClass = computed(() => {
    const accent = this.taxonomies().tracks[this.course().track]?.accent ?? 'slate';
    return TAB_TOP_COLOR[accent] ?? TAB_TOP_COLOR['slate'];
  });

  readonly prereqLabel = computed(() => {
    switch (this.course().prereqState) {
      case 'met':
        return 'Prereqs met';
      case 'in_progress':
        return 'Prereqs in progress';
      case 'unmet':
        return 'Has prereqs';
      default:
        return '';
    }
  });

  readonly prereqClass = computed(() => {
    switch (this.course().prereqState) {
      case 'met':
        return 'text-[var(--accent)]';
      case 'in_progress':
        return 'text-amber-800 dark:text-amber-400';
      default:
        return 'text-[var(--ink-subtle)]';
    }
  });
}
