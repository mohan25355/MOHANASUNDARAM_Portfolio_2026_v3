import 'server-only';
import type { App } from 'firebase-admin/app';
import type { Auth } from 'firebase-admin/auth';
import type { Database } from 'firebase-admin/database';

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

let adminApp: App | null = null;
let adminAuth: Auth | null = null;
let adminRtdb: Database | null = null;

function initFirebaseAdmin(): void {
  if (adminApp && adminAuth) return;

  try {
    // Load synchronous CommonJS subpaths so Next.js 14 Webpack never wraps routes in async ESM modules.
    const { getApps, initializeApp, cert } = require('firebase-admin/app') as typeof import('firebase-admin/app');
    const { getAuth } = require('firebase-admin/auth') as typeof import('firebase-admin/auth');

    const projectId = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PROJECT_ID || '');
    const clientEmail = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '');
    const privateKey = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(
      /\\n/g,
      '\n'
    );
    const databaseURL = stripSurroundingQuotes(
      process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || ''
    );

    if (getApps().length === 0) {
      if (projectId && clientEmail && privateKey) {
        adminApp = initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
          ...(databaseURL ? { databaseURL } : {}),
        });
      }
    } else {
      adminApp = getApps()[0];
    }

    if (adminApp) {
      adminAuth = getAuth(adminApp);
      if (databaseURL) {
        try {
          const { getDatabase } = require('firebase-admin/database') as typeof import('firebase-admin/database');
          adminRtdb = getDatabase(adminApp);
        } catch {
          adminRtdb = null;
        }
      }
    }
  } catch (error) {
    console.error(
      '[Firebase Admin] Credential initialization error:',
      error instanceof Error ? `${error.name}: ${error.message}` : 'UnknownError'
    );
    adminApp = null;
    adminAuth = null;
    adminRtdb = null;
  }
}

initFirebaseAdmin();

export function getAdminAuth(): Auth | null {
  if (!adminAuth) {
    initFirebaseAdmin();
  }
  return adminAuth;
}

export function getAdminRtdb(): Database | null {
  if (!adminRtdb) {
    initFirebaseAdmin();
  }
  return adminRtdb;
}

export { adminApp, adminAuth, adminRtdb };
