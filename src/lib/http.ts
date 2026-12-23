import type { z } from 'zod';
import { z as zod } from 'zod';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
export const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KiB

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

async function readTextWithLimit(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Request body too large' }, 413),
    };
  }

  if (!request.body) {
    const text = await request.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      return {
        ok: false,
        response: jsonResponse({ error: 'Request body too large' }, 413),
      };
    }
    return { ok: true, text };
  }

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  for await (const chunk of request.body) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      return {
        ok: false,
        response: jsonResponse({ error: 'Request body too large' }, 413),
      };
    }
    chunks.push(buf);
  }

  return { ok: true, text: Buffer.concat(chunks).toString('utf8') };
}

export async function parseJsonBody<T extends z.ZodType>(
  request: Request,
  schema: T,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: Response }> {
  const body = await readTextWithLimit(request, maxBytes);
  if (!body.ok) return body;

  let raw: unknown;
  try {
    raw = JSON.parse(body.text);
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
