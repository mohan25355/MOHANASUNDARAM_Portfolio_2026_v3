import 'server-only';
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { adminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import {
  ADMIN_SESSION_COOKIE,
  MIN_SESSION_SECRET_LENGTH,
  SESSION_TTL_MS,
  SESSION_TTL_SECONDS,
} from './constants';
import { parseSessionToken } from './edgeSession';

export type AuthDiagnosticCode =
  | 'FIREBASE_ADMIN_CONFIG_MISSING'
  | 'FIREBASE_ADMIN_INIT_FAILURE'
  | 'ADMIN_AUTH_POLICY_MISSING'
  | 'SESSION_SECRET_MISSING'
  | 'MONGODB_CONFIG_MISSING'
  | 'MONGODB_CONNECTION_FAILURE'
  | 'RATE_LIMIT_FAILURE'
  | 'SESSION_CREATION_FAILURE';

export interface AdminSessionInfo {
  uid: string;
  email: string;
  sidHash: string;
  expiresAt: Date;
}

export interface AuthConfigDiagnosis {
  configured: boolean;
  code?: AuthDiagnosticCode;
  detail?: string;
}

export type FirebaseTokenAuthResult =
  | { ok: true; uid: string; email: string }
  | { ok: false; status: 401 | 403 | 503; error: string; code?: string };

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getSessionSecret(): string {
  return stripSurroundingQuotes(process.env.ADMIN_SESSION_SECRET || '');
}

function getConfiguredAdminUid(): string {
  return stripSurroundingQuotes(process.env.FIREBASE_ADMIN_UID || '');
}

function getConfiguredAdminEmail(): string {
  return stripSurroundingQuotes(
    process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME || ''
  ).toLowerCase();
}

export function diagnoseAuthConfig(): AuthConfigDiagnosis {
  if (!isFirebaseAdminConfigured()) {
    return { configured: false, code: 'FIREBASE_ADMIN_CONFIG_MISSING', detail: 'FIREBASE_ADMIN_*' };
  }
  if (!adminAuth) {
    return { configured: false, code: 'FIREBASE_ADMIN_INIT_FAILURE', detail: 'adminAuth_null' };
  }
  const hasUidPolicy = Boolean(getConfiguredAdminUid());
  const hasEmailPolicy = Boolean(getConfiguredAdminEmail());
  if (!hasUidPolicy && !hasEmailPolicy) {
    return {
      configured: false,
      code: 'ADMIN_AUTH_POLICY_MISSING',
      detail: 'FIREBASE_ADMIN_UID_OR_ADMIN_EMAIL',
    };
  }
  const secret = getSessionSecret();
  if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) {
    return { configured: false, code: 'SESSION_SECRET_MISSING', detail: 'ADMIN_SESSION_SECRET' };
  }
  if (!isMongoDbConfigured()) {
    return { configured: false, code: 'MONGODB_CONFIG_MISSING', detail: 'MONGODB_URI' };
  }
  return { configured: true };
}

