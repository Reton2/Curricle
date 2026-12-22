/** Format a Date as YYYY-MM-DD in the user's local timezone. */
export function toLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Return YYYY-MM-DD for N days ago in the user's local timezone. */
export function daysAgoLocalIso(days: number, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  return toLocalIsoDate(d);
}

/** Return the Monday of the week containing `now` (local timezone). */
export function startOfLocalWeek(now: Date = new Date()): Date {
  const dayOffset = (now.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOffset);
}

/** Clamp a numeric value cleanly into [min, max], falling back to `fallback` if NaN. */
export function clampInt(value: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}
