# Production Authentication Fix Report

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Production URL:** `https://mohanasundaram-portfolio-2026-v3.vercel.app/admin/login`  
**Reported Symptom:** `"Authentication service is temporarily unavailable."` (HTTP `503` from `POST /api/auth/login`)

---

## 1. Exact Root Causes Identified

Inspecting the git history (`7cc5418`, currently deployed to Vercel), the Next.js build trace (`.next/server/app/api/auth/login/route.js.nft.json`), and the auth/MongoDB modules revealed **four concrete root causes**:

1. **Deployed Commit (`7cc5418`) Did Not Support `$argon2id$` Hashes:**
   - Commit `7cc5418` only accepted bcrypt hashes (`BCRYPT_HASH_REGEX`) in `src/lib/auth/session.ts` and did not include `argon2` in `package.json`. Configuring an Argon2id hash in Vercel caused `getAuthConfig()` -> `isAuthSystemConfigured()` to return `false` -> `POST /api/auth/login` returned HTTP `503` (`"Authentication service is temporarily unavailable."`).
   - Even after adding `argon2` locally, those changes were uncommitted and not yet deployed.

2. **Missing Native `argon2` Prebuilds in Vercel Serverless Trace (`@vercel/nft`):**
   - Inspecting `.next/server/app/api/auth/login/route.js.nft.json` after `next build` showed that `node-gyp-build` dynamic loading caused `@vercel/nft` to trace `argon2.cjs` without tracing `node_modules/argon2/prebuilds/**` (zero `.node` binaries traced). On Vercel's Linux x64 serverless runtime, loading `argon2` without `prebuilds/linux-x64/*.node` fails at runtime.

3. **Sticky Rejected MongoDB Connection Promise in Production Serverless (`src/lib/mongodb/client.ts`):**
   - In `NODE_ENV === 'production'`, `clientPromise = client.connect()` cached a rejected Promise permanently if a cold-start connection or DNS/TLS hiccup occurred. Every subsequent call to `checkLoginRateLimit()` in `src/lib/auth/rateLimit.ts` caught the rejected promise and returned `{ allowed: false, unavailable: true }` -> HTTP `503`.
   - `MONGODB_URI` was also read once at module load instead of inside `getMongoClient()`.

