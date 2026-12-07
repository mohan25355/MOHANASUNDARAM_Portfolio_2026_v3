# Production Verification & Repair Report

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Production Domain:** `https://mohanasundaram.site` (`308` -> `https://www.mohanasundaram.site`)  
**Verification Date:** 2026-12-07  

---

## 1. Root Cause of `"Unable to complete sign in right now. Please try again."`

Live HTTP probing of the deployed Vercel production site (`907a457`) isolated the exact crash:

| Live Endpoint Tested | Live Status | Content-Type | Server Execution Result |
|---|---|---|---|
| `GET https://www.mohanasundaram.site/api/public/profile` | `200` | `application/json` | Succeeded (MongoDB + SSR) |
| `POST https://www.mohanasundaram.site/api/contact` (no CSRF) | `403` | `application/json` | Succeeded (CSRF ran normally) |
| `GET https://www.mohanasundaram.site/api/media/invalid` | `400` | `application/json` | Succeeded (GridFS route handler ran) |
| `GET https://www.mohanasundaram.site/api/auth/session` | **`500`** | `text/html` (`X-Matched-Path: /500`) | **Crashed before route handler** |
| `POST https://www.mohanasundaram.site/api/auth/session` | **`500`** | `text/html` (`X-Matched-Path: /500`) | **Crashed before route handler** |
| `POST https://www.mohanasundaram.site/api/auth/logout` | **`500`** | `text/html` (`X-Matched-Path: /500`) | **Crashed before route handler** |

### Why It Crashed Only on Vercel Auth Routes
1. `src/app/admin/login/page.tsx` completes Stage 1 (Firebase Web SDK `signInWithEmailAndPassword`), obtains a valid Firebase `idToken`, and sends `POST /api/auth/session`. When `/api/auth/session` responds with `>= 500`, `login/page.tsx` renders `"Unable to complete sign in right now. Please try again."`.
2. Inspection of `node_modules/firebase-admin/package.json` and compiled `.next/server/app/api/auth/session/route.js` revealed two module-loading incompatibilities on Vercel Node.js serverless:
   - `firebase-admin@14.2.0` declared `"engines": { "node": ">=22" }` and depended on `jwks-rsa@4.1.0` (`"node": "^20.19.0 || ^22.12.0 || >= 23.0.0"`), which executes synchronous `require('jose')` against ESM-only `jose@6.2.6` at module import time — throwing `ERR_REQUIRE_ESM` on Node runtimes without unflagged `require(esm)`.
   - Next.js 14 Webpack compiled ESM subpath imports (`import ... from 'firebase-admin/app'`, `'firebase-admin/auth'`, `'firebase-admin/database'`) into `e.exports = import("firebase-admin/...")` + top-level-await async module wrappers (`r.a(...)`) across all 18 auth/admin routes, exporting a `Promise` instead of a synchronous CommonJS `AppRouteRouteModule`.

### Permanent Fix Implemented
- Installed `firebase-admin@^13.6.0` (`13.10.0` installed, `"engines": { "node": ">=18" }`, `jwks-rsa@3.2.2` CommonJS without ESM `jose@6` crash).
- Updated [next.config.mjs](./next.config.mjs) with `experimental: { serverComponentsExternalPackages: ['firebase-admin', 'mongodb'] }`.
- Rewrote [src/lib/firebase/admin.ts](./src/lib/firebase/admin.ts) to use synchronous CommonJS `require('firebase-admin/app' | 'auth' | 'database')` inside `initFirebaseAdmin()` wrapped in `try/catch` plus lazy `getAdminAuth()` / `getAdminRtdb()` getters (`import type` only at TS level).
- Wrapped `GET /api/auth/session` and `POST /api/auth/logout` in explicit `try/catch` blocks returning `noStoreJson(...)`.
- Verified compiled output in `.next/server/app/**`: **`ASYNC_IMPORT_MATCHES=0`** (zero `e.exports=import(...)` modules remain) and **30** `firebase-admin` files cleanly traced in `.next/server/app/api/auth/session/route.js.nft.json`.

---

## 2. Firebase Connection & Auth Status

| Check | Status | Details |
|---|---|---|
| Firebase Web SDK (`firebase` v12.17.0) initialization & `inMemoryPersistence` | **PASS (Build / Code)** | CSP permits `identitytoolkit.googleapis.com` and `securetoken.googleapis.com`. |
| Firebase Admin SDK (`firebase-admin` v13.10.0) synchronous CJS initialization | **PASS (Local `next start`)** | Initialized cleanly in `src/lib/firebase/admin.ts` with PKCS#8 service key; `ASYNC_IMPORT_MATCHES=0`. |
| Live `firebase` CLI (`firebase projects:list`) | **BLOCKED** | Local CLI OAuth refresh token expired (`400`/`401` on `oauth2/v3/token`; requires `firebase login --reauth`). |
| Live owner sign-in (`signInWithEmailAndPassword` -> `POST /api/auth/session`) | **BLOCKED (Pending Redeploy)** | Fix is ready locally and built; Vercel still hosts pre-fix commit `907a457`. |

