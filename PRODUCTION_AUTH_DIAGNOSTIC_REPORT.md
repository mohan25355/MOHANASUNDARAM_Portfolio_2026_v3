# Production Authentication Diagnostic Report

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Production URL:** `https://mohanasundaram-portfolio-2026-v3.vercel.app`  
**Login URL:** `https://mohanasundaram-portfolio-2026-v3.vercel.app/admin/login`  
**Status:** **PENDING DEPLOYMENT & PRODUCTION VERIFICATION** (Do not consider production resolved until redeployed and live login succeeds).

---

## 1. Exact Production Root Cause & Evidence

### A. Primary Confirmed Production Blocker: MongoDB Failure on Vercel Production
Live probes against the currently deployed production build (`commit 5565a89`) established that **MongoDB is failing on Vercel production** independently of username/password/Argon2id:

1. **Git / Deployment Sync Verified (`commit 5565a89` is live):**
   - Local `HEAD`: `5565a899a620bfe80ed567f236cd3469e64bcc8b`
   - Origin `HEAD`: `5565a899a620bfe80ed567f236cd3469e64bcc8b`
   - `GET https://mohanasundaram-portfolio-2026-v3.vercel.app/admin/login` returned HTTP `200` with `new-password` autofill attributes (`hasNewPassword: true`), confirming Vercel is serving `5565a89`.
2. **Independent MongoDB Endpoint Failure (`GET /api/media/000000000000000000000000`):**
   - Observed response: **HTTP `500` `{"error":"GRIDFS_STREAM_ERROR: Failed to stream media"}`** in `945ms`.
   - `/api/media/[id]` performs **zero** auth checks (`ADMIN_*` and `argon2` are not touched); it only calls `getGridFSBucket()` -> `getMongoDb()` -> `getMongoClient()` and queries `bucket.find({ _id: new ObjectId('000000000000000000000000') })`.
   - When MongoDB is connected, a missing valid ObjectId returns **HTTP `404` `GRIDFS_FILE_NOT_FOUND`**. Returning `500 GRIDFS_STREAM_ERROR` in `945ms` (well below the 5000ms server-selection timeout) indicates **`MONGODB_URI` is missing/empty in Vercel Production Environment Variables, wrapped in quotes (`"..."`), malformed, or rejected immediately by MongoDB Atlas auth/DNS** (or Atlas Network Access reset).
3. **Impact on `POST /api/auth/login`:**
   - Observed response: **HTTP `503` `{"error":"Authentication service is temporarily unavailable."}`** in `424ms` (Vercel region `iad1`).
   - Because `diagnoseAuthConfig()` and `checkLoginRateLimit()` fail closed when `MONGODB_URI` is missing/invalid or MongoDB fails to connect, `POST /api/auth/login` returns `503` by design rather than silently bypassing distributed rate limiting or session storage.

### B. Secondary Code & Diagnostic Issues Fixed in This Update
1. **Quote-Stripping Gap on `MONGODB_URI` / `MONGODB_DB` (`src/lib/mongodb/client.ts`):**
   - `5565a89` stripped accidental quotes from `ADMIN_*` vars in `session.ts`, but NOT from `MONGODB_URI` / `MONGODB_DB` in `client.ts` or `ADMIN_SESSION_SECRET` in `edgeSession.ts`.
2. **Undifferentiated Silent Failures & Missing Diagnostic Codes:**
   - `5565a89` did not distinguish `AUTH_CONFIG_MISSING`, `AUTH_HASH_INVALID`, `ARGON2_RUNTIME_FAILURE`, `MONGODB_CONFIG_MISSING`, `MONGODB_CONNECTION_FAILURE`, `RATE_LIMIT_FAILURE`, and `SESSION_CREATION_FAILURE`, and `ARGON2_RUNTIME_FAILURE` inside `verifyAdminCredentials()` was previously caught and returned as `false` (`401 Invalid credentials`) instead of `503`.
3. **No Owner-Only Diagnostic Endpoint:**
   - Added `GET /api/admin/auth/diagnostics` (protected by `guardAdminApi` + `middleware.ts`, returning booleans and sanitized error codes only — never secrets, hashes, usernames, or connection strings).

---

## 2. Files Created & Modified

| File | Role |
| :--- | :--- |
| `src/lib/auth/diagnostics.ts` *(Created)* | Safe diagnostic checker (`runSafeAuthDiagnostics()`, `verifyArgon2Runtime()`) covering all 7 diagnostic codes without exposing secrets. |
| `src/app/api/admin/auth/diagnostics/route.ts` *(Created)* | Owner-only authenticated `GET /api/admin/auth/diagnostics` endpoint (`401` if unauthenticated). |
| `src/lib/mongodb/client.ts` *(Modified)* | Added `stripSurroundingQuotes()` for `MONGODB_URI`/`MONGODB_DB` while preserving dynamic env reads and rejected-promise recovery. |
| `src/lib/auth/session.ts` *(Modified)* | Distinguished `AUTH_CONFIG_MISSING`, `AUTH_HASH_INVALID`, `MONGODB_CONFIG_MISSING`, `ARGON2_RUNTIME_FAILURE`, and `SESSION_CREATION_FAILURE`; `verifyAdminCredentials()` now returns `{ valid, errorCode }`. |
| `src/lib/auth/rateLimit.ts` *(Modified)* | Classified `MONGODB_CONFIG_MISSING`, `MONGODB_CONNECTION_FAILURE`, and `RATE_LIMIT_FAILURE` with non-secret server logs and index-warning resilience. |
| `src/app/api/auth/login/route.ts` *(Modified)* | Logs exact `AuthDiagnosticCode` on the server (never secrets/credentials); returns generic public messages in production and `diagnosticCode` only in non-production. |
| `src/app/api/media/[id]/route.ts` *(Modified)* | Logs sanitized `err.name: err.message` on server when GridFS fails instead of failing silently. |

