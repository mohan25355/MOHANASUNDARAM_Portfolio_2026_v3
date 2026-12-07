# Security Implementation & Authentication Architecture

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Live Deployment:** `https://mohanasundaram-portfolio-2026-v3.vercel.app/`  
**Scope:** Removal of Firebase Authentication from admin login, standalone server-side authentication & session architecture, persistent MongoDB rate limiting, full admin route/API protection, Firebase RTDB persistence fixes, and security hardening.

---

## 1. Authentication Architecture (Standalone, Single-Owner)

Firebase Authentication has been completely removed from owner login, session verification, and admin SDK usage (`src/lib/firebase/auth.ts` and `src/lib/firebase/authServer.ts` removed; `firebase/auth` and `firebase-admin/auth` imports removed from `client.ts` and `admin.ts`).

Firebase Realtime Database (`adminRtdb` & `rtdb`) and MongoDB Atlas GridFS (`portfolioMedia`) remain intact for portfolio CMS data and media storage.

### Login & Session Flow
1. **Password Hash Generation (`scripts/hash-password.mjs`):**
   - Run locally via `npm run hash-password`.
   - Reads password from hidden TTY input (or stdin) without echoing, verifies confirmation, and prints only a `bcryptjs` cost-12 hash (`$2b$12$...`) to stdout.
