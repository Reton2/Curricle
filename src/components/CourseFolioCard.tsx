import type { CourseSummary, PrereqState } from '../lib/types';

interface Props {
  course: CourseSummary;
  isComplete: boolean;
  isOngoing: boolean;
}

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

const PREREQ_META: Record<Exclude<PrereqState, 'none'>, { label: string; style: string }> = {
  met: { label: 'Prereqs met', style: 'text-[var(--accent)]' },
  in_progress: { label: 'Prereqs in progress', style: 'text-amber-800 dark:text-amber-400' },
  unmet: { label: 'Has prereqs', style: 'text-[var(--ink-subtle)]' },
};

export default function CourseFolioCard({ course: c, isComplete, isOngoing }: Props) {
  const folioNumber = String(c.orderNumber).padStart(2, '0');
  const pct = c.totalObjectives ? Math.round((c.doneObjectives / c.totalObjectives) * 100) : 0;
  const tabTop = TAB_TOP_COLOR[c.trackAccent] ?? TAB_TOP_COLOR.slate;
  const prereqMeta = c.prereqState !== 'none' ? PREREQ_META[c.prereqState] : null;

  return (
    <a href={`/courses/${c.slug}`} class="group block">
      <div class="flex items-end justify-between pl-2">
        <div
          class={`${tabTop} inline-flex items-center gap-2 rounded-t-md border border-t-[3px] border-b-0 border-[var(--rule)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] tracking-wider uppercase transition group-hover:border-[var(--rule-strong)]`}
        >
          <span class="font-bold text-[var(--ink)]">{c.id}</span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span class="text-[var(--ink-muted)]">{c.trackLabel}</span>
        </div>
        <span class="pr-2 pb-1 font-mono text-[10px] tracking-wider text-[var(--ink-subtle)] uppercase">
          {c.planLabel}
        </span>
      </div>

      <div class="relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-md rounded-tl-none border border-[var(--rule)] bg-[var(--surface)] p-5 transition group-hover:border-[var(--rule-strong)]">
        {isOngoing && (
          <span
            class="bookmark-ribbon absolute -top-px right-4 h-5 w-3.5 bg-[var(--accent)] opacity-85"
            title="Active bookmark"
            aria-hidden="true"
          />
        )}

        <span
          class="pointer-events-none absolute right-4 bottom-8 font-serif text-5xl font-bold text-[var(--rule)]/70 select-none"
          aria-hidden="true"
        >
          {folioNumber}
        </span>

        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <h3 class="font-serif text-lg font-semibold tracking-tight text-[var(--ink)] underline decoration-transparent decoration-1 underline-offset-4 transition group-hover:text-[var(--accent)] group-hover:decoration-[var(--accent)]/50">
              {c.title}
            </h3>
            <p class="mt-1.5 text-xs text-[var(--ink-muted)]">
              {c.levelLabel} · {c.durationWeeks} weeks · {c.totalHours}h
              {c.prerequisites.length > 0 && (
                <span class="text-[var(--ink-subtle)]">
                  {' '}
                  · Prereqs: {c.prerequisites.join(', ')}
                </span>
              )}
            </p>
          </div>

          <div class="flex min-h-[44px] min-w-[92px] shrink-0 flex-col items-center justify-center rounded-sm border border-[var(--rule)] bg-[var(--paper)]/70 px-2.5 py-1.5 text-center">
            {isComplete ? (
              <span class="ink-stamp">Completed</span>
            ) : c.reviewObjectives > 0 ? (
              <span class="pencil-mark text-xs font-medium text-rose-700 dark:text-rose-400">
                Review ({c.reviewObjectives})
              </span>
            ) : isOngoing ? (
              <span class="pencil-mark text-xs text-[var(--ink-muted)]">In Progress</span>
            ) : prereqMeta ? (
              <span
                class={`text-[10px] font-medium ${prereqMeta.style}`}
                title={`Prerequisites: ${c.prerequisites.join(', ')}`}
              >
                {prereqMeta.label}
              </span>
            ) : (
              <span class="font-mono text-[10px] tracking-widest text-[var(--ink-subtle)] uppercase">
                Ready
              </span>
            )}
          </div>
        </div>

        <div class="relative z-10 mt-5 flex items-center justify-between border-t border-[var(--rule)] pt-2.5 font-mono text-[11px] tabular-nums">
          <span class="text-[var(--ink-muted)]">
            {c.doneObjectives}/{c.totalObjectives} lessons
          </span>
          <span
            class={`font-semibold ${
              isComplete ? 'text-[var(--stamp-blue)]' : 'text-[var(--ink-muted)]'
            }`}
          >
            {pct}%
          </span>
        </div>

        <div class="absolute right-0 bottom-0 left-0 h-[2px] bg-[var(--rule)]/60">
          <div
            class={`h-full transition-all duration-300 ${
              isComplete ? 'bg-[var(--stamp-blue)]' : 'bg-[var(--accent)]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </a>
  );
}
