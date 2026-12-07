import {
  verifyAdminSession,
  verifyFirebaseIdTokenAndAuthorize,
  createAdminSession,
  refreshSessionCookieIfNeeded,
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

export async function GET() {
  try {
    const session = await verifyAdminSession();
    if (!session) {
      return noStoreJson({ authenticated: false }, { status: 401 });
    }

    const refreshed = await refreshSessionCookieIfNeeded(session);
    const res = noStoreJson({
      authenticated: true,
      uid: session.uid,
      email: session.email,
      role: session.role,
      expiresAt: (refreshed?.expiresAt || session.expiresAt).toISOString(),
    });

    if (refreshed) {
      res.cookies.set(
        ADMIN_SESSION_COOKIE,
        refreshed.cookieValue,
        getAdminCookieOptions(SESSION_TTL_SECONDS)
      );
    }

    return res;
  } catch (err) {
    console.error(
      '[Auth Session GET] Unexpected error:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    return noStoreJson({ authenticated: false }, { status: 401 });
  }
}

export async function POST(request: Request) {
  const isDev = process.env.NODE_ENV !== 'production';

  try {
    if (!verifyCsrfOrigin(request)) {
      console.warn('[Auth Session] Rejected request due to invalid CSRF origin.');
      return noStoreJson({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const configCheck = diagnoseAuthConfig();
    if (!configCheck.configured) {
      const code = configCheck.code || 'FIREBASE_ADMIN_CONFIG_MISSING';
      console.error(`[Auth Session] stage=config code=${code} detail=${configCheck.detail || 'unknown'}`);
      return noStoreJson(
        {
          error: 'Authentication service is temporarily unavailable.',
          code,
          ...(isDev && { diagnosticCode: code }),
        },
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

    const idToken =
      typeof (body as Record<string, unknown>)?.idToken === 'string'
        ? ((body as Record<string, unknown>).idToken as string).trim()
        : '';

    if (!idToken || idToken.length > 10000) {
      return noStoreJson(
        { error: 'Authentication failed. Please check credentials.' },
        { status: 400 }
      );
    }

    // Persistent MongoDB rate limit check (IP bucket + session-exchange bucket)
    const rateLimit = await checkLoginRateLimit(request, 'firebase-session');
    if (!rateLimit.allowed) {
      if (rateLimit.unavailable) {
        const code = rateLimit.errorCode || 'RATE_LIMIT_FAILURE';
        console.error(`[Auth Session] stage=rate_limit code=${code}`);
        return noStoreJson(
          {
            error: 'Authentication service is temporarily unavailable.',
            code,
            ...(isDev && { diagnosticCode: code }),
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

    const authResult = await verifyFirebaseIdTokenAndAuthorize(idToken);
    if (!authResult.ok) {
      if (authResult.status === 503) {
        const code = authResult.code || 'MONGODB_CONNECTION_FAILED';
        console.error(`[Auth Session] stage=token_or_admin_policy code=${code}`);
        return noStoreJson(
          {
            error: authResult.error,
            code,
            ...(isDev && { diagnosticCode: code }),
          },
          { status: 503 }
        );
      }

      try {
        const failure = await recordFailedLoginAttempt(request, 'firebase-session');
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
          '[Auth Session] RATE_LIMIT_FAILURE recording failed attempt:',
          rlErr instanceof Error ? rlErr.name : 'UnknownError'
        );
      }

      return noStoreJson(
        {
          error: authResult.error,
          ...(authResult.code && { code: authResult.code }),
          ...(isDev && authResult.code && { diagnosticCode: authResult.code }),
        },
        { status: authResult.status }
      );
    }

    await clearLoginRateLimit(request, 'firebase-session');

    let cookieValue: string;
    try {
      const created = await createAdminSession({
        uid: authResult.uid,
        email: authResult.email,
        role: authResult.role,
      });
      cookieValue = created.cookieValue;
    } catch (sessErr) {
      console.error(
        '[Auth Session] stage=session_create code=SESSION_CREATION_FAILURE:',
        sessErr instanceof Error ? sessErr.name : 'UnknownError'
      );
      return noStoreJson(
        {
          error: 'Authentication service is temporarily unavailable.',
          code: 'SESSION_CREATION_FAILURE',
          ...(isDev && { diagnosticCode: 'SESSION_CREATION_FAILURE' }),
        },
        { status: 503 }
      );
    }

    const response = noStoreJson({ success: true }, { status: 200 });
    response.cookies.set(
      ADMIN_SESSION_COOKIE,
      cookieValue,
      getAdminCookieOptions(SESSION_TTL_SECONDS)
    );

    return response;
  } catch (err) {
    console.error(
      '[Auth Session] Unexpected error:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    return noStoreJson(
      { error: 'Unable to complete sign in right now. Please try again.' },
      { status: 500 }
    );
  }
}
