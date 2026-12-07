import 'server-only';
import type { App } from 'firebase-admin/app';
import type { Auth } from 'firebase-admin/auth';
import type { Database } from 'firebase-admin/database';

export type FirebaseAdminErrorCode =
  | 'FIREBASE_ADMIN_CONFIG_MISSING'
  | 'FIREBASE_ADMIN_PRIVATE_KEY_INVALID'
  | 'FIREBASE_ADMIN_INITIALIZATION_FAILED';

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

function normalizePrivateKey(raw: string): string {
  let cleaned = stripSurroundingQuotes(raw);
  // Handle accidentally pasted service-account JSON string if present
  if (cleaned.startsWith('{') && cleaned.includes('private_key')) {
    try {
      const parsed = JSON.parse(cleaned);
      if (typeof parsed?.private_key === 'string') {
        cleaned = parsed.private_key;
      }
    } catch {
      // Leave cleaned as-is; validation below will report structured code
    }
  }
  return cleaned
    .replace(/\\\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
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
let initErrorCode: FirebaseAdminErrorCode | null = null;

function initFirebaseAdmin(): void {
  if (adminApp && adminAuth) {
    initErrorCode = null;
    return;
  }

  const projectId = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_PROJECT_ID || '');
  const clientEmail = stripSurroundingQuotes(process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '');
  const privateKey = normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY || '');

  if (!projectId || !clientEmail || !privateKey) {
    initErrorCode = 'FIREBASE_ADMIN_CONFIG_MISSING';
    return;
  }

  if (!privateKey.includes('BEGIN PRIVATE KEY') || !privateKey.includes('END PRIVATE KEY')) {
    initErrorCode = 'FIREBASE_ADMIN_PRIVATE_KEY_INVALID';
    console.error('[Firebase Admin] Initialization failed: FIREBASE_ADMIN_PRIVATE_KEY_INVALID');
    return;
  }

  try {
    // Load synchronous CommonJS subpaths so Next.js 14 Webpack never wraps routes in async ESM modules.
    const { getApps, initializeApp, cert } = require('firebase-admin/app') as typeof import('firebase-admin/app');
    const { getAuth } = require('firebase-admin/auth') as typeof import('firebase-admin/auth');

    const databaseURL = stripSurroundingQuotes(
      process.env.FIREBASE_DATABASE_URL || process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || ''
    );

    if (getApps().length === 0) {
      adminApp = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        ...(databaseURL ? { databaseURL } : {}),
      });
    } else {
      adminApp = getApps()[0];
    }

    if (adminApp) {
      adminAuth = getAuth(adminApp);
      initErrorCode = null;
      if (databaseURL) {
        try {
          const { getDatabase } = require('firebase-admin/database') as typeof import('firebase-admin/database');
          adminRtdb = getDatabase(adminApp);
        } catch {
          adminRtdb = null;
        }
      }
    } else {
      initErrorCode = 'FIREBASE_ADMIN_INITIALIZATION_FAILED';
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    initErrorCode =
      msg.includes('pem') || msg.includes('private key') || msg.includes('asn1')
        ? 'FIREBASE_ADMIN_PRIVATE_KEY_INVALID'
        : 'FIREBASE_ADMIN_INITIALIZATION_FAILED';
    console.error(
      `[Firebase Admin] ${initErrorCode}:`,
      error instanceof Error ? error.name : 'UnknownError'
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

export function getFirebaseAdminInitStatus(): {
  configured: boolean;
  initialized: boolean;
  code: FirebaseAdminErrorCode | null;
} {
  const configured = isFirebaseAdminConfigured();
  const authInstance = getAdminAuth();
  return {
    configured,
    initialized: Boolean(authInstance),
    code: authInstance ? null : initErrorCode || 'FIREBASE_ADMIN_INITIALIZATION_FAILED',
  };
}

export { adminApp, adminAuth, adminRtdb };
