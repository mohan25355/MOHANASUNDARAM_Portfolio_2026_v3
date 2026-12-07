import 'server-only';
import crypto from 'crypto';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import {
  RATE_LIMIT_LOCKOUT_MS,
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
} from './constants';

const RATE_LIMIT_COLLECTION = 'auth_rate_limits';
let indexesEnsured = false;

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds?: number;
  unavailable?: boolean;
}

async function getRateLimitCollection() {
  const db = await getMongoDb();
  const col = db.collection(RATE_LIMIT_COLLECTION);

  if (!indexesEnsured) {
    await col.createIndex({ key: 1 }, { unique: true });
    await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    indexesEnsured = true;
  }

  return col;
}

/**
 * Derive a trusted client IP bucket without blindly trusting arbitrary X-Forwarded-For headers.
 * Only Vercel's platform-controlled `x-vercel-forwarded-for` (or Node remote host) is used.
 */
function getTrustedClientIp(request: Request): string {
  const vercelIp = request.headers.get('x-vercel-forwarded-for');
  if (vercelIp && vercelIp.trim().length > 0) {
    return vercelIp.split(',')[0].trim();
  }

  // Fallback to a single local bucket so arbitrary spoofed X-Forwarded-For headers cannot bypass rate limits
  return 'direct-or-untrusted-proxy';
}

function buildRateLimitKeys(request: Request, username: string): string[] {
  const ipHash = crypto
    .createHash('sha256')
    .update(getTrustedClientIp(request), 'utf8')
    .digest('hex')
    .slice(0, 24);

  const userHash = crypto
    .createHash('sha256')
    .update((username || '').trim().toLowerCase(), 'utf8')
    .digest('hex')
    .slice(0, 24);

  return [`ip:${ipHash}`, `user:${userHash}`];
}

export async function checkLoginRateLimit(
  request: Request,
  username: string
): Promise<RateLimitCheckResult> {
  if (!isMongoDbConfigured()) {
    return { allowed: false, unavailable: true };
  }

  try {
    const col = await getRateLimitCollection();
    const keys = buildRateLimitKeys(request, username);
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
    console.error(
      '[Auth RateLimit] MongoDB check failed:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'UnknownError'
    );
    return { allowed: false, unavailable: true };
  }
}

export async function recordFailedLoginAttempt(
  request: Request,
  username: string
): Promise<{ locked: boolean; retryAfterSeconds?: number }> {
  if (!isMongoDbConfigured()) {
    return { locked: true, retryAfterSeconds: Math.ceil(RATE_LIMIT_LOCKOUT_MS / 1000) };
  }

  const col = await getRateLimitCollection();
  const keys = buildRateLimitKeys(request, username);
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

export async function clearLoginRateLimit(request: Request, username: string): Promise<void> {
  if (!isMongoDbConfigured()) return;
  try {
    const col = await getRateLimitCollection();
    const keys = buildRateLimitKeys(request, username);
    await col.deleteMany({ key: { $in: keys } });
  } catch {
    // Non-fatal cleanup
  }
}
