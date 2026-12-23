import { defineMiddleware } from 'astro:middleware';
import { evaluateRequestSecurity, SECURITY_HEADERS } from './lib/security';

const FALLBACK_ERROR_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>500 · Curricle</title>
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
      font-family: ui-serif, Georgia, serif; background: #FAF7F2; color: #1C1917; }
    @media (prefers-color-scheme: dark) {
      body { background: #141210; color: #EDE9E0; }
      .card { background: #1C1917; border-color: #3A342E; }
      a { color: #4D9E7E; }
    }
    .card { max-width: 30rem; width: 100%; padding: 2rem; text-align: center;
      background: #FFFDF9; border: 1px solid #D6CEC2; border-radius: 2px; }
    h1 { margin: 0.5rem 0 1rem; font-size: 1.5rem; }
    p { margin: 0 0 1.5rem; font-family: system-ui, sans-serif; font-size: 0.9rem; opacity: 0.8; line-height: 1.5; }
    a { font-family: system-ui, sans-serif; font-size: 0.9rem; color: #1F513F; text-decoration: underline; margin: 0 0.5rem; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Unable to Load Page</h1>
    <p>Curricle hit an unexpected server error. Check your container logs, mounted curriculum files, or the health check.</p>
    <a href="/">Return to Dashboard</a>
    <a href="/api/health">Health Check</a>
  </main>
</body>
</html>`;

function applySecurityHeaders(response: Response): Response {
  for (const [key, value] of SECURITY_HEADERS) {
    if (!response.headers.has(key)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const check = evaluateRequestSecurity(context.request, process.env.APP_HOST);
  if (!check.allowed) {
    return applySecurityHeaders(
      new Response(JSON.stringify({ error: check.reason ?? 'Forbidden' }), {
        status: check.status ?? 403,
        headers: { 'Content-Type': 'application/json' },
      })
    );
  }

  try {
    const response = await next();
    return applySecurityHeaders(response);
  } catch (err) {
    console.error('[curricle] Unhandled server error:', err);
    if (context.url.pathname.startsWith('/api/')) {
      return applySecurityHeaders(
        new Response(JSON.stringify({ error: 'Internal server error' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    }
    return applySecurityHeaders(
      new Response(FALLBACK_ERROR_HTML, {
        status: 500,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    );
  }
});
