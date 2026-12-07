import 'server-only';
import { NextResponse } from 'next/server';
import { requireAdmin, AdminSessionInfo } from './session';
import { AdminRole, hasRequiredAdminRole } from './roles';
import { verifyCsrfOrigin, noStoreJson } from './csrf';

export type AdminGuardResult =
  | { ok: true; admin: AdminSessionInfo }
  | { ok: false; response: NextResponse };

export interface GuardAdminOptions {
  minRole?: AdminRole;
}

/**
 * Enforces CSRF origin check (for state-changing requests), verified DB-backed admin session,
 * and minimum RBAC role ('Super Admin' | 'Admin' | 'Editor').
 */
export async function guardAdminApi(
  request: Request,
  options?: GuardAdminOptions
): Promise<AdminGuardResult> {
  if (!verifyCsrfOrigin(request)) {
    return {
      ok: false,
      response: noStoreJson({ error: 'Forbidden. Invalid request origin.' }, { status: 403 }),
    };
  }

  let admin: AdminSessionInfo;
  try {
    admin = await requireAdmin();
  } catch {
    return {
      ok: false,
      response: noStoreJson({ error: 'Unauthorized. Admin authentication required.' }, { status: 401 }),
    };
  }

  const minRole = options?.minRole || 'Editor';
  if (!hasRequiredAdminRole(admin.role, minRole)) {
    return {
      ok: false,
      response: noStoreJson(
        { error: `Forbidden. Requires ${minRole} permissions.` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, admin };
}
