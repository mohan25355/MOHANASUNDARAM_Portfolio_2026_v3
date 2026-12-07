# Project Backend & Authentication Audit (`PROJECT_BACKEND_AUDIT.md`)

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Target Production Domain:** `https://mohanasundaram.site`  
**Current Vercel Deployment:** `https://mohanasundaram-portfolio-2026-v3.vercel.app`  
**Audit Date:** 2026-12-07

---

## 1. Current Repository State Summary

### Authentication & Sessions (Before This Migration)
- **Current Login Mechanism:** Custom username + Argon2id/bcrypt password verification (`POST /api/auth/login` -> `src/lib/auth/session.ts`).
- **Session Management:** 256-bit random `sid` stored as `sha256(sid)` in MongoDB `admin_sessions` (8h TTL), signed via HMAC-SHA256 (`ADMIN_SESSION_SECRET`) into an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie `admin_session`.
- **Route Protection:** Edge `src/middleware.ts` validates HMAC signature & expiry (`edgeSession.ts`) and enforces `no-store` / `noindex` headers; Node.js `src/app/admin/(protected)/layout.tsx` validates MongoDB session revocation (`verifyAdminSession()`); all `/api/admin/*` routes enforce `guardAdminApi()` (CSRF + session).
- **Rate Limiting & CSRF:** Persistent MongoDB `auth_rate_limits` (5 failed attempts / 15 min -> 15 min lockout) and `Origin`/`Referer`/`Sec-Fetch-Site` validation (`src/lib/auth/csrf.ts`).
- **Diagnostic Findings:** `PRODUCTION_AUTH_DIAGNOSTIC_REPORT.md` confirmed live production (`5565a89`) was failing with MongoDB `500 GRIDFS_STREAM_ERROR` on `/api/media/000000000000000000000000` and `503` on `/api/auth/login`, and `ADMIN_PASSWORD_HASH`/`argon2` must be replaced by **Firebase Authentication** (Web SDK sign-in + Admin SDK `verifyIdToken` + explicit server-side owner authorization).

### Database & Storage (Before This Migration)
- **CMS Content Store:** Currently coupled to **Firebase Realtime Database** (`adminRtdb` in `serverDataService.ts`, `deletion.service.ts`, `mediaReference.service.ts`, `seed.service.ts`, `/api/admin/*`, and client `rtdb` in `dataService.ts`).
- **MongoDB Atlas (`src/lib/mongodb/client.ts`):** Used for GridFS (`portfolioMedia.files` / `portfolioMedia.chunks`), `admin_sessions`, and `auth_rate_limits` — NOT yet used for portfolio CMS collections (`projects`, `experiences`, `skills`, `achievements`, `testimonials`, `contact_messages`, `site_settings`, `admins`).
- **GridFS (`src/lib/mongodb/gridfs.ts`, `/api/admin/media/upload`, `/api/admin/media/[id]`, `/api/media/[id]`):** Operational architecture with magic-byte validation, HTTP Range (`206`/`416`), ObjectId checks, `Content-Type` allowlisting, `nosniff`, and reference-checked deletion — however, `mediaReference.service.ts` and `media/upload` currently query Firebase RTDB instead of MongoDB.

### Admin Dashboard & API Gaps Found
1. `src/app/admin/(protected)/page.tsx` has UI buttons (`Add New Project`, `Add Achievement`, `Add Milestone`, Journey `Edit` / `Delete`) with **no wired handlers**, and lacks CMS management tabs for **Skills**, **Testimonials**, and **Contact Messages**.
2. `/contact` (`src/app/contact/page.tsx`) sends via client-side EmailJS only and does not persist inquiries to MongoDB `contact_messages`.
3. `MilestoneJourneyTimeline.tsx` ignores its `experience` prop and renders a hardcoded array; `AboutSection.tsx` hardcodes `8.7` / `Class of 2028` / `Mailam Engineering College`.
4. Domain metadata in `layout.tsx`, `robots.ts`, `JsonLd.tsx`, `llms.txt`, and `next.config.mjs` still references `mohanasundaram.dev` instead of `https://mohanasundaram.site`.

