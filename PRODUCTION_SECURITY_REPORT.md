# Production Security Report

**Project:** MOHANASUNDARAM_Portfolio_2026_v3  
**Canonical Domain:** `https://mohanasundaram.site`

---

## 1. Security Controls Implemented & Verified

### A. Credential & Secret Isolation
- All sensitive secrets (`MONGODB_URI`, `MONGODB_DB`, `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `FIREBASE_ADMIN_UID`, `ADMIN_EMAIL`, `ADMIN_SESSION_SECRET`) are strictly server-only (`import 'server-only'`) without `NEXT_PUBLIC_` prefixes.
- Public SSR routes, API responses, diagnostics endpoints, and client bundles expose zero private keys, connection strings, hashes, or session secrets.
- Legacy custom-password hashing packages (`argon2`, `bcryptjs`) and scripts were removed cleanly.

### B. Authentication, Session & Access Control
- **Fail-Closed Auth Exchange (`POST /api/auth/session`)**: Refuses authentication (`503`) if Firebase Admin SDK, owner allowlist (`FIREBASE_ADMIN_UID` or `ADMIN_EMAIL`), `ADMIN_SESSION_SECRET` (>= 32 chars), or MongoDB rate limiting/session persistence is unconfigured or unavailable.
- **Revocation & DB-Backed Sessions**: `verifyAdminSession()` validates both the HMAC-SHA256 signature and active non-revoked session state in MongoDB `admin_sessions`, plus active owner status (`admins.active !== false`).
- **Route Protection**:
  - Edge middleware (`src/middleware.ts`) guards `/admin/:path*`, `/api/admin/:path*`, and `/api/auth/:path*`.
  - Protected Admin layout (`src/app/admin/(protected)/layout.tsx`) performs server-side `verifyAdminSession()` verification before rendering any admin UI.
  - Every `/api/admin/*` route calls `guardAdminApi(request)` (`verifyCsrfOrigin` + `verifyAdminSession`).

### C. CSRF Protection (`src/lib/auth/csrf.ts`)
- All state-changing API requests (`POST`, `PUT`, `PATCH`, `DELETE`) on auth, admin CMS, and public contact endpoints validate `Sec-Fetch-Site` (`cross-site` blocked), `Origin`, and `Referer` headers against trusted hostnames (`Host`, `X-Forwarded-Host`, `NEXT_PUBLIC_SITE_URL`, `VERCEL_URL`).

### D. Scoped Persistent Rate Limiting (`src/lib/auth/rateLimit.ts`)
- Persistent MongoDB `auth_rate_limits` collection with automatic TTL expiration (`expireAfterSeconds: 0`).
- Uses trusted `x-vercel-forwarded-for` (ignoring spoofable client `x-forwarded-for` headers).
- **Important Bug Fix Applied During Testing**: Rate-limit buckets were scoped by endpoint (`scope = 'auth'` vs `scope = 'public-contact'` with IP-only key for contact submissions) so failed admin login attempts cannot block the public contact form and public contact submissions from one visitor cannot share a global username bucket.

### E. File Upload & Media Streaming Hardening
- `POST /api/admin/media/upload` enforces MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/avif`, `application/pdf`), max size limits (8 MB images, 15 MB PDFs), `sanitizeString` alt text, valid `entityId` regex checks, and binary magic-byte inspection (`verifyFileMagicBytes`) rejecting spoofed MIME uploads (`400`).
- `GET /api/media/[id]` validates `ObjectId.isValid`, serves with `X-Content-Type-Options: nosniff` and safe MIME enforcement, and safely slices HTTP `Range` (`206`/`416`).

### F. Public Contact Form Anti-Abuse (`src/app/contact/page.tsx`, `src/app/api/contact/route.ts`)
- Includes hidden honeypot (`website`), length/format validation, string sanitization, scoped IP rate limiting, and CSRF origin checks.

### G. HTTP Security Headers (`next.config.mjs`)
- Applies `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security` (production), and strict `Content-Security-Policy` on all routes.
- Applies `Cache-Control: no-store, no-cache, must-revalidate, private` and `X-Robots-Tag: noindex, nofollow, noarchive` to `/admin/:path*` and `/api/admin/:path*`.

---

## 2. Automated Verification Matrix

All checks below ran against live `npx next build` + `npx next start` + isolated `mongod` 8.3 after the final code edit:

| Security Check | Outcome |
|---|---|
| Unconfigured server fail-closed `503` on `/api/auth/session` (no secret/diagnostic leak) | PASS |
| Unauthenticated `/admin` redirect (`307` -> `/admin/login`) & `/api/admin/*` (`401`) | PASS |
| Tampered HMAC `admin_session` cookie rejected (`401`) | PASS |
| Cross-site CSRF `Origin` rejected (`403`) on auth & public contact | PASS |
| Invalid Firebase ID tokens rejected (`401`) + MongoDB lockout (`429` + `Retry-After`) on 5th failure | PASS |
| Security headers (`X-Frame-Options`, `nosniff`, CSP for Firebase Auth, `no-store` on admin) | PASS |
| No secret patterns (`BEGIN PRIVATE KEY`, `MONGODB_URI`, `ADMIN_SESSION_SECRET`) in public pages/SEO/diagnostics | PASS |
| Deactivated `admins.active=false` rejected (`401`) & logout revokes session cookie replay (`401`) | PASS |
| Spoofed PNG upload blocked (`400`); valid PNG GridFS upload/Range stream/delete works | PASS |
