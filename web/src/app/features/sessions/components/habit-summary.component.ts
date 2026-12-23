import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WeeklyHabitBucket } from '../sessions.store';

@Component({
  selector: 'app-habit-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-4">
      <div class="mb-3 flex items-baseline justify-between gap-2">
        <h2 class="small-caps font-mono text-xs font-semibold text-[var(--ink-subtle)]">
          4-Week Study Habit
        </h2>
        <span class="font-mono text-xs text-[var(--ink-muted)]">
          Target: {{ targetHours() }}h / week
        </span>
      </div>
      <div class="grid grid-cols-4 gap-3">
        @for (w of buckets(); track w.startDate) {
          <div class="space-y-1.5">
            <div class="flex h-20 items-end rounded bg-[var(--surface-muted)] p-1">
              <div
                class="w-full rounded-sm bg-[var(--accent)] transition-all"
                [style.height.%]="w.pctOfTarget"
              ></div>
            </div>
            <div class="flex items-baseline justify-between text-[11px]">
              <span class="text-[var(--ink-subtle)]">{{ w.label }}</span>
              <span class="font-mono font-medium text-[var(--ink)]">{{ w.hours }}h</span>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class HabitSummaryComponent {
  readonly buckets = input.required<WeeklyHabitBucket[]>();
  readonly targetHours = input.required<number>();
}
