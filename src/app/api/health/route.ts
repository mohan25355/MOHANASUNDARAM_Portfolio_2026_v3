import { noStoreJson } from '@/lib/auth/csrf';
import { diagnoseAuthConfig } from '@/lib/auth/session';
import { getFirebaseAdminInitStatus } from '@/lib/firebase/admin';
import {
  classifyMongoError,
  getMongoDb,
  isMongoDbConfigured,
  sanitizeMongoErrorForLog,
} from '@/lib/mongodb/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Safe non-secret infrastructure health endpoint.
 * Never returns connection strings, credentials, keys, emails, UIDs, or stack traces.
 */
export async function GET() {
  const authConfig = diagnoseAuthConfig();
  const firebaseStatus = getFirebaseAdminInitStatus();
  const mongodbConfigured = isMongoDbConfigured();

  let mongodbOk = false;
  let mongodbCode: string | null = mongodbConfigured ? null : 'MONGODB_CONFIG_MISSING';

  if (mongodbConfigured) {
    try {
      const db = await getMongoDb();
      await db.command({ ping: 1 });
      mongodbOk = true;
    } catch (err) {
      mongodbCode = classifyMongoError(err);
      console.error(`[Health] MongoDB ping failed (${mongodbCode}):`, sanitizeMongoErrorForLog(err));
    }
  }

  const healthy = mongodbOk && firebaseStatus.initialized && authConfig.configured;

  return noStoreJson(
    {
      ok: healthy,
      timestamp: new Date().toISOString(),
      checks: {
        mongodb: {
          ok: mongodbOk,
          code: mongodbCode,
        },
        firebaseAdmin: {
          ok: firebaseStatus.initialized,
          code: firebaseStatus.code,
        },
        authConfig: {
          ok: authConfig.configured,
          code: authConfig.code || null,
        },
      },
    },
    { status: healthy ? 200 : 503 }
  );
}
