import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { parseJsonBody } from '../src/lib/http';
import { evaluateRequestSecurity, normalizeHost, SECURITY_HEADERS } from '../src/lib/security';

describe('request security', () => {
  it('normalizes APP_HOST variants', () => {
    expect(normalizeHost('study.example.com')).toBe('study.example.com');
    expect(normalizeHost('https://Study.Example.com/')).toBe('study.example.com');
    expect(normalizeHost('study.example.com:443')).toBe('study.example.com');
    expect(normalizeHost('localhost:4321')).toBe('localhost:4321');
    expect(normalizeHost('   ')).toBeNull();
  });

  it('allows any host when APP_HOST is unset, but still blocks cross-origin writes', () => {
    const okGet = new Request('http://localhost:4321/', {
      headers: { host: 'localhost:4321' },
    });
    expect(evaluateRequestSecurity(okGet, undefined).allowed).toBe(true);

    const sameOriginPost = new Request('http://localhost:4321/api/progress', {
      method: 'POST',
      headers: { host: 'localhost:4321', origin: 'http://localhost:4321' },
    });
    expect(evaluateRequestSecurity(sameOriginPost, undefined).allowed).toBe(true);

    const crossOriginPost = new Request('http://localhost:4321/api/progress', {
      method: 'POST',
      headers: { host: 'localhost:4321', origin: 'https://evil.example' },
    });
    expect(evaluateRequestSecurity(crossOriginPost, undefined)).toEqual({
      allowed: false,
      status: 403,
      reason: 'Invalid origin',
    });
  });

  it('enforces APP_HOST on Host and Origin when configured', () => {
    const allowed = new Request('http://internal:4321/courses/demo-101', {
      headers: { 'x-forwarded-host': 'study.example.com' },
    });
    expect(evaluateRequestSecurity(allowed, 'study.example.com').allowed).toBe(true);

    const wrongHost = new Request('http://192.168.1.50:4321/', {
      headers: { host: '192.168.1.50:4321' },
    });
    expect(evaluateRequestSecurity(wrongHost, 'study.example.com').allowed).toBe(false);

    const missingOriginWrite = new Request('http://internal:4321/api/sessions', {
      method: 'POST',
      headers: { 'x-forwarded-host': 'study.example.com' },
    });
    expect(evaluateRequestSecurity(missingOriginWrite, 'study.example.com').allowed).toBe(false);

    const validWrite = new Request('http://internal:4321/api/sessions', {
      method: 'POST',
      headers: {
        'x-forwarded-host': 'study.example.com',
        origin: 'https://study.example.com',
      },
    });
    expect(evaluateRequestSecurity(validWrite, 'study.example.com').allowed).toBe(true);
  });

  it('exempts /api/health from APP_HOST restriction for internal healthchecks', () => {
    const health = new Request('http://127.0.0.1:4321/api/health', {
      headers: { host: '127.0.0.1:4321' },
    });
    expect(evaluateRequestSecurity(health, 'study.example.com').allowed).toBe(true);
  });

  it('includes a restrictive Content-Security-Policy header', () => {
    const headers = new Map(SECURITY_HEADERS);
    const csp = headers.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('rejects oversized JSON request bodies with 413', async () => {
    const schema = z.object({ text: z.string() });

    const okReq = new Request('http://localhost:4321/api/test', {
      method: 'POST',
      body: JSON.stringify({ text: 'hello' }),
    });
    const okRes = await parseJsonBody(okReq, schema, 64);
    expect(okRes.ok).toBe(true);

    const bigReq = new Request('http://localhost:4321/api/test', {
      method: 'POST',
      body: JSON.stringify({ text: 'x'.repeat(128) }),
    });
    const bigRes = await parseJsonBody(bigReq, schema, 64);
    expect(bigRes.ok).toBe(false);
    if (!bigRes.ok) {
      expect(bigRes.response.status).toBe(413);
    }
  });
});
