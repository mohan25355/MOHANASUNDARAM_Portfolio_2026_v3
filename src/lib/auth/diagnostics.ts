import 'server-only';
import { getAdminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, ensureMongoIndexes } from '@/lib/mongodb/collections';
import { AuthDiagnosticCode, diagnoseAuthConfig } from './session';
import { MIN_SESSION_SECRET_LENGTH } from './constants';

export type { AuthDiagnosticCode };

export interface SafeAuthDiagnosticsResult {
  timestamp: string;
  healthy: boolean;
  failingCode: AuthDiagnosticCode | null;
  checks: {
    firebaseAdminConfigured: boolean;
    firebaseAdminInitialized: boolean;
    adminAuthPolicyConfigured: boolean;
    sessionSecretConfigured: boolean;
    sessionSecretLengthValid: boolean;
    mongodbConfigured: boolean;
    mongodbConnected: boolean;
    mongodbErrorCode: string | null;
    rateLimitStoreHealthy: boolean;
    sessionStoreHealthy: boolean;
    adminsCollectionHealthy: boolean;
  };
}

function stripQuotes(val: string | undefined): string {
  const trimmed = (val || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export async function runSafeAuthDiagnostics(): Promise<SafeAuthDiagnosticsResult> {
  const configDiag = diagnoseAuthConfig();
  const mongodbConfigured = isMongoDbConfigured();
  const secret = stripQuotes(process.env.ADMIN_SESSION_SECRET);
  const adminUidSet = Boolean(stripQuotes(process.env.FIREBASE_ADMIN_UID));
  const adminEmailSet = Boolean(stripQuotes(process.env.ADMIN_EMAIL || process.env.ADMIN_USERNAME));

  let mongodbConnected = false;
  let mongodbErrorCode: string | null = null;
  let rateLimitStoreHealthy = false;
  let sessionStoreHealthy = false;
  let adminsCollectionHealthy = false;

  if (mongodbConfigured) {
    try {
      const db = await getMongoDb();
      await db.command({ ping: 1 });
      await ensureMongoIndexes(db);
      mongodbConnected = true;

      try {
        await db.collection(COLLECTIONS.AUTH_RATE_LIMITS).findOne({}, { projection: { _id: 1 } });
        rateLimitStoreHealthy = true;
      } catch (rlErr) {
        mongodbErrorCode = rlErr instanceof Error ? rlErr.name : 'RateLimitQueryError';
      }

      try {
        await db.collection(COLLECTIONS.ADMIN_SESSIONS).findOne({}, { projection: { _id: 1 } });
        sessionStoreHealthy = true;
      } catch (sessErr) {
        if (!mongodbErrorCode) {
          mongodbErrorCode = sessErr instanceof Error ? sessErr.name : 'SessionQueryError';
        }
      }

      try {
        await db.collection(COLLECTIONS.ADMINS).findOne({}, { projection: { _id: 1 } });
        adminsCollectionHealthy = true;
      } catch (admErr) {
        if (!mongodbErrorCode) {
          mongodbErrorCode = admErr instanceof Error ? admErr.name : 'AdminsQueryError';
        }
      }
    } catch (connErr) {
      mongodbErrorCode = connErr instanceof Error ? connErr.name : 'MongoConnectionError';
    }
  }

  let failingCode: AuthDiagnosticCode | null = null;
  if (!configDiag.configured && configDiag.code) {
    failingCode = configDiag.code;
  } else if (!mongodbConfigured) {
    failingCode = 'MONGODB_CONFIG_MISSING';
  } else if (!mongodbConnected) {
    failingCode = 'MONGODB_CONNECTION_FAILURE';
  } else if (!rateLimitStoreHealthy) {
    failingCode = 'RATE_LIMIT_FAILURE';
  } else if (!sessionStoreHealthy || !adminsCollectionHealthy) {
    failingCode = 'SESSION_CREATION_FAILURE';
  }

  return {
    timestamp: new Date().toISOString(),
    healthy: failingCode === null,
    failingCode,
    checks: {
      firebaseAdminConfigured: isFirebaseAdminConfigured(),
      firebaseAdminInitialized: Boolean(getAdminAuth()),
      adminAuthPolicyConfigured: adminUidSet || adminEmailSet,
      sessionSecretConfigured: secret.length > 0,
      sessionSecretLengthValid: secret.length >= MIN_SESSION_SECRET_LENGTH,
      mongodbConfigured,
      mongodbConnected,
      mongodbErrorCode,
      rateLimitStoreHealthy,
      sessionStoreHealthy,
      adminsCollectionHealthy,
    },
  };
}