---

## 2. Target Architecture & Migration Plan

### Phase A — MongoDB Atlas Application Database (`MONGODB_DB=portfolio`)
- Harden `src/lib/mongodb/client.ts` with a clean reusable global singleton (`global._mongoClientPromise`) across both dev and production serverless invocations, connection recovery on rejection, and non-secret error handling.
- Create `src/lib/mongodb/collections.ts` & `src/lib/mongodb/init.ts` (idempotent initialization + versioned `schema_migrations`, never deleting or overwriting existing documents) for only the genuinely required collections:
  - `admins` (unique `uid`, unique `email`, `active`, `role`)
  - `admin_sessions` (unique `sidHash`, TTL `expiresAt`)
  - `auth_rate_limits` (unique `key`, TTL `expiresAt`)
  - `site_settings` (`_id: 'profile' | 'homepage_sections' | 'site_config'`)
  - `projects` (unique `id`, unique `slug`, `{ published, sortOrder }`, `{ showOnHomepage, homepageOrder }`)
  - `achievements` (unique `id`, unique `slug`, `{ published, sortOrder }`, `{ category, sortOrder }`)
  - `intellectual_property` (unique `id`, unique `slug`, `{ published, sortOrder }`)
  - `experiences` (unique `id`, `{ sortOrder }`, `{ type, sortOrder }`)
  - `skills` (unique `id`, unique `number`)
  - `testimonials` (unique `id`, `{ published }`)
  - `social_links` (unique `id`, `{ visible, sortOrder }`)
  - `contact_messages` (unique `id`, `{ createdAt: -1 }`, `{ read, createdAt: -1 }`)
  - `schema_migrations` (unique `version`)
  - `portfolioMedia` GridFS bucket (existing)
- Migrate `serverDataService.ts`, `deletion.service.ts`, `mediaReference.service.ts`, `seed.service.ts` (including optional non-destructive RTDB-to-MongoDB import), and all `/api/admin/*` routes to MongoDB Atlas, plus add `GET /api/public/profile` and `POST /api/contact`.

### Phase B — Firebase Authentication Migration (`portfolio-ms-2026`)
- Re-enable Firebase Auth cleanly:
  - Client: `src/lib/firebase/client.ts` + `src/lib/firebase/auth.ts` (`signInWithEmailAndPassword`, returning `idToken`, immediately signing out client SDK persistence so server `admin_session` HTTP-only cookie is the single session authority).
  - Server: `src/lib/firebase/admin.ts` (`getAuth(adminApp)` -> `adminAuth`) + `POST /api/auth/session` verifying `idToken` via `adminAuth.verifyIdToken(idToken, true)` and enforcing explicit server-side owner authorization (`FIREBASE_ADMIN_UID` / `ADMIN_EMAIL` / MongoDB `admins` collection / `admin: true` claim — fail-closed, never granting admin to arbitrary Firebase users).
  - Remove legacy `ADMIN_PASSWORD_HASH` / Argon2 / bcrypt password-login endpoint (`POST /api/auth/login` removed or returns `410 Gone`) after migrating `/admin/login` to Firebase Auth + `POST /api/auth/session`.
  - Preserve `admin_session` HTTP-only cookie (`8h`), MongoDB session revocation (`POST /api/auth/logout` + `adminAuth.revokeRefreshTokens`), CSRF protection, and MongoDB rate limiting.

### Phase C — Admin Dashboard, Domain & Security Verification
- Wire Create/Edit/Delete for Projects, Achievements, Experiences/Journey, Skills, Testimonials, Contact Messages, Profile, Homepage Sections, and GridFS Media.
- Update SEO/domain defaults to `https://mohanasundaram.site` and verify `tsc`, `lint`, `next build`, automated DB/GridFS/Firebase Auth/security tests, and documentation deliverables.
