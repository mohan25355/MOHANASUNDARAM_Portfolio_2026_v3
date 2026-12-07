import 'server-only';
import crypto from 'crypto';
import argon2 from 'argon2';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import {
  ADMIN_SESSION_COOKIE,
  MIN_SESSION_SECRET_LENGTH,
  SESSION_TTL_MS,
  SESSION_TTL_SECONDS,
} from './constants';
import { parseSessionToken } from './edgeSession';

const SESSIONS_COLLECTION = 'admin_sessions';
const ARGON2ID_HASH_REGEX =
  /^\$argon2id\$v=\d+\$(?:[a-z]+=[A-Za-z0-9+/=-]+,)*m=\d+,t=\d+,p=\d+(?:,[a-z]+=[A-Za-z0-9+/=-]+)*\$[A-Za-z0-9+/]+={0,2}\$[A-Za-z0-9+/]+={0,2}$/;
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
// Valid dummy hashes for constant-time timing mitigation when username fails
const DUMMY_ARGON2ID_HASH =
  '$argon2id$v=19$m=65536,t=3,p=1$ydW43wafuxf0hLm0F/wT0g$UqHsEosRMdWgy8SeOEAwhhDdGJ0pe4JLGV1hkLOUvcY';
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6U3f7G6J2W9E6f5U4B4i4e4G4J4K4L.';

let indexesEnsured = false;

export interface AdminSessionInfo {
  username: string;
  sidHash: string;
  expiresAt: Date;
}

interface AuthConfig {
  username: string;
  passwordHash: string;
  sessionSecret: string;
}

export interface AuthConfigDiagnosis {
  configured: boolean;
  reason?: string;
}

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

function isSupportedPasswordHash(hash: string): boolean {
  return ARGON2ID_HASH_REGEX.test(hash) || BCRYPT_HASH_REGEX.test(hash);
}

export function diagnoseAuthConfig(): AuthConfigDiagnosis {
  const username = stripSurroundingQuotes(process.env.ADMIN_USERNAME || '').toLowerCase();
  const passwordHash = stripSurroundingQuotes(process.env.ADMIN_PASSWORD_HASH || '');
  const sessionSecret = stripSurroundingQuotes(process.env.ADMIN_SESSION_SECRET || '');

  if (!username) {
    return { configured: false, reason: 'MISSING_ADMIN_USERNAME' };
  }
  if (!passwordHash) {
    return { configured: false, reason: 'MISSING_ADMIN_PASSWORD_HASH' };
  }
  if (!isSupportedPasswordHash(passwordHash)) {
    return { configured: false, reason: 'INVALID_ADMIN_PASSWORD_HASH_FORMAT' };
  }
  if (!sessionSecret) {
    return { configured: false, reason: 'MISSING_ADMIN_SESSION_SECRET' };
  }
  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    return { configured: false, reason: 'WEAK_ADMIN_SESSION_SECRET' };
  }
  if (!isMongoDbConfigured()) {
    return { configured: false, reason: 'MISSING_MONGODB_URI' };
  }

  return { configured: true };
}

function getAuthConfig(): AuthConfig | null {
  const username = stripSurroundingQuotes(process.env.ADMIN_USERNAME || '').toLowerCase();
  const passwordHash = stripSurroundingQuotes(process.env.ADMIN_PASSWORD_HASH || '');
  const sessionSecret = stripSurroundingQuotes(process.env.ADMIN_SESSION_SECRET || '');

  if (!username || !passwordHash || !sessionSecret) {
    return null;
  }

  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    return null;
  }

  if (!isSupportedPasswordHash(passwordHash)) {
    return null;
  }

  return { username, passwordHash, sessionSecret };
}

export function isAuthSystemConfigured(): boolean {
  return Boolean(getAuthConfig() && isMongoDbConfigured());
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

async function getSessionsCollection() {
  const db = await getMongoDb();
  const col = db.collection(SESSIONS_COLLECTION);

  if (!indexesEnsured) {
    await col.createIndex({ sidHash: 1 }, { unique: true });
    await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    indexesEnsured = true;
  }

  return col;
}

export async function verifyAdminCredentials(
  rawUsername: string,
  rawPassword: string
): Promise<boolean> {
  const config = getAuthConfig();
  if (!config || !isMongoDbConfigured()) {
    return false;
  }

  const normalizedInputUser = rawUsername.trim().toLowerCase();
  const usernameMatches = constantTimeEqualStrings(normalizedInputUser, config.username);

  let passwordMatches = false;
  try {
    if (ARGON2ID_HASH_REGEX.test(config.passwordHash)) {
      const targetHash = usernameMatches ? config.passwordHash : DUMMY_ARGON2ID_HASH;
      passwordMatches = await argon2.verify(targetHash, rawPassword);
    } else if (BCRYPT_HASH_REGEX.test(config.passwordHash)) {
      const targetHash = usernameMatches ? config.passwordHash : DUMMY_BCRYPT_HASH;
      passwordMatches = await bcrypt.compare(rawPassword, targetHash);
    }
  } catch (err) {
    console.error('[Auth] Password verification error:', err instanceof Error ? err.name : 'UnknownError');
    return false;
  }

  return usernameMatches && passwordMatches;
}

export async function createAdminSession(usernameInput: string): Promise<{
  cookieValue: string;
  expiresAt: Date;
}> {
  const config = getAuthConfig();
  if (!config || !isMongoDbConfigured()) {
    throw new Error('AUTH_SYSTEM_UNCONFIGURED');
  }

  const sid = crypto.randomBytes(32).toString('hex');
  const sidHash = sha256Hex(sid);
  const now = new Date();
  const expiresAtMs = now.getTime() + SESSION_TTL_MS;
  const expiresAt = new Date(expiresAtMs);

  const col = await getSessionsCollection();
  await col.insertOne({
    sidHash,
    username: usernameInput.trim().toLowerCase(),
    createdAt: now,
    expiresAt,
    revokedAt: null,
  });

  const payload = `${sid}.${expiresAtMs}`;
  const signature = signPayload(payload, config.sessionSecret);

  return {
    cookieValue: `${payload}.${signature}`,
    expiresAt,
  };
}

export async function verifyAdminSession(): Promise<AdminSessionInfo | null> {
  try {
    const config = getAuthConfig();
    if (!config || !isMongoDbConfigured()) {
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

    const expectedSig = signPayload(`${parsed.sid}.${parsed.expiresAt}`, config.sessionSecret);
    const sigBuf = Buffer.from(parsed.signature, 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const sidHash = sha256Hex(parsed.sid);
    const col = await getSessionsCollection();
    const now = new Date();

    const sessionDoc = await col.findOne({
      sidHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    });

    if (!sessionDoc || typeof sessionDoc.username !== 'string') {
      return null;
    }

    if (!constantTimeEqualStrings(sessionDoc.username.toLowerCase(), config.username)) {
      return null;
    }

    return {
      username: sessionDoc.username,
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
    const col = await getSessionsCollection();
    await col.updateOne(
      { sidHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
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
