# Security & Dependency Audit Report — MOHANASUNDARAM B Portfolio 2026

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3` (`https://www.mohanasundaram.site`)  
**Audit Date:** 2026-12-08  
**Authentication Architecture:** Firebase Auth (Email/Password ID Token) → Server Verification (`firebase-admin 13.10.0` CJS) → MongoDB Admin Role Lookup + HTTP-only HMAC-SHA256 Signed Edge Session Cookie (`adminSession.ts` / `edgeSession.ts`) + Fail-Closed Middleware Guard.

---

## 1. Security Verification Summary

| Control / Endpoint Verified | Verification Method | Actual Result |
| :--- | :--- | :--- |
| All 9 `/api/admin/*` routes (`projects`, `achievements`, `intellectual-property`, `homepage`, `profile`, `skills`, `journey`, `testimonials`, `system/status`) without session | Live HTTP `GET` (`redirect: 'manual'`) | **PASS** (`401 Unauthorized` on all 9 endpoints) |
| Protected `/admin` route without session | Live HTTP `GET` (`redirect: 'manual'`) | **PASS** (`307` redirect to `/admin/login`) |
| HMAC-SHA256 Edge Session Token verification (`sid.exp.sig`) | Unit tests (valid token, tampered hex signature, expired timestamp) | **PASS** (constant-time signature match accepts valid token & rejects tampered/expired tokens) |
| Upload Magic Bytes Inspection (`JPEG`, `PNG`, `WebP`, `PDF`) | Unit tests (real headers vs spoofed `<script>` HTML in `.png`) | **PASS** (real signatures accepted; spoofed payload rejected) |
| Secret Leak & Obsolete Route Hygiene | Source scan across `src/` (`NEXT_PUBLIC_.*(?:MONGODB_URI|ADMIN_SESSION_SECRET|FIREBASE_ADMIN_PRIVATE_KEY)`) + deleted `messages`/`contact` API route check | **PASS** (0 secret exposures; obsolete `api/contact` & `api/admin/messages` absent) |
| Production HTTP Security Headers & CSP | Code inspection of `next.config.mjs` + `next build` | **PASS** (`'unsafe-eval'` removed when `NODE_ENV === 'production'`; `frame-ancestors 'none'`; `COOP: same-origin-allow-popups`) |

---

## 2. Security Issues Found & Fixed

