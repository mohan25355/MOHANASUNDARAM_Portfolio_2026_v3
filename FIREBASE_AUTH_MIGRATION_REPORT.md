# Firebase Authentication Migration Report

**Project:** MOHANASUNDARAM_Portfolio_2026_v3  
**Migration Scope:** Replace legacy standalone password-hash auth (`argon2` / `bcryptjs`) with Firebase Authentication (`firebase` client SDK + `firebase-admin` server SDK) backed by MongoDB server sessions and owner allowlisting.

---

## 1. End-to-End Authentication Architecture

1. **Client Sign-In (`src/app/admin/login/page.tsx`, `src/lib/firebase/client.ts`, `src/lib/firebase/auth.ts`)**
   - Uses Firebase Web SDK `getAuth(app)` configured with `inMemoryPersistence` only (no Firebase tokens stored in `localStorage` or `IndexedDB`).
   - Calls `signInWithEmailAndPassword(clientAuth, email, password)`, requests a fresh ID token (`getIdToken(true)`), and immediately clears client SDK auth state via `firebaseSignOut(clientAuth)`.
   - Login form starts empty, suppresses browser autofill (`autoComplete="off"` / `"new-password"`), supports password visibility toggle, and disables submission until both fields are provided.

2. **Server-Side Token Exchange & Verification (`src/app/api/auth/session/route.ts`, `src/lib/auth/session.ts`)**
   - `POST /api/auth/session` runs in Node.js runtime (`export const runtime = 'nodejs'`).
   - Validates same-origin CSRF headers (`verifyCsrfOrigin`).
   - Fails closed (`503`) via `diagnoseAuthConfig()` when required Firebase Admin, authorization policy, `ADMIN_SESSION_SECRET` (>= 32 chars), or `MONGODB_URI` configuration is missing.
   - Enforces persistent MongoDB rate limiting (`checkLoginRateLimit` / `recordFailedLoginAttempt`, scoped cleanly to `auth`, locking for 15 minutes on the 5th failed attempt in a 15-minute window).
   - Verifies the Firebase ID token cryptographically and against token revocation using `adminAuth.verifyIdToken(idToken, true)`.

3. **Explicit Owner Authorization Policy (Fail-Closed)**
   - Client-supplied emails, UIDs, or role claims in the request body are never trusted; identity is extracted strictly from the verified Firebase `decoded` token (`uid`, `email`).
   - Requires explicit authorization match via constant-time comparison (`crypto.timingSafeEqual` on SHA-256 digests) against server environment policy (`FIREBASE_ADMIN_UID`, `ADMIN_EMAIL` / legacy `ADMIN_USERNAME`), Firebase custom claim `decoded.admin === true`, or an active `owner` document in MongoDB `admins`.
   - Any `admins` document with `active: false` is immediately rejected (`403` on login, `401` on session check).

4. **HTTP-Only Server Session Cookie (`admin_session`)**
   - Mints a 256-bit cryptographically random session identifier (`sid`), stores only its SHA-256 digest (`sidHash`) in MongoDB `admin_sessions` with an 8-hour TTL (`SESSION_TTL_SECONDS = 28800`), and signs `${sid}.${expiresAtMs}` with HMAC-SHA256 (`ADMIN_SESSION_SECRET`).
   - Cookie flags: `httpOnly: true`, `secure: NODE_ENV === 'production'`, `sameSite: 'lax'`, `path: '/'`, `maxAge: 28800`.
   - Verified on every Edge Middleware request (`src/middleware.ts` via HMAC + expiration) and full Node.js API/SSR verification (`verifyAdminSession()` checks HMAC + MongoDB `admin_sessions` `revokedAt: null` + active owner check in `admins`).

5. **Logout & Revocation (`src/app/api/auth/logout/route.ts`, `revokeCurrentAdminSession()`)**
   - Dashboard logout calls `logoutFirebaseClient()` and `POST /api/auth/logout`.
   - Server marks the `admin_sessions` document `revokedAt: new Date()`, calls `adminAuth.revokeRefreshTokens(uid)`, and clears the `admin_session` cookie.

---

## 2. Removed Obsolete Custom-Password Artifacts

- Deleted `src/app/api/auth/login/` (legacy custom login endpoint).
- Deleted `scripts/hash-password.mjs` and `scripts/hash-password-argon2.mjs`.
- Uninstalled `argon2`, `bcryptjs`, and `@types/bcryptjs` from `package.json`.
- Replaced diagnostic logic (`src/lib/auth/diagnostics.ts`, `src/app/api/admin/auth/diagnostics/route.ts`) to inspect Firebase Admin SDK, authorization policy (`FIREBASE_ADMIN_UID` / `ADMIN_EMAIL`), session secret length, and MongoDB connection without returning sensitive values.

---

## 3. Content Security Policy Update (`next.config.mjs`)

- Added `https://identitytoolkit.googleapis.com` and `https://securetoken.googleapis.com` to `connect-src` in `next.config.mjs` so browser-side Firebase Auth sign-in requests are permitted while retaining strict CSP rules (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`).

---

## 4. Verification Summary

- Local integration tests verified:
  - Missing config fails closed (`503`).
  - Forged/invalid Firebase ID tokens return `401` (attempts 1–4) and trigger persistent MongoDB lockout `429` (`Retry-After` header) on attempt 5.
  - Tampered cookies, deactivated `admins` (`active: false`), CSRF cross-origin POSTs (`403`), and post-logout session cookie replay (`401`) are all rejected.
- Live Firebase Console Email/Password sign-in (`signInWithEmailAndPassword` against `portfolio-ms-2026` + real Google-signed ID token exchange) depends on live Firebase project credentials in Vercel and should be tested once deployed with `.env` configured.
