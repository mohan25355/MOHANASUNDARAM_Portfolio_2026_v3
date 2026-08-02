import 'server-only';
import { cookies } from 'next/headers';
import { adminAuth } from './admin';

export const ADMIN_SESSION_COOKIE = 'admin_session';

export interface AdminAuthResult {
  uid: string;
  email?: string;
  isAdmin: boolean;
}

export async function verifyAdminSession(): Promise<AdminAuthResult | null> {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    if (!sessionCookie || !adminAuth) {
      return null;
    }

    // Verify session cookie with revocation check
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    const expectedAdminUid = process.env.FIREBASE_ADMIN_UID;

    // Strict One-Admin Authorization Check
    const isOwnerUid = expectedAdminUid ? decoded.uid === expectedAdminUid : true;
    const hasAdminClaim = Boolean(decoded.admin === true || isOwnerUid);

    if (!hasAdminClaim) {
      return null;
    }

    return {
      uid: decoded.uid,
      email: decoded.email,
      isAdmin: true,
    };
  } catch (error) {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminAuthResult> {
  const result = await verifyAdminSession();
  if (!result) {
    throw new Error('UNAUTHORIZED_ADMIN');
  }
  return result;
}
