import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface WeekBucket {
  label: string;
  hours: number;
  minutes: number;
  barPct: number;
  hitTarget: boolean;
}

@Component({
  selector: 'app-weekly-habit-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="ui-card p-5">
      <div class="mb-4 flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
        <h2
          class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase"
        >
          4-Week Habit
        </h2>
        <span class="font-mono text-[11px] text-[var(--ink-subtle)] tabular-nums">
          Target: {{ targetHours() }}h / week
        </span>
      </div>

      <div class="grid grid-cols-4 gap-3 sm:gap-5">
        @for (b of buckets(); track b.label) {
          <div class="flex flex-col items-center gap-1.5">
            <span class="font-mono text-[11px] font-semibold text-[var(--ink)] tabular-nums">
              {{ b.hours.toFixed(1) }}h
            </span>
            <div
              class="relative flex h-20 w-full max-w-[64px] items-end overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface-muted)]"
            >
              <div
                class="w-full transition-all duration-300"
                [class]="
                  b.hitTarget ? 'bg-[var(--accent)]' : 'bg-stone-500/70 dark:bg-stone-400/60'
                "
                [style.height.%]="b.barPct"
              ></div>
            </div>
            <span class="font-mono text-[11px] text-[var(--ink-muted)]">{{ b.label }}</span>
          </div>
        }
      </div>
    </div>
  `,
})
export class WeeklyHabitChartComponent {
  readonly buckets = input.required<WeekBucket[]>();
  readonly targetHours = input.required<number>();
}
