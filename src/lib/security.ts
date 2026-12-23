const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'DENY'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
  [
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  ],
];

/**
 * Normalize a configured APP_HOST or header host value:
 * strips protocol/path, lowercases, and drops default :80/:443 ports.
 */
export function normalizeHost(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const first = raw.split(',')[0]?.trim();
  if (!first) return null;
  const withoutScheme = first.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const lower = withoutScheme.toLowerCase();
  if (!lower) return null;
  return lower.replace(/:(?:80|443)$/, '');
}

function parseHeaderHost(urlLike: string | null): string | null {
  if (!urlLike) return null;
  try {
    return normalizeHost(new URL(urlLike).host);
  } catch {
    return null;
  }
}

export interface SecurityCheckResult {
  allowed: boolean;
  status?: number;
  reason?: string;
}

/**
 * Validate incoming request Host and Origin/Referer against APP_HOST (when set)
 * and enforce same-origin checks on mutating HTTP methods.
 */
export function evaluateRequestSecurity(
  request: Request,
  appHostEnv?: string | null
): SecurityCheckResult {
  const url = new URL(request.url);
  if (url.pathname === '/api/health') {
    return { allowed: true };
  }

  const allowedHost = normalizeHost(appHostEnv);
  const requestHost =
    normalizeHost(request.headers.get('x-forwarded-host')) ??
    normalizeHost(request.headers.get('host')) ??
    normalizeHost(url.host);

  if (allowedHost && requestHost !== allowedHost) {
    return { allowed: false, status: 403, reason: 'Host not allowed' };
  }

  if (MUTATING_METHODS.has(request.method.toUpperCase())) {
    const expectedHost = allowedHost ?? requestHost;
    const originHeader = request.headers.get('origin');
    const refererHeader = request.headers.get('referer');

    if (originHeader) {
      const originHost = parseHeaderHost(originHeader);
      if (!originHost || originHost !== expectedHost) {
        return { allowed: false, status: 403, reason: 'Invalid origin' };
      }
    } else if (refererHeader) {
      const refererHost = parseHeaderHost(refererHeader);
      if (!refererHost || refererHost !== expectedHost) {
        return { allowed: false, status: 403, reason: 'Invalid referer' };
      }
    } else if (allowedHost) {
      return { allowed: false, status: 403, reason: 'Missing origin header' };
    }
  }

  return { allowed: true };
}
