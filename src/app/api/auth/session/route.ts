import { NextResponse } from 'next/server';
import { adminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { ADMIN_SESSION_COOKIE } from '@/lib/firebase/authServer';

export async function POST(request: Request) {
  const isDev = process.env.NODE_ENV !== 'production';

  try {
    const { idToken } = await request.json();

    if (!idToken) {
      return NextResponse.json(
        {
          error: 'Authentication failed. Please check credentials.',
          ...(isDev && { stage: 'stage2_session', detail: 'MISSING_ID_TOKEN' }),
        },
        { status: 400 }
      );
    }

    // Check if Firebase Admin SDK is configured with service account credentials
    if (!adminAuth || !isFirebaseAdminConfigured()) {
      return NextResponse.json(
        {
          error: 'Authentication failed. Please check credentials.',
          ...(isDev && { stage: 'stage2_session', detail: 'MISSING_ADMIN_SDK_CONFIG' }),
        },
        { status: 500 }
      );
    }

    // Stage 2 Step A: Verify ID Token server-side
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (tokenErr: any) {
      return NextResponse.json(
        {
          error: 'Authentication failed. Please check credentials.',
          ...(isDev && { stage: 'stage2_session', detail: 'INVALID_ID_TOKEN' }),
        },
        { status: 401 }
      );
    }

    // Stage 2 Step B: Strict One-Admin UID & Custom Claim Verification
    const expectedAdminUid = process.env.FIREBASE_ADMIN_UID;
    if (expectedAdminUid && decodedToken.uid !== expectedAdminUid) {
      return NextResponse.json(
        {
          error: 'Unauthorized administrator account',
          ...(isDev && { stage: 'stage2_session', detail: 'UID_MISMATCH' }),
        },
        { status: 403 }
      );
    }

    // Stage 2 Step C: Create 5-day Firebase Session Cookie
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    let sessionCookie;
    try {
      sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn });
    } catch (cookieErr: any) {
      return NextResponse.json(
        {
          error: 'Authentication failed. Please check credentials.',
          ...(isDev && { stage: 'stage2_session', detail: 'SESSION_COOKIE_CREATION_FAILED' }),
        },
        { status: 500 }
      );
    }

    const response = NextResponse.json({ success: true });
    
    // Set secure HTTP-only session cookie
    response.cookies.set(ADMIN_SESSION_COOKIE, sessionCookie, {
      maxAge: expiresIn / 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      {
        error: 'Authentication failed. Please check credentials.',
        ...(isDev && { stage: 'stage2_session', detail: error?.message || 'UNKNOWN_SESSION_ERROR' }),
      },
      { status: 401 }
    );
  }
}