2. **Credential Verification (`POST /api/auth/login` -> `src/lib/auth/session.ts`):**
   - Enforces CSRF origin check (`verifyCsrfOrigin`).
   - Fails closed (`503`) if `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (valid bcrypt regex), `ADMIN_SESSION_SECRET` (`>= 32` chars), or `MONGODB_URI` is missing/invalid.
   - Checks persistent MongoDB rate limit (`checkLoginRateLimit`).
   - Compares username via SHA-256 + `crypto.timingSafeEqual` and always executes `bcrypt.compare` (using a dummy bcrypt hash if username mismatches) to prevent timing-based username enumeration.
   - Returns identical generic `"Invalid credentials."` (`401`) on username or password mismatch.
3. **Session Creation & Fixation Protection (`createAdminSession`):**
   - Rotates the session identifier on every successful login by generating a fresh 256-bit `sid` (`crypto.randomBytes(32).toString('hex')`).
   - Stores `sha256(sid)` in MongoDB collection `admin_sessions` with a TTL index on `expiresAt` (`expireAfterSeconds: 0`) and unique index on `sidHash`.
   - Signs `${sid}.${expiresAtMs}` using HMAC-SHA256 with `ADMIN_SESSION_SECRET`.
   - Sets cookie `admin_session` with:
     - `HttpOnly: true`
     - `Secure: true` in production (`NODE_ENV === 'production'`)
     - `SameSite: Lax` (allows top-level same-origin navigation while blocking cross-site POST/PUT/DELETE cookie attachment; paired with strict `Origin`/`Referer` CSRF verification on all state-changing endpoints)
     - `Path: /`
     - `Max-Age: 28800` (8 hours)
4. **Server-Side Session Validation & Logout:**
   - Every protected admin API (`guardAdminApi` -> `requireAdmin`) and `ProtectedAdminLayout` (`src/app/admin/(protected)/layout.tsx`) validates:
     1. Cookie format, expiration timestamp, and HMAC-SHA256 signature via `crypto.timingSafeEqual`.
     2. Active, unrevoked session record in MongoDB `admin_sessions` (`revokedAt: null`, `expiresAt > now`).
   - `POST /api/auth/logout` revokes `sidHash` in MongoDB (`revokedAt = new Date()`) and clears the `admin_session` cookie with matching attributes (`maxAge: 0`). Any subsequent reuse of that cookie is rejected (`401` on APIs, `307` redirect to `/admin/login` on pages).

---

## 2. Persistent Brute-Force & CSRF Protections

- **MongoDB Rate Limiter (`src/lib/auth/rateLimit.ts`):**
  - Collection `auth_rate_limits` with TTL index on `expiresAt`.
  - Tracks both trusted client IP bucket (using only Vercel's platform-set `x-vercel-forwarded-for`, falling back to a single local bucket so arbitrary `X-Forwarded-For` headers cannot spoof bypasses) and username hash bucket.
  - Allows maximum **5 failed attempts within 15 minutes** before enforcing a **15-minute lockout** (`429 Too Many Requests` + `Retry-After` header).
  - Fails closed (`503`) if MongoDB is unavailable.
- **CSRF Protection (`src/lib/auth/csrf.ts`):**
  - State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) on `/api/auth/login`, `/api/auth/logout`, and all `/api/admin/*` routes reject `Sec-Fetch-Site: cross-site`, mismatched `Origin`/`Referer`, and missing `Origin`+`Referer` with HTTP `403`.
- **Anti-Caching & Search Indexing Controls:**
  - `src/middleware.ts` and `next.config.mjs` enforce `Cache-Control: no-store, no-cache, must-revalidate, private`, `Pragma: no-cache`, and `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin/:path*`, `/api/admin/:path*`, and `/api/auth/:path*`.

---

## 3. Route & API Protection Matrix

- **Edge Middleware (`src/middleware.ts`):**
  - Intercepts `/admin/:path*`, `/api/admin/:path*`, `/api/auth/:path*`.
  - Verifies `admin_session` HMAC signature & expiry via Web Crypto (`src/lib/auth/edgeSession.ts`).
  - Redirects unauthenticated `/admin` (except `/admin/login`) requests to `/admin/login` (`307`).
  - Rejects unauthenticated `/api/admin/*` requests with `401`.
- **Node.js Server Layout (`src/app/admin/(protected)/layout.tsx`):**
  - Wraps `/admin`, `/admin/homepage`, `/admin/system`, `/admin/projects/[id]/edit`, and `/admin/achievements/[id]/edit`.
  - Enforces `verifyAdminSession()` (including MongoDB revocation check) on every request and redirects unauthenticated/revoked sessions to `/admin/login`.
- **Independently Guarded Admin APIs (`guardAdminApi`):**
  - `/api/admin/profile` (`GET`, `PUT`) — reads/writes `adminRtdb` (`site/profile`).
  - `/api/admin/projects` (`GET`, `POST`, `DELETE`) & `/api/admin/projects/[id]` (`DELETE`) — reads/writes `adminRtdb` (`projects/*`).
  - `/api/admin/achievements` (`GET`, `POST`, `DELETE`) & `/api/admin/achievements/[id]` (`DELETE`) — reads/writes `adminRtdb` (`achievements/*`).
  - `/api/admin/journey` (`GET`, `POST`, `DELETE`) — reads/writes `adminRtdb` (`journey/*`).
  - `/api/admin/homepage` (`GET`, `PUT`) — reads/writes `adminRtdb` (`site/homepageSections/*`).
  - `/api/admin/media/upload` (`POST`) & `/api/admin/media/[id]` (`DELETE`) — magic-byte verified GridFS uploads & reference-checked deletions.
  - `/api/admin/database/seed` (`POST`) — idempotent/force RTDB seeding via `adminRtdb`.
  - `/api/admin/system/status` (`GET`) & `/api/admin/system/test-storage` (`POST`) — diagnostics & GridFS write/read/delete self-test.

---

## 4. Additional Hardening Fixes Applied

1. **Removed Firebase UID auth bypass** (`src/lib/firebase/authServer.ts` deleted).
2. **Fixed client-side RTDB write bypasses** in `/admin` and `/admin/homepage` and refactored `/api/admin/profile` & `/api/admin/journey` to write directly via `adminRtdb` instead of client `dataService`.
3. **Prevented public access to unpublished drafts** in `src/app/projects/[slug]/page.tsx` and `src/app/achievements/[slug]/page.tsx` (`published === false` -> `notFound()`).
4. **Fixed `urlResolver.ts`** so achievement links route to `/achievements/<slug>` instead of `/projects/<slug>`, and restricted `externalUrl` to `http:`/`https:`.
5. **Restricted `next.config.mjs` `images.remotePatterns`** (removed `hostname: '**'`) and added `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, and production `Strict-Transport-Security`.
6. **Added server-side magic-byte validation** (`src/lib/utils/fileMagicBytes.ts`) on `/api/admin/media/upload` for JPEG, PNG, WebP, AVIF, and PDF.
7. **Hardened `/api/media/[id]`** with `X-Content-Type-Options: nosniff` and strict regex/bounds validation on `Range` headers (`416` on invalid ranges).
8. **Removed hardcoded Firebase Web config fallbacks** from `src/lib/firebase/client.ts` and `src/lib/firebase/admin.ts`.
9. **Added `intellectualProperty` read-only rule** to `database.rules.json` (`".write": false` preserved across all nodes).

---

## 5. Required Environment Variables & Vercel Deployment Configuration

### Required Private Server Variables (NEVER use `NEXT_PUBLIC_`)
| Variable | Purpose | How to Generate |
| :--- | :--- | :--- |
| `ADMIN_USERNAME` | Single-owner login username | `mohanasundaram25355@gmail.com` |
| `ADMIN_PASSWORD_HASH` | Bcrypt password hash | `npm run hash-password` |
| `ADMIN_SESSION_SECRET` | HMAC-SHA256 session signing key (`>= 32` chars) | `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `FIREBASE_ADMIN_PROJECT_ID` | Firebase project ID for Admin RTDB | Firebase Console -> Service Accounts |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | Service account email | Firebase Console -> Service Accounts |
| `FIREBASE_ADMIN_PRIVATE_KEY` | Service account private key (preserve `\n`) | Firebase Console -> Service Accounts |
| `FIREBASE_DATABASE_URL` | RTDB URL | Firebase Console -> Realtime Database |
| `MONGODB_URI` | MongoDB Atlas URI (GridFS + Sessions + Rate Limits) | MongoDB Atlas -> Connect |
| `MONGODB_DB` | Database name (default: `portfolio`) | `portfolio` |

### Vercel Configuration Steps
1. Open your Vercel project (`MOHANASUNDARAM_Portfolio_2026_v3`) -> **Settings** -> **Environment Variables**.
2. Add `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, and `ADMIN_SESSION_SECRET` (select **Production** and **Preview**; mark sensitive/private, never `NEXT_PUBLIC_`).
3. Verify `FIREBASE_ADMIN_*`, `FIREBASE_DATABASE_URL`, `MONGODB_URI`, `MONGODB_DB`, `NEXT_PUBLIC_FIREBASE_*`, and `NEXT_PUBLIC_EMAILJS_*` are configured.
4. Remove the obsolete `FIREBASE_ADMIN_UID` environment variable if present.
5. Note on `ADMIN_PASSWORD_HASH` in `.env.local` vs Vercel: in Vercel UI paste the raw `$2b$12$...` string directly without extra quotes; in `.env.local` wrap in single quotes if your shell/dotenv parser expands `$`.
6. Deploy `database.rules.json` via Firebase CLI if updating RTDB rules (`firebase deploy --only database`).