export function isAuthSystemConfigured(): boolean {
  return diagnoseAuthConfig().configured;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

function constantTimeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Verifies a Firebase ID token server-side and enforces strict administrator authorization.
 * Never trusts client-supplied email, UID, or role flags.
 */
export async function verifyFirebaseIdTokenAndAuthorize(
  idToken: string
): Promise<FirebaseTokenAuthResult> {
  const diag = diagnoseAuthConfig();
  if (!diag.configured || !adminAuth) {
    return {
      ok: false,
      status: 503,
      error: 'Authentication service is temporarily unavailable.',
      code: diag.code,
    };
  }

  let decoded: any;
  try {
    // checkRevoked = true rejects tokens for disabled or revoked accounts
    decoded = await adminAuth.verifyIdToken(idToken, true);
  } catch (err: any) {
    console.warn(
      '[Firebase Auth] ID token verification failed:',
      err?.code || (err instanceof Error ? err.name : 'UnknownError')
    );
    return {
      ok: false,
      status: 401,
      error: 'Authentication failed. Please check credentials.',
      code: 'INVALID_FIREBASE_ID_TOKEN',
    };
  }

  const verifiedUid = typeof decoded?.uid === 'string' ? decoded.uid : '';
  const verifiedEmail =
    typeof decoded?.email === 'string' ? decoded.email.trim().toLowerCase() : '';

  if (!verifiedUid) {
    return {
      ok: false,
      status: 401,
      error: 'Authentication failed. Please check credentials.',
      code: 'MISSING_UID_IN_TOKEN',
    };
  }

  // Explicit server-side administrator authorization policy (fail-closed)
  const expectedUid = getConfiguredAdminUid();
  const expectedEmail = getConfiguredAdminEmail();

  if (expectedUid && !constantTimeEqualStrings(verifiedUid, expectedUid)) {
    return {
      ok: false,
      status: 403,
      error: 'Unauthorized administrator account.',
      code: 'UID_MISMATCH',
    };
  }

  if (expectedEmail) {
    if (!verifiedEmail || !constantTimeEqualStrings(verifiedEmail, expectedEmail)) {
      return {
        ok: false,
        status: 403,
        error: 'Unauthorized administrator account.',
        code: 'EMAIL_MISMATCH',
      };
    }
  }

  // Also check MongoDB admins collection for explicit deactivation or RBAC policy
  try {
    const adminsCol = await getReadyCollection(COLLECTIONS.ADMINS);
    const existingAdmin = await adminsCol.findOne({
      $or: [
        { uid: verifiedUid },
        ...(verifiedEmail ? [{ email: verifiedEmail }] : []),
      ],
    });

    if (existingAdmin && existingAdmin.active === false) {
      return {
        ok: false,
        status: 403,
        error: 'Unauthorized administrator account.',
        code: 'ADMIN_DISABLED_IN_DB',
      };
    }

    const matchesPolicy = Boolean(
      (expectedUid && constantTimeEqualStrings(verifiedUid, expectedUid)) ||
        (expectedEmail && verifiedEmail && constantTimeEqualStrings(verifiedEmail, expectedEmail)) ||
        decoded?.admin === true ||
        (existingAdmin && existingAdmin.active === true && existingAdmin.role === 'owner')
    );

    if (!matchesPolicy) {
      return {
        ok: false,
        status: 403,
        error: 'Unauthorized administrator account.',
        code: 'NO_ADMIN_POLICY_MATCH',
      };
    }

    // Idempotently record/refresh verified owner identity in MongoDB admins collection
    const now = new Date();
    await adminsCol.updateOne(
      { uid: verifiedUid },
      {
        $set: {
          uid: verifiedUid,
          email: verifiedEmail || existingAdmin?.email || '',
          role: 'owner',
          active: true,
          lastLoginAt: now,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );
  } catch (dbErr) {
    console.error(
      '[Auth] MongoDB admins policy check failed:',
      dbErr instanceof Error ? dbErr.name : 'UnknownError'
    );
    return {
      ok: false,
      status: 503,
      error: 'Authentication service is temporarily unavailable.',
      code: 'MONGODB_CONNECTION_FAILURE',
    };
  }

  return {
    ok: true,
    uid: verifiedUid,
    email: verifiedEmail,
  };
}

export async function createAdminSession(identity: {
  uid: string;
  email: string;
}): Promise<{ cookieValue: string; expiresAt: Date }> {
  const diag = diagnoseAuthConfig();
  if (!diag.configured) {
    throw new Error(diag.code || 'AUTH_SYSTEM_UNCONFIGURED');
  }

  const secret = getSessionSecret();
  const sid = crypto.randomBytes(32).toString('hex');
  const sidHash = sha256Hex(sid);
  const now = new Date();
  const expiresAtMs = now.getTime() + SESSION_TTL_MS;
  const expiresAt = new Date(expiresAtMs);

  const sessionsCol = await getReadyCollection(COLLECTIONS.ADMIN_SESSIONS);
  await sessionsCol.insertOne({
    sidHash,
    uid: identity.uid,
    email: identity.email.trim().toLowerCase(),
    createdAt: now,
    expiresAt,
    revokedAt: null,
  });

  const payload = `${sid}.${expiresAtMs}`;
  const signature = signPayload(payload, secret);

  return {
    cookieValue: `${payload}.${signature}`,
    expiresAt,
  };
}

export async function verifyAdminSession(): Promise<AdminSessionInfo | null> {
  try {
    const secret = getSessionSecret();
    if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH || !isMongoDbConfigured()) {
      return null;
    }

    const expectedUid = getConfiguredAdminUid();
    const expectedEmail = getConfiguredAdminEmail();
    if (!expectedUid && !expectedEmail) {
      return null;
    }

    const cookieStore = cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const parsed = parseSessionToken(rawCookie);
    if (!parsed) {
      return null;
    }

    if (parsed.expiresAt <= Date.now()) {
      return null;
    }

    const expectedSig = signPayload(`${parsed.sid}.${parsed.expiresAt}`, secret);
    const sigBuf = Buffer.from(parsed.signature, 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const sidHash = sha256Hex(parsed.sid);
    const sessionsCol = await getReadyCollection(COLLECTIONS.ADMIN_SESSIONS);
    const now = new Date();

    const sessionDoc = await sessionsCol.findOne({
      sidHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    });

    if (!sessionDoc || typeof sessionDoc.uid !== 'string') {
      return null;
    }

    const sessionUid = sessionDoc.uid;
    const sessionEmail =
      typeof sessionDoc.email === 'string' ? sessionDoc.email.trim().toLowerCase() : '';

    if (expectedUid && !constantTimeEqualStrings(sessionUid, expectedUid)) {
      return null;
    }
    if (expectedEmail && (!sessionEmail || !constantTimeEqualStrings(sessionEmail, expectedEmail))) {
      return null;
    }

    const adminsCol = await getReadyCollection(COLLECTIONS.ADMINS);
    const adminDoc = await adminsCol.findOne({ uid: sessionUid });
    if (adminDoc && adminDoc.active === false) {
      return null;
    }

    return {
      uid: sessionUid,
      email: sessionEmail,
      sidHash,
      expiresAt: new Date(sessionDoc.expiresAt),
    };
  } catch (err) {
    console.error('[Auth] Session verification error:', err instanceof Error ? err.name : 'UnknownError');
    return null;
  }
}

export async function revokeCurrentAdminSession(): Promise<void> {
  try {
    if (!isMongoDbConfigured()) return;

    const cookieStore = cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const parsed = parseSessionToken(rawCookie);
    if (!parsed) return;

    const sidHash = sha256Hex(parsed.sid);
    const db = await getMongoDb();
    const sessionsCol = db.collection(COLLECTIONS.ADMIN_SESSIONS);
    const doc = await sessionsCol.findOneAndUpdate(
      { sidHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    if (doc?.uid && adminAuth) {
      await adminAuth.revokeRefreshTokens(doc.uid).catch(() => {});
    }
  } catch (err) {
    console.error('[Auth] Session revocation warning:', err instanceof Error ? err.name : 'UnknownError');
  }
}

export async function requireAdmin(): Promise<AdminSessionInfo> {
  const session = await verifyAdminSession();
  if (!session) {
    throw new Error('UNAUTHORIZED_ADMIN');
  }
  return session;
}

export function getAdminCookieOptions(maxAgeSeconds = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
