import { inject, Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import katex from 'katex';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderInlineMath(input: string): string {
  if (!input) return '';
  // Match $$...$$ (display) or $...$ (inline)
  const tokenRe = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let out = '';
  let lastIndex = 0;

  for (const match of input.matchAll(tokenRe)) {
    const index = match.index ?? 0;
    out += escapeHtml(input.slice(lastIndex, index));
    const displayExpr = match[1];
    const inlineExpr = match[2];
    const expr = displayExpr ?? inlineExpr ?? '';
    const displayMode = displayExpr !== undefined;
    try {
      out += katex.renderToString(expr, { displayMode, throwOnError: false });
    } catch {
      out += escapeHtml(match[0]);
    }
    lastIndex = index + match[0].length;
  }

  out += escapeHtml(input.slice(lastIndex));
  return out;
}

@Pipe({
  name: 'katex',
  standalone: true,
})
export class KatexPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined): SafeHtml {
    if (!value) return '';
    return this.sanitizer.bypassSecurityTrustHtml(renderInlineMath(value));
  }
}
