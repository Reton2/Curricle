import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Taxonomies } from '../../../core/api/models/curriculum.model';
import { CourseStats } from '../../../core/api/models/stats.model';

@Component({
  selector: 'app-course-folio-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="['/courses', course().slug]"
      class="group flex h-full flex-col justify-between rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)] hover:shadow-sm"
    >
      <div>
        <div class="mb-2 flex items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
          <span class="small-caps font-mono">{{ trackLabel() }} · {{ levelLabel() }}</span>
          @if (isCompleted()) {
            <span class="ink-stamp">Completed</span>
          } @else {
            <span class="font-mono">{{ course().durationWeeks }}w · {{ course().estimatedHours }}h</span>
          }
        </div>

        <h3
          class="font-serif text-lg font-semibold leading-snug text-[var(--ink)] transition group-hover:text-[var(--accent)]"
        >
          {{ course().title }}
        </h3>

        <div class="mt-2 flex flex-wrap gap-1.5 text-[11px]">
          <span
            class="rounded bg-[var(--surface-muted)] px-2 py-0.5 text-[var(--ink-muted)]"
          >
            {{ planLabel() }}
          </span>
          @if (course().prereqState !== 'none') {
            <span
              class="rounded px-2 py-0.5 font-medium"
              [class]="prereqBadgeClass()"
            >
              {{ prereqBadgeText() }}
            </span>
          }
          @if (course().needsReview > 0) {
            <span class="rounded bg-amber-100 px-2 py-0.5 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
              {{ course().needsReview }} review
            </span>
          }
        </div>
      </div>

      <div class="mt-5">
        <div class="mb-1.5 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>{{ course().doneLessons }} / {{ course().totalLessons }} lessons</span>
          <span class="font-mono">{{ course().completionPct }}%</span>
        </div>
        <div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div
            class="h-full rounded-full bg-[var(--accent)] transition-all"
            [style.width.%]="course().completionPct"
          ></div>
        </div>
      </div>
    </a>
  `,
})
export class CourseFolioCardComponent {
  readonly course = input.required<CourseStats>();
  readonly taxonomies = input.required<Taxonomies>();

  readonly isCompleted = computed(
    () => this.course().totalLessons > 0 && this.course().doneLessons === this.course().totalLessons
  );

  readonly trackLabel = computed(
    () => this.taxonomies().tracks[this.course().track]?.label ?? this.course().track
  );
  readonly planLabel = computed(
    () => this.taxonomies().plans[this.course().plan]?.label ?? this.course().plan
  );
  readonly levelLabel = computed(
    () => this.taxonomies().levels[this.course().level]?.label ?? this.course().level
  );

  readonly prereqBadgeText = computed(() => {
    switch (this.course().prereqState) {
      case 'met':
        return 'Prereqs met';
      case 'in_progress':
        return 'Prereqs in progress';
      case 'unmet':
        return `Needs ${this.course().missingPrereqs.join(', ')}`;
      default:
        return '';
    }
  });

  readonly prereqBadgeClass = computed(() => {
    switch (this.course().prereqState) {
      case 'met':
        return 'bg-[var(--accent-soft)] text-[var(--accent)]';
      case 'in_progress':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200';
      default:
        return 'bg-[var(--surface-muted)] text-[var(--ink-subtle)]';
    }
  });
}