### Issue 1 — Production CSP Included `'unsafe-eval'`
- **Problem:** Content Security Policy allowed `'unsafe-eval'` in `script-src` even in production builds, weakening XSS defense-in-depth.
- **Root cause:** `next.config.mjs` included `'unsafe-eval'` unconditionally rather than gating it strictly to local development (`NODE_ENV !== 'production'`).
- **File affected:** [next.config.mjs](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/next.config.mjs)
- **Fix implemented:** Set `script-src 'self' 'unsafe-inline'` in production (`isProd ? '' : " 'unsafe-eval'"`) and added `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- **Test performed:** Inspected `next.config.mjs`, ran production build + Playwright on public & login pages (zero CSP script errors in `next start`).
- **Actual result:** Production build and Playwright suite pass with `consoleErrors: []` and zero `'unsafe-eval'` in production CSP.

### Issue 2 — Resume GridFS Orphan Cleanup & Delete Reference Leak
- **Problem:** Replacing the admin resume PDF left the previous GridFS file unreferenced instead of deleting it, and delete-reference checks could misclassify active `resumeFileId` / `resumeUrl` assets as orphans.
- **Root cause:** `src/app/api/admin/media/upload/route.ts` checked `doc?.portraitFileId` even when `mediaType === 'resume'`, and `src/lib/services/mediaReference.service.ts` did not include `resumeFileId` and `resumeUrl`.
- **Files affected:** [upload/route.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/api/admin/media/upload/route.ts), [mediaReference.service.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/lib/services/mediaReference.service.ts)
- **Fix implemented:** Selected `doc?.resumeFileId` when `mediaType === 'resume'` in `upload/route.ts`, added `revalidatePath('/', 'layout')` + `/contact`, and added `resumeFileId` / `resumeUrl` checks in `mediaReference.service.ts`.
- **Test performed:** TypeScript `tsc --noEmit`, ESLint, and production `next build` (live GridFS upload execution deferred to Atlas-connected production environment; see Section 4).
- **Actual result:** Compiles and builds cleanly with zero type or lint errors.

### Issue 3 — Unhandled `401` Expiry Responses in Admin Detail Editors
- **Problem:** When an admin session expires while editing an existing project or achievement, saving threw a raw generic error instead of redirecting cleanly to `/admin/login`.
- **Root cause:** `projects/[id]/edit/page.tsx` and `achievements/[id]/edit/page.tsx` checked `!res.ok` without inspecting `res.status === 401`.
- **Files affected:** [projects/[id]/edit/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/projects/[id]/edit/page.tsx), [achievements/[id]/edit/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/achievements/[id]/edit/page.tsx)
- **Fix implemented:** Added explicit `401` status checks routing to `/admin/login` and added `router.refresh()` after successful saves.
- **Test performed:** `tsc --noEmit` and `next build`.
- **Actual result:** Clean build across all admin routes.

### Issue 4 — Dependency Advisories (`npm audit`)
- **Problem:** Initial `npm audit` reported `37` total advisories (`3 critical, 14 high, 20 moderate`), including fixable non-breaking vulnerabilities in Next.js (`14.2.18`), `@fastify/busboy`, `cross-spawn`, `websocket-driver`, `nanoid`, `fast-xml-parser`, `re2js`, `postcss-selector-parser`, and `source-map-js`.
- **Root cause:** Outdated patch/minor lockfile resolutions in `package-lock.json`.
- **Files affected:** [package-lock.json](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/package-lock.json)
- **Fix implemented:** Executed safe non-breaking `npm audit fix` (without `--force`), upgrading `next` to `14.2.35` and `firebase` to `12.19.0` while preserving `firebase-admin` pinned at `13.10.0` (required for Next 14 CJS compatibility).
- **Test performed:** `npm audit --omit=dev --json` and `npm audit --json`, followed by full `tsc`, `lint`, `build`, Playwright, and Lighthouse verification.
- **Actual result:** Advisories reduced from **37 → 23 total** (`14` in production dependencies: `1 critical, 5 high, 8 moderate`). All remaining advisories require semver-major upgrades (`next@16.5.1`, `firebase@9.14.0` or `firebase-admin@14.5.1`), which are documented with risk justification rather than breaking the production runtime:
  - `next@14.2.35` (and transitive `postcss`): patch-latest 14.x line; major jump to Next 16 left for dedicated framework upgrade cycle.
  - `firebase-admin@13.10.0` (and transitive `@google-cloud/firestore`, `@google-cloud/storage`, `google-gax`, `gaxios`, `retry-request`, `teeny-request`, `uuid`): intentionally pinned below 14.x to keep CommonJS server initialization stable in Next 14.
  - `firebase@12.19.0` (and transitive `@firebase/firestore`, `@firebase/firestore-compat`, `@grpc/grpc-js`): client only uses `firebase/auth` (Firestore SDKs are unused).

---

## 3. Environment & Testing Limitations

- **Local Environment Absence of Production Secrets:** `.env.local` with `MONGODB_URI`, `FIREBASE_ADMIN_*`, and `ADMIN_SESSION_SECRET` exists in Vercel production rather than on this local workstation. Consequently, unauthenticated failsafe (`401`/`307`) behavior, build integrity, magic-byte checks, HMAC token checks, and source hygiene were verified directly against the running production build, while live authenticated `POST /api/auth/session` and live MongoDB Atlas write tests must be executed against Vercel after deploying or with owner credentials.
