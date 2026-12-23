import { defineMiddleware } from 'astro:middleware';
import { evaluateRequestSecurity, SECURITY_HEADERS } from './lib/security';

export const onRequest = defineMiddleware(async (context, next) => {
  const check = evaluateRequestSecurity(context.request, process.env.APP_HOST);
  if (!check.allowed) {
    const blocked = new Response(JSON.stringify({ error: check.reason ?? 'Forbidden' }), {
      status: check.status ?? 403,
      headers: { 'Content-Type': 'application/json' },
    });
    for (const [key, value] of SECURITY_HEADERS) {
      blocked.headers.set(key, value);
    }
    return blocked;
  }

  const response = await next();
  for (const [key, value] of SECURITY_HEADERS) {
    if (!response.headers.has(key)) {
      response.headers.set(key, value);
    }
  }
  return response;
});