4. **Silent Failure Swallowing & Env/Form Edge Cases:**
   - `session.ts`, `rateLimit.ts`, and `api/auth/login/route.ts` caught errors without logging non-secret server diagnostic codes, making Vercel runtime logs silent.
   - Surrounding single/double quotes accidentally pasted into Vercel environment variables (`ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, `ADMIN_USERNAME`) broke validation across Node.js `session.ts` and Edge `middleware.ts`.
   - `src/app/admin/login/page.tsx` used `autoComplete="username"` and `autoComplete="current-password"`, allowing browser password managers to autofill previously saved credentials, and mapped HTTP `500` responses to `"Invalid credentials."`.

---

## 2. Files Modified

| File | Summary of Changes |
| :--- | :--- |
| `next.config.mjs` | Added `experimental.serverComponentsExternalPackages: ['argon2']` and `experimental.outputFileTracingIncludes` (`./node_modules/argon2/prebuilds/**/*` for `/api/auth/**`, `/api/admin/**`, `/admin/**`). Verified `linux-x64/argon2.glibc.node` & `musl.node` are present in `.next/server/app/api/auth/login/route.js.nft.json`. |
| `package.json` & `package-lock.json` | Moved `"argon2": "^0.45.2"` from `devDependencies` to production `dependencies`. |
| `src/lib/mongodb/client.ts` | Reset cached `clientPromise` / `global._mongoClientPromise` when `connect()` rejects so transient errors recover on the next request; read `MONGODB_URI` & `MONGODB_DB` dynamically inside functions; added `connectTimeoutMS: 5000`. |
| `src/lib/auth/session.ts` | Added `argon2.verify()` for `$argon2id$` hashes (supporting optional PHC params) alongside `bcryptjs` backward compatibility; added `stripSurroundingQuotes()`; added `diagnoseAuthConfig()`; added safe server-side error logging (never logging usernames, passwords, hashes, or secrets). |
| `src/lib/auth/edgeSession.ts` | Added `normalizeSecret()` to strip accidental surrounding quotes consistently with Node.js `session.ts`. |
| `src/lib/auth/rateLimit.ts` | Added safe server-side `console.error` logging (`err.name: err.message`) when MongoDB rate-limit checks fail. |
| `src/app/api/auth/login/route.ts` | Used `diagnoseAuthConfig()` to log specific non-secret misconfiguration reasons server-side; distinguished `400` (input), `401` (`"Invalid credentials."`), `429` (rate limit), `503` (misconfigured / rate-limit store unavailable), and `500` (unexpected server error); included non-secret `diagnosticCode` only when `NODE_ENV !== 'production'`. |
| `src/app/admin/login/page.tsx` | Changed form/input autofill attributes (`autoComplete="off"` on `<form>` and username, `autoComplete="new-password"` on password, `data-lpignore="true"`, `data-1p-ignore="true"`) to prevent unintended browser autofill; kept empty initial values and generic placeholders (`Enter username`, `Enter password`); handled `400`, `401`, `429`, `503`, and `>= 500` cleanly. |
| `.env.example` | Documented `node scripts/hash-password-argon2.mjs` for `ADMIN_PASSWORD_HASH`. |

---

## 3. Production Environment Variables Required on Vercel

Configure these in **Vercel Project Settings -> Environment Variables** (Production & Preview; **never** prefix with `NEXT_PUBLIC_`, and paste raw values without extra quotes):

- `ADMIN_USERNAME` = `mohanasundaram25355@gmail.com`
- `ADMIN_PASSWORD_HASH` = `$argon2id$v=19$m=65536,t=3,p=1$...` (generated via `node scripts/hash-password-argon2.mjs`; bcrypt `$2b$12$...` also supported)
- `ADMIN_SESSION_SECRET` = random 64-char hex secret (`>= 32` characters, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `MONGODB_URI` = MongoDB Atlas SRV connection string (ensure **MongoDB Atlas Network Access** allows Vercel serverless connections, e.g. `0.0.0.0/0` or your Vercel egress config)
- `MONGODB_DB` = `portfolio`
- `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `FIREBASE_DATABASE_URL` (for Firebase RTDB CMS persistence)

---

## 4. Local Build & Test Results (Executed After Final Edit)

| Check / Test | Result | Details |
| :--- | :--- | :--- |
| TypeScript (`npx tsc --noEmit`) | **PASS** | 0 errors |
| ESLint (`npm run lint`) | **PASS** | 0 errors (6 pre-existing `<img>` warnings) |
| Production Build (`npx next build`) | **PASS** | 27/27 static pages + dynamic `/admin/*` + Edge middleware (`25.5 kB`) |
| Vercel NFT Native Binary Check | **PASS** | `.next/server/app/api/auth/login/route.js.nft.json` includes `argon2/prebuilds/linux-x64/argon2.glibc.node` and `musl.node` |
| Argon2id Password Verification | **PASS** | Correct creds -> `200` + authenticated session; wrong password -> `401`; wrong username -> `401` |
| Bcrypt Backward Compatibility | **PASS** | Correct creds -> `200` + authenticated session; wrong password -> `401`; wrong username -> `401` |
| Invalid Hash Formats (`$argon2i$`, plaintext) | **PASS** | Failed closed with `503` |
| Missing Auth Config / Missing Secret | **PASS** | `POST /api/auth/login` -> `503`; `GET /admin` -> `307` redirect to `/admin/login` |
| Empty Fields | **PASS** | `POST /api/auth/login` -> `400` |
| Expired Session Cookie | **PASS** | Rejected (`401` on APIs, `307` on `/admin`) |
| Logout & Session Reuse | **PASS** | `POST /api/auth/logout` clears cookie + revokes MongoDB session; replay returns `401` / `307` |
| Session Fixation Rotation | **PASS** | Re-login rotates `admin_session` token |
| Rate Limiting & CSRF | **PASS** | 5 failures -> `429` lockout in MongoDB ignoring spoofed `X-Forwarded-For`; cross-site/missing `Origin` -> `403` |
| Unauthenticated `/admin/*` & `/api/admin/*` | **PASS** | All 5 admin pages -> `307` to `/admin/login`; all 21 `/api/admin/*` endpoints -> `401` |
| Public Regression & Link Crawl | **PASS** | 11 public routes + 23 internal links -> `200` with security headers; login HTML has no prefilled creds or autofill traps |

---

## 5. Production Verification Steps (After You Push & Deploy)

1. Verify all variables in Section 3 are set in Vercel (**Production** environment) and **MongoDB Atlas Network Access** permits Vercel serverless connections.
2. Push your local commits to GitHub / trigger a Vercel Production Redeploy (with **Clear Build Cache** recommended).
3. Open `https://mohanasundaram-portfolio-2026-v3.vercel.app/admin/login` in a fresh incognito window:
   - Confirm fields start empty with `Enter username` and `Enter password` placeholders.
   - Test wrong password -> confirms HTTP `401` (`"Invalid credentials."`).
   - Test valid credentials -> confirms redirect to `/admin` and persistence across refresh.
   - Test Logout -> confirms redirect to `/admin/login` and visiting `/admin` redirects back to `/admin/login`.
4. If HTTP `503` ever occurs again, check **Vercel -> Deployments -> Logs (Runtime Logs)** for the exact non-secret `[Auth Login] Service misconfigured: <REASON>` or `[Auth RateLimit] MongoDB check failed: <Error>` line.

---

## 6. Remaining Limitations

- **Live Vercel Runtime & MongoDB Atlas Connectivity:** Verified locally using `npx next start`, local `mongod` `8.3`, and `.nft.json` trace inspection; live Vercel serverless execution and MongoDB Atlas IP/TLS reachability must be confirmed after deploying to Vercel.
- **Live Firebase RTDB Saves:** Admin CMS read/auth paths were verified (`200`), while live Firebase RTDB write persistence requires `FIREBASE_ADMIN_*` credentials on Vercel.
- **Browser Autofill:** Setting `autoComplete="off"` / `autoComplete="new-password"` and `data-lpignore="true"` disables standard browser autofill, though aggressive third-party browser extensions may still offer manual fill prompts.