---

## 3. MongoDB Atlas & Schema Design Status

| Collection | Portfolio Mapping & Purpose | Indexes Verified | CRUD & Pagination |
|---|---|---|---|
| `admins` | RBAC authorized users (`uid`, `email`, `role`: `'Super Admin' \| 'Admin' \| 'Editor'`, `active`, timestamps) | `uid` (unique, sparse), `email` (unique), `active + role` | Tested |
| `admin_sessions` | Revocable server-side sessions (`sidHash`, `uid`, `email`, `role`, `expiresAt`, `revokedAt`) | `sidHash` (unique), `expiresAt` (TTL `0`), `uid + revokedAt` | Tested |
| `auth_rate_limits` | Scoped persistent rate limiter (`auth` vs `public-contact`) | `key` (unique), `expiresAt` (TTL `0`) | Tested |
| `site_settings` | `_id: 'profile'`, `_id: 'homepage_sections'`, `_id: 'site_config'` | Primary `_id` | Tested |
| `projects` | Case studies, architecture details, GridFS media IDs | `id` (unique), `slug` (unique), `published + sortOrder`, `showOnHomepage + homepageOrder` | Tested + paginated (`?page=&limit=`) |
| `achievements` | Hackathons, Awards, **Certificates** (`category`), Patents, Participation | `id` (unique), `slug` (unique), `published + sortOrder`, `category + sortOrder` | Tested + paginated + `?category=` |
| `experiences` | **Journey**, Work, Internship, **Education** (`type`) milestones | `id` (unique), `sortOrder`, `type + sortOrder` | Tested + paginated + `?type=` |
| `intellectual_property` | Patent applications & registered designs | `id` (unique), `slug` (unique), `published + sortOrder` | Schema + SSR |
| `skills` | Technical competency categories | `id` (unique), `number` | Tested |
| `testimonials` | Client/mentor quotes & publication flags | `id` (unique), `published` | Tested |
| `social_links` | Ordered social links | `id` (unique), `visible + sortOrder` | Schema + SSR |
| `contact_messages` | Public `/contact` inquiries (`read`, `createdAt`) | `id` (unique), `createdAt: -1`, `read + createdAt: -1` | Tested + paginated (`?unreadOnly=`) |
| `schema_migrations` | Idempotent v1 schema state (`v1_initial_portfolio_schema`) | `version` (unique) | Tested |
| `portfolioMedia` (GridFS) | Uploaded media binaries & metadata | Built-in GridFS indexes | Tested (`upload`, `Range`, `400 MEDIA_IN_USE`, cascade delete) |

*Architecture Note:* Existing `achievements` (`category: 'Certificates'`), `experiences` (`type: 'Education'`), and `contact_messages` already serve certifications, education, and messages; duplicate `blog_posts` / `analytics_events` collections were intentionally not added because no blog/analytics modules exist in the portfolio codebase.

---

## 4. Vercel Environment Variable Audit (Names & Presence Only)

`vercel` CLI and `.vercel/` are unavailable in this local workspace, so Vercel dashboard values are **BLOCKED** from direct CLI inspection. Variables required across `src/`:

- **Private Server-Only (NEVER prefix with `NEXT_PUBLIC_`):** `MONGODB_URI`, `MONGODB_DB`, `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `FIREBASE_ADMIN_UID`, `ADMIN_EMAIL`, `ADMIN_SESSION_SECRET` (>= 32 chars).
- **Optional Legacy Import / Fallback:** `ADMIN_USERNAME`, `FIREBASE_DATABASE_URL`, `NEXT_PUBLIC_FIREBASE_DATABASE_URL`.
- **Public Runtime:** `NEXT_PUBLIC_SITE_URL` (`https://mohanasundaram.site` or `https://www.mohanasundaram.site` matching Vercel primary domain), `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`.

*Important:* Modifying Vercel environment variables does **not** retroactively rebuild an existing deployment; trigger a **Redeploy** after any environment variable change.

---

## 5. Authentication & RBAC Test Results

