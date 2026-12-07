import 'server-only';
import { NextResponse } from 'next/server';
import { requireAdmin, AdminSessionInfo } from './session';
import { verifyCsrfOrigin, noStoreJson } from './csrf';

export type AdminGuardResult =
  | { ok: true; admin: AdminSessionInfo }
  | { ok: false; response: NextResponse };

/**
 * Enforces CSRF origin check (for state-changing requests) and verified DB-backed admin session.
 * Returns HTTP 401 when unauthenticated/expired/revoked, and HTTP 403 on CSRF/origin failure.
 */
export async function guardAdminApi(request: Request): Promise<AdminGuardResult> {
  if (!verifyCsrfOrigin(request)) {
    return {
      ok: false,
      response: noStoreJson({ error: 'Forbidden. Invalid request origin.' }, { status: 403 }),
    };
  }

  try {
    const admin = await requireAdmin();
    return { ok: true, admin };
  } catch {
    return {
      ok: false,
      response: noStoreJson({ error: 'Unauthorized. Admin authentication required.' }, { status: 401 }),
    };
  }
}
