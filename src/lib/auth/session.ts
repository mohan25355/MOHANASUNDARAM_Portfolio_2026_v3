import 'server-only';
import crypto from 'crypto';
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
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;
// Valid dummy bcrypt hash (cost 12) for constant-time timing mitigation when username fails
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

function getAuthConfig(): AuthConfig | null {
  const username = (process.env.ADMIN_USERNAME || '').trim().toLowerCase();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const sessionSecret = process.env.ADMIN_SESSION_SECRET || '';

  if (!username || !passwordHash || !sessionSecret) {
    return null;
  }

  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    return null;
  }

  if (!BCRYPT_HASH_REGEX.test(passwordHash)) {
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
    // Fail closed if auth configuration or persistent session backend is missing
    return false;
  }

  const normalizedInputUser = rawUsername.trim().toLowerCase();
  const usernameMatches = constantTimeEqualStrings(normalizedInputUser, config.username);

  // Always run bcrypt comparison to prevent username-enumeration timing differences
  const targetHash = usernameMatches ? config.passwordHash : DUMMY_BCRYPT_HASH;
  const passwordMatches = await bcrypt.compare(rawPassword, targetHash);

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
    const col = await getSessionsCollection();
    await col.updateOne(
      { sidHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  } catch {
    // Best-effort revocation; cookie is always cleared on logout response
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
