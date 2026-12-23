import { TestBed } from '@angular/core/testing';
import { SecurityContext } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { describe, expect, it } from 'vitest';
import { KatexPipe } from './katex.pipe';

describe('KatexPipe', () => {
  it('returns empty string for null or undefined input', () => {
    TestBed.configureTestingModule({ providers: [KatexPipe] });
    const pipe = TestBed.inject(KatexPipe);
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('escapes raw HTML in plain text while rendering inline math', () => {
    TestBed.configureTestingModule({ providers: [KatexPipe] });
    const pipe = TestBed.inject(KatexPipe);
    const sanitizer = TestBed.inject(DomSanitizer);

    const rendered = pipe.transform('<script>alert(1)</script> $x^2$');
    const html = sanitizer.sanitize(SecurityContext.HTML, rendered) ?? '';

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('katex');
  });
});