| Test Case | Local (`next start` + `mongod`) | Live (`www.mohanasundaram.site`) |
|---|---|---|
| Unconfigured server fail-closed `503` on `POST /api/auth/session` | **PASS** | **NOT TESTED** |
| Invalid Firebase ID token -> `401` (attempts 1–4) & `429` lockout (attempt 5) | **PASS** | **BLOCKED (Pre-fix `907a457` deployed)** |
| CSRF cross-site `POST` blocked with `403` | **PASS** | **PASS** (`/api/contact`) / **BLOCKED** (`/api/auth/session` pre-fix) |
| RBAC backend enforcement (`Super Admin` >= `Admin` >= `Editor`) | **PASS** (`Editor` gets `403` on `DELETE` and `/api/admin/database/seed`) | **BLOCKED (Pending deploy)** |
| Admin deactivation (`admins.active=false`) immediate rejection (`401`) | **PASS** | **BLOCKED (Pending deploy)** |
| Logout revocation (`POST /api/auth/logout`) + cookie replay rejected (`401`) | **PASS** | **BLOCKED (Pre-fix `907a457` deployed)** |
| Sliding session refresh (`GET /api/auth/session`) & role reporting | **PASS** | **BLOCKED (Pre-fix `907a457` deployed)** |

---

## 6. Build, Static Checks & Automated Suite (`14/14 PASS`)

Executed after final edits (`src/lib/firebase/admin.ts`, `next.config.mjs`, `src/lib/auth/roles.ts`, `src/lib/auth/session.ts`, `src/lib/auth/adminApiHelper.ts`, `src/lib/utils/pagination.ts`, and API routes):

- `npx tsc --noEmit`: **PASS** (`exit 0`)
- `npm run lint`: **PASS** (`exit 0`, warnings only for pre-existing `<img>` elements)
- `npm run build`: **PASS** (`exit 0`, 30 routes compiled, `ASYNC_IMPORT_MATCHES=0`, 30 `firebase-admin` NFT files traced)
- Isolated production server suite (`verify-migration.mjs` via `exec-migration-tests.ps1`): **`14/14` PASS**

---

## 7. Files Created / Modified in This Repair Pass

- **Created:** `src/lib/auth/roles.ts`, `src/lib/utils/pagination.ts`, `PRODUCTION_VERIFICATION_REPORT.md`
- **Modified:** `package.json`, `package-lock.json`, `next.config.mjs`, `src/lib/firebase/admin.ts`, `src/lib/auth/session.ts`, `src/lib/auth/adminApiHelper.ts`, `src/lib/auth/diagnostics.ts`, `src/lib/services/seed.service.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/auth/logout/route.ts`, `src/app/api/admin/projects/route.ts`, `src/app/api/admin/projects/[id]/route.ts`, `src/app/api/admin/achievements/route.ts`, `src/app/api/admin/achievements/[id]/route.ts`, `src/app/api/admin/journey/route.ts`, `src/app/api/admin/skills/route.ts`, `src/app/api/admin/testimonials/route.ts`, `src/app/api/admin/messages/route.ts`, `src/app/api/admin/profile/route.ts`, `src/app/api/admin/homepage/route.ts`, `src/app/api/admin/media/[id]/route.ts`, `src/app/api/admin/database/seed/route.ts`, `src/app/api/admin/system/status/route.ts`, `src/app/api/admin/system/test-storage/route.ts`, `src/app/api/admin/auth/diagnostics/route.ts`

---

## 8. Exact Deployment Instructions to Complete Live Cutover

1. **Commit and push** the updated repository to `origin/main` so Vercel builds the `firebase-admin@13.10.0` + CommonJS `admin.ts` fix:
   ```bash
   git add -A
   git commit -m "fix: resolve Vercel firebase-admin runtime crash, add RBAC roles & API pagination"
   git push origin main
   ```
2. **Verify Vercel Domains & Env Vars:**
   - Ensure `mohanasundaram.site` and `www.mohanasundaram.site` are both added to **Firebase Console (`portfolio-ms-2026`) -> Authentication -> Settings -> Authorized domains**.
   - Ensure the account `mohanasundaram25355@gmail.com` exists and is enabled in Firebase Authentication -> Users, and its exact UID matches `FIREBASE_ADMIN_UID` (if set) with `ADMIN_EMAIL=mohanasundaram25355@gmail.com`.
   - Confirm `MONGODB_URI` (`portfolio_backend` user with `readWrite` on `portfolio`), `MONGODB_DB=portfolio`, `ADMIN_SESSION_SECRET`, `FIREBASE_ADMIN_*`, and `NEXT_PUBLIC_FIREBASE_*` are set in Vercel Production, then **Redeploy** if you changed any env var.
3. **Verify Live Endpoints After Deploy:**
   - `GET https://www.mohanasundaram.site/api/auth/session` should return **`401` JSON `{"authenticated":false}`** (instead of `500` HTML!).
   - `POST https://www.mohanasundaram.site/api/auth/logout` without Origin/cookie should return **`403` JSON** (instead of `500` HTML!).
   - Sign in at `https://www.mohanasundaram.site/admin/login` with your Firebase Email/Password credentials, open `/admin/system`, confirm all 5 checks show **CONNECTED / ACTIVE**, and run one create/edit/delete test cycle across Projects, Skills, and Contact Messages.
