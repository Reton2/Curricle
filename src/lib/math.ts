import katex from 'katex';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderInlineMath(text: string): string {
  // Match display math ($$...$$) before inline math ($...$)
  const parts = text.split(/(\$\$[\s\S]+?\$\$|\$[^$]+\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
        const expr = part.slice(2, -2).trim();
        return katex.renderToString(expr, {
          throwOnError: false,
          displayMode: true,
        });
      }
      if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
        const expr = part.slice(1, -1).trim();
        return katex.renderToString(expr, {
          throwOnError: false,
          displayMode: false,
        });
      }
      return escapeHtml(part);
    })
    .join('');
}
