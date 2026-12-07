# CMS Functionality & Persistence Audit Report — MOHANASUNDARAM B Portfolio 2026

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3` (`https://www.mohanasundaram.site`)  
**Audit Date:** 2026-12-08

---

## 1. Audited CMS Modules

All Admin CMS routes, components, API endpoints, and database persistence helpers were audited:
1. **Overview / Dashboard** (`src/app/admin/(protected)/page.tsx`, `src/app/api/admin/*`)
2. **Homepage Manager** (`src/app/admin/(protected)/homepage/page.tsx`, `/api/admin/homepage`)
3. **Projects CMS & Detail Editor** (`src/app/api/admin/projects/**`, `src/app/admin/(protected)/projects/[id]/edit/page.tsx`, `ProjectImageUploader.tsx`)
4. **Achievements & Intellectual Property CMS** (`src/app/api/admin/achievements/**`, `/api/admin/intellectual-property`, `src/app/admin/(protected)/achievements/[id]/edit/page.tsx`)
5. **Journey Timeline CMS** (`/api/admin/journey`)
6. **Skills Matrix CMS** (`/api/admin/skills`)
7. **Testimonials CMS** (`/api/admin/testimonials`)
8. **Profile & Media/Resume Upload CMS** (`/api/admin/profile`, `/api/admin/media/upload`, `/api/admin/media/[id]`)
9. **System Status & Diagnostics** (`src/app/admin/(protected)/system/page.tsx`, `/api/admin/system/status`, `/api/admin/system/test-storage`)

> **Scope Verification:** Obsolete Messages CMS & server `/api/contact` / `/api/admin/messages` endpoints remain cleanly removed (`unit-api-cms-tests.mjs` asserted both absent); public contact delivery uses client-side EmailJS (`@emailjs/browser 4.4.1`) intact.

---

## 2. CMS Bugs Found & Fixed

### Issue 1 — Replacing Resume PDF Left Old GridFS Resume File Uncleaned & Reference Check Gap
- **Problem:** Uploading a new PDF resume in Admin CMS inspected `doc?.portraitFileId` instead of `doc?.resumeFileId`, failing to clean up superseded resume PDFs and missing `resumeFileId` / `resumeUrl` in media deletion reference checks.
- **Root cause:** Branch condition bug in [upload/route.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/api/admin/media/upload/route.ts) and incomplete field check in [mediaReference.service.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/lib/services/mediaReference.service.ts).
- **Files affected:** [upload/route.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/api/admin/media/upload/route.ts), [mediaReference.service.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/lib/services/mediaReference.service.ts)
- **Fix implemented:** Selected `doc?.resumeFileId` when `mediaType === 'resume'`, revalidated `/` layout and `/contact` after media uploads, and included `resumeFileId` and `resumeUrl` inside active GridFS reference detection.
- **Test performed:** TypeScript compilation (`npx tsc --noEmit`) + production build (`npm run build`) + magic-byte validation tests in `unit-api-cms-tests.mjs`.
- **Actual result:** Clean typecheck and production build; MIME & header spoof validation passes in automated unit checks.

### Issue 2 — Archive Projects & Achievements Sorted Globally by Homepage Slot Instead of Archive `sortOrder`
- **Problem:** Archive listings `/projects` and `/achievements` could render out of intended archive order when `homepageOrder` differed from `sortOrder`.
- **Root cause:** `getProjects()` and `getAchievements()` in [serverDataService.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/lib/services/serverDataService.ts) used `homepageOrder ?? sortOrder` instead of `sortOrder ?? 99`.
- **File affected:** [serverDataService.ts](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/lib/services/serverDataService.ts)
- **Fix implemented:** Changed `getProjects()` and `getAchievements()` to sort by `sortOrder ?? 99` so archive order reflects `sortOrder` cleanly while `StickyProjectShowcase` and `CompetitionDarkChapter` preserve `homepageOrder` sorting for homepage featured slots.
- **Test performed:** `tsc --noEmit`, `next build`, and live rendering verification on `/`, `/projects`, and `/achievements`.
- **Actual result:** All 3 routes render HTTP `200` with zero errors and accurate seed ordering.

### Issue 3 — Admin System Status Missing Mobile Navigation Bar & Invalid Utility Classes
- **Problem:** `/admin/system` became unusable on mobile (`<768px`) because `<aside className="hidden md:flex">` disappeared with no top mobile bar, and several admin buttons/modals used Tailwind v4-only `shadow-2xs`/`backdrop-blur-xs`/`animate-in` classes.
- **Root cause:** Mobile nav strip was implemented on `/admin` & `/admin/homepage` but omitted on `/admin/system`.
- **Files affected:** [system/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/system/page.tsx), [homepage/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/homepage/page.tsx), [admin/(protected)/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/page.tsx), [DeleteConfirmationModal.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/admin/DeleteConfirmationModal.tsx).
- **Fix implemented:** Added responsive `md:hidden` header/navigation strip and Logout button to `/admin/system`, and replaced non-TW3 utility classes with TW3 utilities (`shadow-sm`, `backdrop-blur-[2px]`).
- **Test performed:** `tsc --noEmit`, `npm run lint`, `npm run build`.
- **Actual result:** Clean build across all admin pages with zero TypeScript errors.

### Issue 4 — Unauthenticated Detail Editor UX & Cache Refresh After Saves
- **Problem:** Session expiration during project or achievement editing raised an unhandled error string rather than redirecting to `/admin/login`.
- **Root cause:** `projects/[id]/edit/page.tsx` and `achievements/[id]/edit/page.tsx` did not branch on `res.status === 401`.
- **Files affected:** [projects/[id]/edit/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/projects/[id]/edit/page.tsx), [achievements/[id]/edit/page.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/admin/(protected)/achievements/[id]/edit/page.tsx).
- **Fix implemented:** Added `401` redirects to `/admin/login` and `router.refresh()` after persistence mutations.
- **Test performed:** `tsc --noEmit` + `next build`.
- **Actual result:** Clean compilation and build.

---

## 3. CMS Verification Coverage & Honest Scope Limits

- **Verified Automatically (`PASS`):**
  - Unauthenticated protection across all 9 `/api/admin/*` endpoints (`401` JSON) and `/admin` (`307` redirect to `/admin/login`).
  - Stateful in-memory round-trip simulation in `unit-api-cms-tests.mjs` verifying Homepage dot-notation update + removal of legacy `competitions.statement` (`"24 HOURS. ONE IDEA."`) without overwriting adjacent sections (`projects.heading`), plus entity CRUD (`create → read → update → delete`).
  - Verified `/documents/Mohanasundaram_B_Resume.pdf` serves HTTP `200` with `application/pdf` content-type.
  - Verified public `/` and archive fallback cleanly renders authoritative data even when MongoDB Atlas env vars are absent locally.
- **Not Executed Locally (Honest Limitation):**
  - Live MongoDB Atlas writes, live GridFS uploads, and authenticated `/admin` Playwright mutations were **not** executed against production or Atlas because `.env.local` secrets (`MONGODB_URI`, `FIREBASE_ADMIN_*`, `ADMIN_SESSION_SECRET`, owner Firebase credentials) exist solely in Vercel production and production data must not be modified without authorization. Perform a quick post-deploy save/read sanity check via `/admin/login` after approving deployment (covered in [FINAL_DEPLOYMENT_CHECKLIST.md](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/FINAL_DEPLOYMENT_CHECKLIST.md)).
