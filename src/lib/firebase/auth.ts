import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  setPersistence,
  inMemoryPersistence,
} from 'firebase/auth';
import { auth as clientAuth, isFirebaseConfigured } from './client';

export class FirebaseLoginError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'FirebaseLoginError';
    this.code = code;
  }
}

/**
 * Authenticates via Firebase Web SDK using in-memory persistence only,
 * obtains a fresh ID token for server-side verification, and clears client SDK state.
 */
export async function signInWithFirebaseForSession(
  email: string,
  password: string
): Promise<{ idToken: string }> {
  if (!isFirebaseConfigured() || !clientAuth) {
    throw new FirebaseLoginError(
      'auth/service-unavailable',
      'Authentication service is temporarily unavailable.'
    );
  }

  try {
    // Never persist Firebase client tokens to localStorage/IndexedDB
    await setPersistence(clientAuth, inMemoryPersistence);
    const credential = await signInWithEmailAndPassword(clientAuth, email, password);
    const idToken = await credential.user.getIdToken(true);
    // Clear client SDK auth state immediately; server HTTP-only admin_session is authoritative
    await firebaseSignOut(clientAuth).catch(() => {});
    return { idToken };
  } catch (err: any) {
    const code = typeof err?.code === 'string' ? err.code : 'auth/unknown-error';
    if (code === 'auth/too-many-requests') {
      throw new FirebaseLoginError(
        code,
        'Too many failed login attempts. Please try again later.'
      );
    }
    if (code === 'auth/network-request-failed' || code === 'auth/internal-error') {
      throw new FirebaseLoginError(
        code,
        'Authentication service is temporarily unavailable.'
      );
    }
    throw new FirebaseLoginError(code, 'Invalid credentials.');
  }
}

export async function logoutFirebaseClient(): Promise<void> {
  if (!clientAuth) return;
  try {
    await firebaseSignOut(clientAuth);
  } catch {
    // Ignore client sign-out error
  }
}
