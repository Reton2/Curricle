import { describe, expect, it } from 'vitest';
import { clampInt } from './number';

describe('clampInt', () => {
  it('rounds and clamps values into the inclusive range', () => {
    expect(clampInt(42.6, 1, 720, 1)).toBe(43);
    expect(clampInt(-10, 1, 720, 1)).toBe(1);
    expect(clampInt(999, 1, 720, 1)).toBe(720);
  });

  it('returns the fallback for non-finite inputs', () => {
    expect(clampInt(Number.NaN, 1, 720, 15)).toBe(15);
    expect(clampInt(Number.POSITIVE_INFINITY, 1, 720, 15)).toBe(15);
  });
});
