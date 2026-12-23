import { describe, expect, it } from 'vitest';
import { RomanNumeralPipe } from './roman-numeral.pipe';

describe('RomanNumeralPipe', () => {
  const pipe = new RomanNumeralPipe();

  it('converts positive integers to roman numerals', () => {
    expect(pipe.transform(1)).toBe('I');
    expect(pipe.transform(4)).toBe('IV');
    expect(pipe.transform(9)).toBe('IX');
    expect(pipe.transform(14)).toBe('XIV');
  });

  it('falls back to string representation for non-positive or non-integer values', () => {
    expect(pipe.transform(0)).toBe('0');
    expect(pipe.transform(-2)).toBe('-2');
    expect(pipe.transform(2.5)).toBe('2.5');
  });
});
