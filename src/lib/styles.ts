/** Shared Tailwind class tokens for the Academic Press / Reading Room theme. */

export const CARD = 'rounded-md border border-[var(--rule)] bg-[var(--surface)]';

export const EMPTY_STATE =
  'rounded-md border border-dashed border-[var(--rule-strong)] bg-[var(--surface)]/60 p-10 text-center text-sm text-[var(--ink-muted)]';

export const INPUT =
  'h-9 w-full rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-subtle)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none';

export const INPUT_COMPACT =
  'h-8 w-full rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)] placeholder:text-[var(--ink-subtle)] transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20 focus:outline-none';

export const FIELD_LABEL =
  'mb-1 block text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase';

export const PILL_BASE = 'h-8 cursor-pointer rounded-md px-3 text-xs font-medium transition';

export const PILL_ACTIVE = `${PILL_BASE} bg-[var(--accent)] text-white`;

export const PILL_INACTIVE = `${PILL_BASE} border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]`;

export const BTN_PRIMARY =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[var(--accent)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50';

export const BTN_SECONDARY =
  'inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] transition hover:bg-[var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-40';

export const EDITORIAL_LINK =
  'font-medium text-[var(--accent)] underline decoration-[var(--accent)]/35 underline-offset-4 transition hover:decoration-[var(--accent)]';
