import { daysAgoLocalIso, startOfLocalWeek, toLocalIsoDate } from '../lib/dates';
import { CARD } from '../lib/styles';
import type { SessionItem } from '../lib/types';

interface Props {
  allSessions: SessionItem[];
  filteredSessions: SessionItem[];
  hasDateFilter: boolean;
  weeklyTargetHours: number;
}

export default function HabitSummary({
  allSessions,
  filteredSessions,
  hasDateFilter,
  weeklyTargetHours,
}: Props) {
  const sevenDaysAgo = daysAgoLocalIso(6);
  const last7Minutes = allSessions
    .filter((s) => s.sessionDate >= sevenDaysAgo)
    .reduce((sum, s) => sum + s.minutes, 0);

  const totalMinutes = filteredSessions.reduce((sum, s) => sum + s.minutes, 0);
  const targetMinutes = weeklyTargetHours * 60;
  const pct =
    targetMinutes > 0 ? Math.min(100, Math.round((last7Minutes / targetMinutes) * 100)) : 0;

  const currentMonday = startOfLocalWeek();
  const weeklyBuckets = [3, 2, 1, 0].map((weeksAgo) => {
    const start = new Date(
      currentMonday.getFullYear(),
      currentMonday.getMonth(),
      currentMonday.getDate() - weeksAgo * 7
    );
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    const startStr = toLocalIsoDate(start);
    const endStr = toLocalIsoDate(end);
    const mins = allSessions
      .filter((s) => s.sessionDate >= startStr && s.sessionDate <= endStr)
      .reduce((sum, s) => sum + s.minutes, 0);
    const label =
      weeksAgo === 0
        ? 'This wk'
        : start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { label, hours: mins / 60, minutes: mins };
  });
  const maxChartHours = Math.max(weeklyTargetHours, ...weeklyBuckets.map((b) => b.hours), 1);

  return (
    <div class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class={`${CARD} border-l-[3px] border-l-[var(--accent)] p-5`}>
          <div class="flex items-baseline justify-between gap-2">
            <h2 class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              Last 7 Days
            </h2>
            <span class="font-mono text-sm font-semibold text-[var(--accent)] tabular-nums">
              {(last7Minutes / 60).toFixed(1)}h / {weeklyTargetHours}h ({pct}%)
            </span>
          </div>
          <div class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--rule)]">
            <div class="h-full bg-[var(--accent)] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div class={`${CARD} flex items-center justify-between p-5`}>
          <div>
            <h2 class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              {hasDateFilter ? 'Filtered Total' : 'Total Logged'}
            </h2>
            <p class="mt-1 font-serif text-2xl font-bold text-[var(--ink)] tabular-nums">
              {(totalMinutes / 60).toFixed(1)}h
            </p>
          </div>
          <span class="rounded border border-[var(--rule)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ink-muted)] tabular-nums">
            {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>
      </div>

      <div class={`${CARD} p-5`}>
        <div class="mb-4 flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
          <h2 class="font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
            4-Week Habit
          </h2>
          <span class="font-mono text-[11px] text-[var(--ink-subtle)] tabular-nums">
            Target: {weeklyTargetHours}h / week
          </span>
        </div>
        <div class="grid grid-cols-4 gap-3 sm:gap-5">
          {weeklyBuckets.map((b) => {
            const barPct = Math.min(100, Math.round((b.hours / maxChartHours) * 100));
            const hitTarget = b.hours >= weeklyTargetHours;
            return (
              <div key={b.label} class="flex flex-col items-center gap-1.5">
                <span class="font-mono text-[11px] font-semibold text-[var(--ink)] tabular-nums">
                  {b.hours.toFixed(1)}h
                </span>
                <div class="relative flex h-20 w-full max-w-[64px] items-end overflow-hidden rounded border border-[var(--rule)] bg-[var(--surface-muted)]">
                  <div
                    class={`w-full transition-all duration-300 ${
                      hitTarget ? 'bg-[var(--accent)]' : 'bg-stone-500/70 dark:bg-stone-400/60'
                    }`}
                    style={{ height: `${Math.max(b.minutes > 0 ? 6 : 0, barPct)}%` }}
                  />
                </div>
                <span class="font-mono text-[11px] text-[var(--ink-muted)]">{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
