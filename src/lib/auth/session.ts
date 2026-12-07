import 'server-only';
import crypto from 'crypto';
import { cookies } from 'next/headers';
import {
  getAdminAuth,
  getFirebaseAdminInitStatus,
  type FirebaseAdminErrorCode,
} from '@/lib/firebase/admin';
import {
  classifyMongoError,
  getMongoDb,
  isMongoDbConfigured,
  sanitizeMongoErrorForLog,
  type MongoErrorCode,
} from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import {
  ADMIN_SESSION_COOKIE,
  MIN_SESSION_SECRET_LENGTH,
  SESSION_TTL_MS,
  SESSION_TTL_SECONDS,
} from './constants';
import { parseSessionToken } from './edgeSession';
import { AdminRole, normalizeAdminRole } from './roles';

export type AuthDiagnosticCode =
  | FirebaseAdminErrorCode
  | MongoErrorCode
  | 'FIREBASE_ADMIN_INIT_FAILURE'
  | 'ADMIN_AUTH_POLICY_MISSING'
  | 'SESSION_SECRET_INVALID'
  | 'MONGODB_CONNECTION_FAILURE'
  | 'RATE_LIMIT_FAILURE'
  | 'SESSION_CREATION_FAILURE';

export interface AdminSessionInfo {
  uid: string;
  email: string;
  role: AdminRole;
  sidHash: string;
  expiresAt: Date;
}

export interface AuthConfigDiagnosis {
  configured: boolean;
  code?: AuthDiagnosticCode;
  detail?: string;
}