---

## 3. Environment Variables Required on Vercel (Production & Preview)

Set in **Vercel -> Project Settings -> Environment Variables** (mark private, **never** `NEXT_PUBLIC_`, and do **not** wrap values in quotes):

- `ADMIN_USERNAME` = `mohanasundaram25355@gmail.com`
- `ADMIN_PASSWORD_HASH` = `$argon2id$v=19$m=65536,t=3,p=1$...` (from `node scripts/hash-password-argon2.mjs`; bcrypt `$2b$12$...` also supported)
- `ADMIN_SESSION_SECRET` = random `>= 32`-char secret (e.g. 64 hex chars via `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `MONGODB_URI` = `mongodb+srv://<db_user>:<url_encoded_password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`
- `MONGODB_DB` = `portfolio`
- `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `FIREBASE_DATABASE_URL`

---

## 4. MongoDB Atlas Configuration Required

1. **Cluster State:** Confirm your MongoDB Atlas cluster is **Active** (not Paused).
2. **Network Access (IP Access List):** Because Vercel Serverless Functions run on dynamic IP addresses across regions (observed `iad1`), add `0.0.0.0/0` (or Vercel Static IPs if on Enterprise) in **MongoDB Atlas -> Security -> Network Access**.
3. **Database User & Permissions:** In **MongoDB Atlas -> Security -> Database Access**, verify the user in `MONGODB_URI` exists, the password matches (URL-encode special characters like `@`, `#`, `$`, `%`, `/`, `:`), and the user has **`readWrite` on database `portfolio`** (needed for `portfolioMedia`, `auth_rate_limits`, and `admin_sessions`).
4. **Alternative if MongoDB Atlas Cannot Be Used:** If Atlas is unavailable long-term, replace MongoDB in `rateLimit.ts` and `session.ts` with a persistent distributed store such as **Upstash Redis (`@upstash/ratelimit`)** or **Firebase Realtime Database atomic transactions via `adminRtdb`** (never an in-memory variable).

---

## 5. Local Verification Results (Executed After Final Edit)

- `npx tsc --noEmit`: **PASS** (0 errors)
- `npm run lint`: **PASS** (0 errors; 6 pre-existing `<img>` warnings)
- `npx next build`: **PASS** (28/28 static pages + dynamic `/admin/*` + Edge middleware `25.6 kB`; `.next/server/app/api/auth/login/route.js.nft.json` includes `argon2/prebuilds/linux-x64/argon2.glibc.node`)
- **Live Server Suites (`npx next start` + isolated local `mongod` `8.3`):**
  - Security & Diagnostics Suite: **22/22 PASS** (includes `GET /api/admin/auth/diagnostics` returning `401` unauthenticated and `200` `{ healthy: true, failingCode: null, checks: { argon2RuntimeAvailable: true, hashAlgorithm: 'argon2id', mongodbConnected: true } }` authenticated; Argon2id login, session rotation, multi-browser, expired token, logout + replay block, 5-attempt rate limit lockout `429`, CSRF `403`, all 5 `/admin/*` redirects `307`, all 22 `/api/admin/*` `401` checks, GridFS self-test).
  - Fail-Closed, Media Range & Link Suite: **6/6 PASS** (`503` on missing config, `/api/media/[id]` `200`/`206`/`416` + `nosniff`, 23/23 internal links `200`).
  - Algorithm Compatibility Suite: **8/8 PASS** (Argon2id valid/wrong-pass/wrong-user, Bcrypt valid/wrong-pass/wrong-user, `$argon2i$` & plaintext `503`).

---

## 6. How to Inspect Production Logs & Complete Deployment

Vercel CLI is not installed/authenticated in this local workspace, so inspect production logs directly in Vercel:

1. **Check Vercel Runtime Logs right now (before or after pushing):**
   - Go to **Vercel Dashboard -> `MOHANASUNDARAM_Portfolio_2026_v3` -> Logs (or Deployments -> Latest Deployment -> Functions -> `/api/auth/login` and `/api/media/[id]`)**.
   - Trigger one login attempt on `/admin/login` and one request to `https://mohanasundaram-portfolio-2026-v3.vercel.app/api/media/000000000000000000000000`, then filter logs by that timestamp.
   - Look for `[Auth Login] <DIAGNOSTIC_CODE>` or `[Auth RateLimit] <CODE>` and `[Public Media Stream Error]` (once this update is deployed).
2. **Verify Environment Variables & MongoDB Atlas** per Sections 3 & 4 above.
3. **Commit & Push (Pending Your Approval — Not Deployed Automatically):**
   - Commit the updated files to GitHub and redeploy on Vercel with **Clear Build Cache** checked.
4. **Verify Live Production After Redeploy:**
   - Open `https://mohanasundaram-portfolio-2026-v3.vercel.app/api/media/000000000000000000000000` -> must return **`404 GRIDFS_FILE_NOT_FOUND`** (proves MongoDB Atlas is connected on Vercel!).
   - Sign in on `https://mohanasundaram-portfolio-2026-v3.vercel.app/admin/login` -> verify redirect to `/admin`.
   - Visit `/api/admin/auth/diagnostics` while signed in -> verify `{ "healthy": true, "failingCode": null }`.
   - Test wrong password (`401`), logout, and unauthenticated `/admin` redirect.
