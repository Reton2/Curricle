import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { StudySession } from '../../../core/api/models/tracking.model';
import { daysAgoLocalIso, startOfLocalWeek, toLocalIsoDate } from '../../../core/utils/date';
import { ProgressBarComponent, UiBadgeDirective, UiCardDirective } from '../../../shared/ui';
import { WeekBucket, WeeklyHabitChartComponent } from './weekly-habit-chart.component';

@Component({
  selector: 'app-habit-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProgressBarComponent, UiBadgeDirective, UiCardDirective, WeeklyHabitChartComponent],
  host: { class: 'block' },
  template: `
    <div class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-2">
        <div uiCard [accentEdge]="true" class="p-5">
          <div class="flex items-baseline justify-between gap-2">
            <h2
              class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase"
            >
              Last 7 Days
            </h2>
            <span class="font-mono text-sm font-semibold text-[var(--accent)] tabular-nums">
              {{ (last7Minutes() / 60).toFixed(1) }}h / {{ targetHours() }}h ({{ pct() }}%)
            </span>
          </div>
          <app-progress-bar
            class="mt-3 block"
            [value]="pct()"
            ariaLabel="Last 7 days study target"
          />
        </div>

        <div uiCard class="flex items-center justify-between p-5">
          <div>
            <h2
              class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase"
            >
              {{ hasDateFilter() ? 'Filtered Total' : 'Total Logged' }}
            </h2>
            <p class="mt-1 font-serif text-2xl font-bold text-[var(--ink)] tabular-nums">
              {{ (totalMinutes() / 60).toFixed(1) }}h
            </p>
          </div>
          <span uiBadge tone="muted" size="md" class="font-mono font-medium tabular-nums">
            {{ filteredSessions().length }}
            {{ filteredSessions().length === 1 ? 'session' : 'sessions' }}
          </span>
        </div>
      </div>

      <app-weekly-habit-chart [buckets]="weeklyBuckets()" [targetHours]="targetHours()" />
    </div>
  `,
})
export class HabitSummaryComponent {
  readonly allSessions = input.required<StudySession[]>();
  readonly filteredSessions = input.required<StudySession[]>();
  readonly hasDateFilter = input<boolean>(false);
  readonly targetHours = input.required<number>();

  readonly last7Minutes = computed(() => {
    const sevenDaysAgo = daysAgoLocalIso(6);
    return this.allSessions()
      .filter((s) => s.sessionDate >= sevenDaysAgo)
      .reduce((sum, s) => sum + s.minutes, 0);
  });

  readonly totalMinutes = computed(() =>
    this.filteredSessions().reduce((sum, s) => sum + s.minutes, 0)
  );

  readonly pct = computed(() => {
    const targetMinutes = this.targetHours() * 60;
    return targetMinutes > 0
      ? Math.min(100, Math.round((this.last7Minutes() / targetMinutes) * 100))
      : 0;
  });

  readonly weeklyBuckets = computed<WeekBucket[]>(() => {
    const target = this.targetHours();
    const sessions = this.allSessions();
    const currentMonday = startOfLocalWeek();

    const raw = [3, 2, 1, 0].map((weeksAgo) => {
      const start = new Date(
        currentMonday.getFullYear(),
        currentMonday.getMonth(),
        currentMonday.getDate() - weeksAgo * 7
      );
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
      const startStr = toLocalIsoDate(start);
      const endStr = toLocalIsoDate(end);
      const mins = sessions
        .filter((s) => s.sessionDate >= startStr && s.sessionDate <= endStr)
        .reduce((sum, s) => sum + s.minutes, 0);
      const label =
        weeksAgo === 0
          ? 'This wk'
          : start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { label, hours: mins / 60, minutes: mins };
    });

    const maxChartHours = Math.max(target, ...raw.map((b) => b.hours), 1);

    return raw.map((b) => {
      const pctRaw = Math.min(100, Math.round((b.hours / maxChartHours) * 100));
      return {
        ...b,
        barPct: Math.max(b.minutes > 0 ? 6 : 0, pctRaw),
        hitTarget: b.hours >= target,
      };
    });
  });
}
