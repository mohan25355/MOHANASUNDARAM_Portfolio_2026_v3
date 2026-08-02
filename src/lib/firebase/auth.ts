import { auth as clientAuth } from './client';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';

export interface AdminUserSession {
  uid: string;
  email: string | null;
  isAdmin: boolean;
}

export class Stage1AuthError extends Error {
  code: string;
  stage: 'stage1_auth';

  constructor(code: string, message: string) {
    super(message);
    this.name = 'Stage1AuthError';
    this.code = code;
    this.stage = 'stage1_auth';
  }
}

// Client-side authentication functions
export const loginAdminClient = async (email: string, pass: string) => {
  try {
    const credential = await signInWithEmailAndPassword(clientAuth, email, pass);
    const idToken = await credential.user.getIdToken(true);
    const idTokenResult = await credential.user.getIdTokenResult();
    
    // Verify admin custom claim on client if present
    const isAdmin = Boolean(idTokenResult.claims.admin === true);

    return {
      user: credential.user,
      idToken,
      isAdmin,
    };
  } catch (err: any) {
    const errorCode = err?.code || 'auth/unknown-error';

    // In development mode only, log ONLY error.code to browser console (Never log credentials or tokens)
    if (process.env.NODE_ENV !== 'production') {
      console.error('[Firebase Auth Stage 1 Error Code]:', errorCode);
    }

    throw new Stage1AuthError(errorCode, err?.message || 'Authentication failed at Stage 1.');
  }
};

export const logoutAdminClient = async () => {
  try {
    await firebaseSignOut(clientAuth);
  } catch (e) {
    // Ignore signout error
  }
};

export const subscribeAuthState = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(clientAuth, callback);
};
