import { Pipe, PipeTransform } from '@angular/core';

const ROMAN_NUMERALS: ReadonlyArray<readonly [number, string]> = [
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

@Pipe({
  name: 'romanNumeral',
  standalone: true,
})
export class RomanNumeralPipe implements PipeTransform {
  transform(value: number): string {
    if (!Number.isInteger(value) || value <= 0) return String(value);
    let n = value;
    let out = '';
    for (const [val, sym] of ROMAN_NUMERALS) {
      while (n >= val) {
        out += sym;
        n -= val;
      }
    }
    return out;
  }
}
