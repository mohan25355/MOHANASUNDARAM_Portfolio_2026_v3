import 'server-only';
import { getApps, initializeApp, cert, App } from 'firebase-admin/app';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getDatabase, Database } from 'firebase-admin/database';

export const isFirebaseAdminConfigured = (): boolean => {
  return Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY
  );
};

const databaseURL =
  process.env.FIREBASE_DATABASE_URL ||
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  'https://portfolio-ms-2026-default-rtdb.asia-southeast1.firebasedatabase.app';

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminRtdb: Database | null = null;

if (getApps().length === 0) {
  if (isFirebaseAdminConfigured()) {
    try {
      const privateKey = (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n');
      adminApp = initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: privateKey,
        }),
        databaseURL: databaseURL,
      });
    } catch (error) {
      console.warn('[Firebase Admin] Credential initialization error:', error);
    }
  } else {
    try {
      adminApp = initializeApp({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'portfolio-ms-2026',
        databaseURL: databaseURL,
      });
    } catch (e) {
      // Fallback instance ignored
    }
  }
} else {
  adminApp = getApps()[0];
}

if (adminApp) {
  adminAuth = getAuth(adminApp);
  adminRtdb = getDatabase(adminApp);
}

export { adminApp, adminAuth, adminRtdb };
