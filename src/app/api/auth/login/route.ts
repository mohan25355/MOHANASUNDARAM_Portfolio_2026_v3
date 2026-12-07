import {
  verifyAdminCredentials,
  createAdminSession,
  getAdminCookieOptions,
  isAuthSystemConfigured,
} from '@/lib/auth/session';
import { ADMIN_SESSION_COOKIE, SESSION_TTL_SECONDS } from '@/lib/auth/constants';
import {
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  clearLoginRateLimit,
} from '@/lib/auth/rateLimit';
import { verifyCsrfOrigin, noStoreJson } from '@/lib/auth/csrf';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!verifyCsrfOrigin(request)) {
      return noStoreJson({ error: 'Invalid request origin.' }, { status: 403 });
    }

    if (!isAuthSystemConfigured()) {
      return noStoreJson(
        { error: 'Authentication failed. Please check credentials.' },
        { status: 503 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return noStoreJson(
        { error: 'Authentication failed. Please check credentials.' },
        { status: 400 }
      );
    }

    const username =
      typeof (body as Record<string, unknown>)?.username === 'string'
        ? ((body as Record<string, unknown>).username as string).trim()
        : '';
    const password =
      typeof (body as Record<string, unknown>)?.password === 'string'
        ? ((body as Record<string, unknown>).password as string)
        : '';

    if (!username || !password || username.length > 254 || password.length > 256) {
      return noStoreJson(
        { error: 'Please enter both username and password.' },
        { status: 400 }
      );
    }

    // Persistent MongoDB rate limit check
    const rateLimit = await checkLoginRateLimit(request, username);
    if (!rateLimit.allowed) {
      if (rateLimit.unavailable) {
        return noStoreJson(
          { error: 'Authentication service is temporarily unavailable.' },
          { status: 503 }
        );
      }
      const res = noStoreJson(
        { error: 'Too many failed login attempts. Please try again later.' },
        { status: 429 }
      );
      if (rateLimit.retryAfterSeconds) {
        res.headers.set('Retry-After', String(rateLimit.retryAfterSeconds));
      }
      return res;
    }

    const valid = await verifyAdminCredentials(username, password);
    if (!valid) {
      const failure = await recordFailedLoginAttempt(request, username);
      if (failure.locked) {
        const res = noStoreJson(
          { error: 'Too many failed login attempts. Please try again later.' },
          { status: 429 }
        );
        if (failure.retryAfterSeconds) {
          res.headers.set('Retry-After', String(failure.retryAfterSeconds));
        }
        return res;
      }

      return noStoreJson(
        { error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    // Reset rate limit counter and rotate session identifier (prevents session fixation)
    await clearLoginRateLimit(request, username);
    const { cookieValue } = await createAdminSession(username);

    const response = noStoreJson({ success: true }, { status: 200 });
    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      cookieValue,
      getAdminCookieOptions(SESSION_TTL_SECONDS)
    );

    return response;
  } catch {
    return noStoreJson(
      { error: 'Authentication failed. Please check credentials.' },
      { status: 500 }
    );
  }
}
