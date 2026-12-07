import 'server-only';
import crypto from 'crypto';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import {
  RATE_LIMIT_LOCKOUT_MS,
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
} from './constants';
import type { AuthDiagnosticCode } from './session';

const RATE_LIMIT_COLLECTION = 'auth_rate_limits';
let indexesEnsured = false;

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  unavailable?: boolean;
  errorCode?: AuthDiagnosticCode;
}

async function getRateLimitCollection() {
  const db = await getMongoDb();
  const col = db.collection(RATE_LIMIT_COLLECTION);

  if (!indexesEnsured) {
    try {
      await col.createIndex({ key: 1 }, { unique: true });
      await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      indexesEnsured = true;
    } catch (idxErr) {
      console.warn(
        '[Auth RateLimit] Index creation warning:',
        idxErr instanceof Error ? idxErr.name : 'UnknownError'
      );
    }
  }

  return col;
}

function getTrustedClientIp(request: Request): string {
  const vercelIp = request.headers.get('x-vercel-forwarded-for');
  if (vercelIp && vercelIp.trim().length > 0) {
    return vercelIp.split(',')[0].trim();
  }
  return 'direct-or-untrusted-proxy';
}

function buildRateLimitKeys(request: Request, username: string, scope = 'auth'): string[] {
  const ipHash = crypto
    .createHash('sha256')
    .update(getTrustedClientIp(request), 'utf8')
    .digest('hex')
    .slice(0, 24);

  const keys = [`ip:${scope}:${ipHash}`];

  const normalizedUser = (username || '').trim().toLowerCase();
  if (normalizedUser.length > 0) {
    const userHash = crypto
      .createHash('sha256')
      .update(normalizedUser, 'utf8')
      .digest('hex')
      .slice(0, 24);
    keys.push(`user:${scope}:${userHash}`);
  }

  return keys;
}

function classifyMongoFailure(err: unknown): AuthDiagnosticCode {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : '';
  if (
    name === 'MongoServerSelectionError' ||
    name === 'MongoNetworkError' ||
    name === 'MongoAPIError' ||
    name === 'MongoParseError' ||
    msg.includes('MONGODB_CONFIG_MISSING') ||
    msg.includes('authentication failed')
  ) {
    return 'MONGODB_CONNECTION_FAILURE';
  }
  return 'RATE_LIMIT_FAILURE';
}

export async function checkLoginRateLimit(
  request: Request,
  username: string,
  scope = 'auth'
): Promise<RateLimitCheckResult> {
  if (!isMongoDbConfigured()) {
    return { allowed: false, unavailable: true, errorCode: 'MONGODB_CONFIG_MISSING' };
  }

  let col;
  try {
    col = await getRateLimitCollection();
  } catch (connErr) {
    const code = classifyMongoFailure(connErr);
    console.error(
      `[Auth RateLimit] ${code}:`,
      connErr instanceof Error ? `${connErr.name}: ${connErr.message}` : 'UnknownError'
    );
    return { allowed: false, unavailable: true, errorCode: code };
  }

  try {
    const keys = buildRateLimitKeys(request, username, scope);
    const now = new Date();

    const records = await col.find({ key: { $in: keys } }).toArray();
    for (const rec of records) {
      if (rec.lockedUntil && new Date(rec.lockedUntil) > now) {
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((new Date(rec.lockedUntil).getTime() - now.getTime()) / 1000)
        );
        return { allowed: false, retryAfterSeconds };
      }
    }

    return { allowed: true };
  } catch (err) {
    const code = classifyMongoFailure(err);
    console.error(
      `[Auth RateLimit] ${code}:`,
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    return { allowed: false, unavailable: true, errorCode: code };
  }
}

export async function recordFailedLoginAttempt(
  request: Request,
  username: string,
  scope = 'auth'
): Promise<{ locked: boolean; retryAfterSeconds?: number }> {
  if (!isMongoDbConfigured()) {
    return { locked: true, retryAfterSeconds: Math.ceil(RATE_LIMIT_LOCKOUT_MS / 1000) };
  }

  const col = await getRateLimitCollection();
  const keys = buildRateLimitKeys(request, username, scope);
  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS);

  let isLocked = false;
  let maxRetrySeconds = 0;

  for (const key of keys) {
    const existing = await col.findOne({ key });

    if (!existing || new Date(existing.windowStart) <= windowStartCutoff) {
      await col.updateOne(
        { key },
        {
          $set: {
            key,
            count: 1,
            windowStart: now,
            lockedUntil: null,
            expiresAt: new Date(now.getTime() + RATE_LIMIT_WINDOW_MS + RATE_LIMIT_LOCKOUT_MS),
          },
        },
        { upsert: true }
      );
      continue;
    }

    const nextCount = (existing.count || 0) + 1;
    const shouldLock = nextCount >= RATE_LIMIT_MAX_ATTEMPTS;
    const lockedUntil = shouldLock
      ? new Date(now.getTime() + RATE_LIMIT_LOCKOUT_MS)
      : existing.lockedUntil || null;

    await col.updateOne(
      { key },
      {
        $set: {
          count: nextCount,
          lockedUntil,
          expiresAt: new Date(now.getTime() + RATE_LIMIT_WINDOW_MS + RATE_LIMIT_LOCKOUT_MS),
        },
      }
    );

    if (shouldLock && lockedUntil) {
      isLocked = true;
      const secs = Math.ceil((lockedUntil.getTime() - now.getTime()) / 1000);
      if (secs > maxRetrySeconds) maxRetrySeconds = secs;
    }
  }

  return isLocked ? { locked: true, retryAfterSeconds: maxRetrySeconds } : { locked: false };
}

export async function clearLoginRateLimit(
  request: Request,
  username: string,
  scope = 'auth'
): Promise<void> {
  if (!isMongoDbConfigured()) return;
  try {
    const col = await getRateLimitCollection();
    const keys = buildRateLimitKeys(request, username, scope);
    await col.deleteMany({ key: { $in: keys } });
  } catch {
    // Non-fatal cleanup
  }
}
