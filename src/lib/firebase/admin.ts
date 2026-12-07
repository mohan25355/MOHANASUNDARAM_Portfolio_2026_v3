import 'server-only';
import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getDatabase, Database } from 'firebase-admin/database';

export const isFirebaseAdminConfigured = (): boolean => {
  return Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY &&
    (process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL)
  );
};

const databaseURL =
  process.env.FIREBASE_DATABASE_URL ||
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  '';

let adminApp: App | null = null;
let adminRtdb: Database | null = null;

if (getApps().length === 0) {
  if (isFirebaseAdminConfigured()) {
    try {
      const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n');
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey,
        }),
        databaseURL,
      });
    } catch (error) {
      console.warn('[Firebase Admin] Credential initialization error:', error instanceof Error ? error.message : 'Unknown error');
    }
  }
} else {
  adminApp = getApps()[0];
}

if (adminApp) {
  adminRtdb = getDatabase(adminApp);
}

export { adminApp, adminRtdb };
