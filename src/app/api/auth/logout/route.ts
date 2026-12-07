import { ADMIN_SESSION_COOKIE } from '@/lib/auth/constants';
import { getAdminCookieOptions, revokeCurrentAdminSession } from '@/lib/auth/session';
import { verifyCsrfOrigin, noStoreJson } from '@/lib/auth/csrf';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!verifyCsrfOrigin(request)) {
      return noStoreJson({ error: 'Invalid request origin.' }, { status: 403 });
    }

    await revokeCurrentAdminSession();

    const response = noStoreJson({ success: true, message: 'Logged out successfully' });
    response.cookies.set(ADMIN_SESSION_COOKIE, '', getAdminCookieOptions(0));
    return response;
  } catch (err) {
    console.error(
      '[Auth Logout] Unexpected error:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    const response = noStoreJson({ success: true, message: 'Logged out' });
    response.cookies.set(ADMIN_SESSION_COOKIE, '', getAdminCookieOptions(0));
    return response;
  }
}
