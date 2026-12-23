import { describe, expect, it } from 'vitest';
import { daysAgoLocalIso, startOfLocalWeek, toLocalIsoDate } from './date';

describe('date utils', () => {
  it('formats a local Date as YYYY-MM-DD with zero padding', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toLocalIsoDate(new Date(2026, 11, 23))).toBe('2026-12-23');
  });

  it('computes daysAgoLocalIso relative to today', () => {
    const expected = new Date();
    expected.setDate(expected.getDate() - 6);
    expect(daysAgoLocalIso(6)).toBe(toLocalIsoDate(expected));
  });

  it('returns Monday as the start of the local week', () => {
    // Sunday 2026-12-27 -> Monday 2026-12-21
    const sunday = new Date(2026, 11, 27);
    expect(toLocalIsoDate(startOfLocalWeek(sunday))).toBe('2026-12-21');

    // Wednesday 2026-12-23 -> Monday 2026-12-21
    const wednesday = new Date(2026, 11, 23);
    expect(toLocalIsoDate(startOfLocalWeek(wednesday))).toBe('2026-12-21');
  });
});