export type FirebaseTokenAuthResult =
  | { ok: true; uid: string; email: string; role: AdminRole }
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
  const fbStatus = getFirebaseAdminInitStatus();
  if (!fbStatus.configured) {
    return { configured: false, code: 'FIREBASE_ADMIN_CONFIG_MISSING', detail: 'FIREBASE_ADMIN_*' };
  }
  if (!fbStatus.initialized) {
    return {
      configured: false,
      code: fbStatus.code || 'FIREBASE_ADMIN_INITIALIZATION_FAILED',
      detail: 'adminAuth_null',
    };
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
    return { configured: false, code: 'SESSION_SECRET_INVALID', detail: 'ADMIN_SESSION_SECRET' };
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
  const firebaseAuth = getAdminAuth();
  if (!diag.configured || !firebaseAuth) {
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
    decoded = await firebaseAuth.verifyIdToken(idToken, true);
  } catch (err: any) {
    const rawCode = typeof err?.code === 'string' ? err.code : '';
    const structuredCode =
      rawCode === 'auth/id-token-expired'
        ? 'FIREBASE_TOKEN_EXPIRED'
        : rawCode === 'auth/id-token-revoked'
        ? 'FIREBASE_TOKEN_REVOKED'
        : 'FIREBASE_TOKEN_INVALID';
    console.warn(
      `[Firebase Auth] ${structuredCode}:`,
      rawCode || (err instanceof Error ? err.name : 'UnknownError')
    );
    return {
      ok: false,
      status: 401,
      error: 'Authentication failed. Please check credentials.',
      code: structuredCode,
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

  const expectedUid = getConfiguredAdminUid();
  const expectedEmail = getConfiguredAdminEmail();
  const matchesEnvUid = Boolean(expectedUid && constantTimeEqualStrings(verifiedUid, expectedUid));
  const matchesEnvEmail = Boolean(
    expectedEmail && verifiedEmail && constantTimeEqualStrings(verifiedEmail, expectedEmail)
  );

  // If explicit owner policy env vars are configured, reject mismatches immediately unless DB grants RBAC admin
  let assignedRole: AdminRole = 'Editor';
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

    const dbRole = existingAdmin ? normalizeAdminRole(existingAdmin.role) : null;
    const claimRole =
      decoded?.admin === true
        ? normalizeAdminRole(decoded?.role) || 'Admin'
        : null;

    const isEnvOwner = Boolean(
      (expectedUid && expectedEmail && matchesEnvUid && matchesEnvEmail) ||
        (expectedUid && !expectedEmail && matchesEnvUid) ||
        (!expectedUid && expectedEmail && matchesEnvEmail)
    );
    const isDbAdmin = Boolean(existingAdmin && existingAdmin.active === true && dbRole !== null);
    const isClaimAdmin = Boolean(claimRole !== null);

    // Prevent mismatched env UID/email overrides when env policy restricts owner identity unless explicitly in admins collection
    if ((expectedUid && !matchesEnvUid) || (expectedEmail && !matchesEnvEmail)) {
      if (!isDbAdmin && !isClaimAdmin) {
        return {
          ok: false,
          status: 403,
          error: 'Unauthorized administrator account.',
          code: expectedUid && !matchesEnvUid ? 'ADMIN_UID_MISMATCH' : 'ADMIN_EMAIL_MISMATCH',
        };
      }
    }

    if (!isEnvOwner && !isDbAdmin && !isClaimAdmin) {
      return {
        ok: false,
        status: 403,
        error: 'Unauthorized administrator account.',
        code: 'ADMIN_ACCOUNT_NOT_FOUND',
      };
    }

    assignedRole = isEnvOwner ? 'Super Admin' : dbRole || claimRole || 'Editor';

    const now = new Date();
    const adminFilter = existingAdmin?._id ? { _id: existingAdmin._id } : { uid: verifiedUid };
    await adminsCol.updateOne(
      adminFilter,
      {
        $set: {
          uid: verifiedUid,
          email: verifiedEmail || existingAdmin?.email || '',
          role: assignedRole,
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
    const mongoCode = classifyMongoError(dbErr);
    console.error(
      `[Auth] MongoDB admins policy check failed (${mongoCode}):`,
      sanitizeMongoErrorForLog(dbErr)
    );
    return {
      ok: false,
      status: 503,
      error: 'Authentication service is temporarily unavailable.',
      code: mongoCode,
    };
  }

  return {
    ok: true,
    uid: verifiedUid,
    email: verifiedEmail,
    role: assignedRole,
  };
}

export async function createAdminSession(identity: {
  uid: string;
  email: string;
  role: AdminRole;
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
    role: identity.role,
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

    const adminsCol = await getReadyCollection(COLLECTIONS.ADMINS);
    const adminDoc = await adminsCol.findOne({ uid: sessionUid });
    if (adminDoc && adminDoc.active === false) {
      return null;
    }

    const isEnvOwner = Boolean(
      (!expectedUid || constantTimeEqualStrings(sessionUid, expectedUid)) &&
        (!expectedEmail || (sessionEmail && constantTimeEqualStrings(sessionEmail, expectedEmail))) &&
        (expectedUid || expectedEmail)
    );
    const role: AdminRole | null =
      (adminDoc ? normalizeAdminRole(adminDoc.role) : null) ||
      normalizeAdminRole(sessionDoc.role) ||
      (isEnvOwner ? 'Super Admin' : null);

    if (!role) {
      return null;
    }

    if (!isEnvOwner && (!adminDoc || adminDoc.active !== true)) {
      return null;
    }

    return {
      uid: sessionUid,
      email: sessionEmail,
      role,
      sidHash,
      expiresAt: new Date(sessionDoc.expiresAt),
    };
  } catch (err) {
    console.error('[Auth] Session verification error:', err instanceof Error ? err.name : 'UnknownError');
    return null;
  }
}

export async function refreshSessionCookieIfNeeded(
  session: AdminSessionInfo
): Promise<{ cookieValue: string; expiresAt: Date } | null> {
  try {
    const remainingMs = session.expiresAt.getTime() - Date.now();
    // Refresh only when less than half of the 8h window remains
    if (remainingMs > SESSION_TTL_MS / 2) return null;

    const secret = getSessionSecret();
    if (!secret || secret.length < MIN_SESSION_SECRET_LENGTH) return null;

    const cookieStore = cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const parsed = parseSessionToken(rawCookie);
    if (!parsed) return null;

    const newExpiresAtMs = Date.now() + SESSION_TTL_MS;
    const newExpiresAt = new Date(newExpiresAtMs);
    const sessionsCol = await getReadyCollection(COLLECTIONS.ADMIN_SESSIONS);
    const res = await sessionsCol.updateOne(
      { sidHash: session.sidHash, revokedAt: null },
      { $set: { expiresAt: newExpiresAt } }
    );
    if (res.matchedCount === 0) return null;

    const payload = `${parsed.sid}.${newExpiresAtMs}`;
    const signature = signPayload(payload, secret);
    return {
      cookieValue: `${payload}.${signature}`,
      expiresAt: newExpiresAt,
    };
  } catch {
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

    const firebaseAuth = getAdminAuth();
    if (doc?.uid && firebaseAuth) {
      await firebaseAuth.revokeRefreshTokens(doc.uid).catch(() => {});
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
