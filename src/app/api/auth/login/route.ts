import {
  verifyAdminCredentials,
  createAdminSession,
  getAdminCookieOptions,
  diagnoseAuthConfig,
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
  const isDev = process.env.NODE_ENV !== 'production';

  try {
    if (!verifyCsrfOrigin(request)) {
      console.warn('[Auth Login] Rejected request due to invalid CSRF origin.');
      return noStoreJson({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const configCheck = diagnoseAuthConfig();
    if (!configCheck.configured) {
      console.error(`[Auth Login] Service misconfigured: ${configCheck.reason}`);
      return noStoreJson(
        {
          error: 'Authentication service is temporarily unavailable.',
          ...(isDev && { diagnosticCode: configCheck.reason }),
        },
        { status: 503 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return noStoreJson(
        { error: 'Please enter both username and password.' },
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
        console.error('[Auth Login] Persistent rate limiter unavailable (MongoDB error).');
        return noStoreJson(
          {
            error: 'Authentication service is temporarily unavailable.',
            ...(isDev && { diagnosticCode: 'RATE_LIMIT_STORE_UNAVAILABLE' }),
          },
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
      try {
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
      } catch (rlErr) {
        console.error(
          '[Auth Login] Failed to persist rate limit record:',
          rlErr instanceof Error ? rlErr.name : 'UnknownError'
        );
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
  } catch (err) {
    console.error(
      '[Auth Login] Unexpected server error:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    return noStoreJson(
      {
        error: 'Unable to complete sign in right now. Please try again.',
        ...(isDev && { diagnosticCode: 'INTERNAL_LOGIN_ERROR' }),
      },
      { status: 500 }
    );
  }
}
