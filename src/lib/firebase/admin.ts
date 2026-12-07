import 'server-only';
import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getDatabase, Database } from 'firebase-admin/database';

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

export const isFirebaseAdminConfigured = (): boolean => {
  return Boolean(
    stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PROJECT_ID || '') &&
      stripSurroundingQuotes(process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '') &&
      stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PRIVATE_KEY || '')
  );
};

const projectId = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PROJECT_ID || '');
const clientEmail = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '');
const privateKey = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(
  /\\n/g,
  '\n'
);
const databaseURL = stripSurroundingQuotes(
  process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || ''
);

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminRtdb: Database | null = null;

if (getApps().length === 0) {
  if (isFirebaseAdminConfigured()) {
    try {
      adminApp = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        ...(databaseURL ? { databaseURL } : {}),
      });
    } catch (error) {
      console.error(
        '[Firebase Admin] Credential initialization error:',
        error instanceof Error ? error.name : 'UnknownError'
      );
    }
  }
} else {
  adminApp = getApps()[0];
}

if (adminApp) {
  adminAuth = getAuth(adminApp);
  if (databaseURL) {
    try {
      adminRtdb = getDatabase(adminApp);
    } catch {
      adminRtdb = null;
    }
  }
}

export { adminApp, adminAuth, adminRtdb };
