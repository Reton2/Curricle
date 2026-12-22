import type { z } from 'zod';
import { z as zod } from 'zod';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

export async function parseJsonBody<T extends z.ZodType>(
  request: Request,
  schema: T
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: jsonResponse({ error: 'Invalid JSON request body' }, 400),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonResponse({ error: zod.flattenError(parsed.error) }, 400),
    };
  }

  return { ok: true, data: parsed.data };
}
