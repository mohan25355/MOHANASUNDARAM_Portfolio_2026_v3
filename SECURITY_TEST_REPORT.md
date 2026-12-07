# Security & Regression Test Report

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Date:** 2026-12-07  
**Test Environment:** Local production Next.js server (`npx next start`) backed by an isolated local MongoDB `8.3` instance (`mongod` on ephemeral local ports) and ephemeral test `ADMIN_*` credentials. Firebase Admin RTDB credentials were not present in this local workspace.

---

## 1. Build, TypeScript & Lint Checks

| Check | Command | Result | Notes |
| :--- | :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | **PASS** | 0 errors |
| ESLint | `npm run lint` | **PASS** | 0 errors (6 pre-existing `@next/next/no-img-element` warnings) |
| Production Build | `npx next build` | **PASS** | 27/27 static pages + dynamic admin routes + Edge middleware (`25.5 kB`) compiled cleanly |

---

## 2. Live Execution Test Results (28/28 Passed)

### Password Utility & Fail-Closed Configuration
| Test | Result | Observed Output / Status |
| :--- | :--- | :--- |
| Password hash generator (`scripts/hash-password.mjs`) | **PASS** | Outputs `$2b$12$...` hash only; plaintext password not echoed |
| Missing `ADMIN_*` configuration (`POST /api/auth/login`) | **PASS** | Fails closed with HTTP `503` |
| Missing `ADMIN_SESSION_SECRET` (`GET /admin`) | **PASS** | Redirects (`307`) to `/admin/login` |

### Authentication & Session Security
| Test | Result | Observed Output / Status |
| :--- | :--- | :--- |
| Empty credentials (`""`, `""`) | **PASS** | HTTP `400` |
| Incorrect username | **PASS** | HTTP `401` (`"Invalid credentials."`) |
| Incorrect password | **PASS** | HTTP `401` (`"Invalid credentials."` — identical message) |
| Correct username & password | **PASS** | HTTP `200`, sets `admin_session` with `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=28800` (8h), `Cache-Control: no-store` |
| Session fixation protection (re-login rotates SID) | **PASS** | New login issues a distinct rotated session token |
| Independent second browser login | **PASS** | Second session validates via `GET /api/auth/session` and accesses `/admin` (`200`) |
| Expired signed session cookie | **PASS** | Rejected with `401` on `/api/admin/*` and `307` redirect on `/admin` |
| Missing session cookie | **PASS** | Rejected with `401` on `GET /api/auth/session` and `307` redirect on `/admin` |
| Logout (`POST /api/auth/logout`) & reuse of invalidated session | **PASS** | Cookie cleared; replaying invalidated cookie returns `401` on `/api/auth/session` & `/api/admin/system/status` and `307` on `/admin` |
| Persistent MongoDB rate limiting (5 failures -> 15m lockout) | **PASS** | 5th failed attempt returns `429` + `Retry-After` even with spoofed `X-Forwarded-For` headers; subsequent attempt with valid password also returns `429` |

### Admin Route, API & CSRF Protection
| Test | Result | Observed Output / Status |
| :--- | :--- | :--- |
| Unauthenticated `GET /admin`, `/admin/homepage`, `/admin/system`, `/admin/projects/proj-1/edit`, `/admin/achievements/ach-1/edit` | **PASS** | All 5 routes return `307` -> `/admin/login` with `Cache-Control: no-store` and `X-Robots-Tag: noindex` |
| Unauthenticated calls to all `/api/admin/*` endpoints (21 method+route checks) | **PASS** | All 21 return HTTP `401` |
| CSRF cross-site `Origin` (`https://evil.attacker.example`) & missing `Origin`/`Referer` | **PASS** | Rejected with HTTP `403` |
| Authenticated `GET` on all 5 protected admin pages | **PASS** | All 5 return HTTP `200` |
| Authenticated `GET` on `/api/admin/profile`, `/projects`, `/achievements`, `/journey`, `/homepage` | **PASS** | All 5 return HTTP `200` |

### Media Security, Hardening & Public Regression
| Test | Result | Observed Output / Status |
| :--- | :--- | :--- |
| MongoDB GridFS Write/Read/Delete (`POST /api/admin/system/test-storage`) & `GET /api/admin/system/status` | **PASS** | HTTP `200`, `gridFsWrite`, `gridFsRead`, `gridFsDelete` all `true` |
| Spoofed MIME magic bytes (`<html>` uploaded as `image/png`) | **PASS** | Rejected with HTTP `400` (`INVALID_FILE_SIGNATURE`) |
| `/api/media/[id]` full stream & valid `Range: bytes=0-3` | **PASS** | `200` and `206` with `X-Content-Type-Options: nosniff` |
| `/api/media/[id]` malformed/out-of-bounds `Range` headers | **PASS** | Returned `416` with `X-Content-Type-Options: nosniff` |
| Public routes (`/`, `/projects`, `/projects/ecovision-ai`, `/achievements`, `/achievements/codefest-26`, `/about`, `/contact`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`, `/admin/login`) | **PASS** | All 11 return `200` with `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `CSP` |
| `/admin/login` secret/placeholder hygiene | **PASS** | No prefilled credentials, no owner email in HTML, no Firebase Auth strings |
| Internal link integrity crawl across public pages & login | **PASS** | All 23 discovered internal links returned `200` (fixed pre-existing `urlResolver.ts` bug where achievements linked to `/projects/<slug>`) |

---

## 3. Not Executed / Remaining Limitations

1. **Firebase RTDB Live Write Persistence (`PUT /api/admin/profile`, `POST /api/admin/projects`, `POST /api/admin/achievements`, `POST /api/admin/journey`, `PUT /api/admin/homepage`, `POST /api/admin/media/upload`, `DELETE /api/admin/media/[id]`):**
   - **Status:** **Not executed against live Firebase RTDB** because `FIREBASE_ADMIN_*` service account credentials are not stored in this workspace. All endpoints passed `tsc`, `next build`, auth/CSRF enforcement (`401`/`403`), and authenticated read fallback checks (`200`), and are coded to persist via `adminRtdb` and return `503` when unconfigured. Run live save/upload/delete verification once Vercel or `.env.local` has `FIREBASE_ADMIN_*` and `MONGODB_URI` configured.
2. **Interactive Browser Visual / Console Check:**
   - **Status:** HTTP HTML, headers, placeholders, and link checks ran via Node `fetch`, but a full headless browser DOM/viewport session (e.g., testing interactive show/hide password toggle click & CSS layout in Chromium at mobile/tablet/desktop viewports) was not executed.
3. **Production Deployment Checks:**
   - `Secure` cookie flag (`NODE_ENV === 'production'` over HTTPS) and `x-vercel-forwarded-for` per-IP rate limiting require verification on the HTTPS Vercel deployment after environment variables are set.
4. **Contact Form (`/contact`):**
   - Uses browser-side EmailJS (`NEXT_PUBLIC_EMAILJS_*`); configure allowed domains and CAPTCHA/reCAPTCHA in the EmailJS dashboard to prevent direct external abuse of the public key.
5. **Pre-existing Missing Static Assets & Unwired CMS Sub-features:**
   - Documented in `data.md` (missing `/images/projects/*.webp` & `/images/achievements/*.webp` files in `public/`, and unimplemented admin buttons for adding new projects/achievements/journey items).
