# CMS Audit & Repair Report — MOHANASUNDARAM Portfolio 2026

**Production URL:** `https://www.mohanasundaram.site`  
**Admin URL:** `/admin/login`  
**Audit & Repair Date:** 2026-12-07  

---

## 1. Files Inspected

- **Admin UI:**
  - `src/app/admin/(protected)/page.tsx`
  - `src/app/admin/(protected)/homepage/page.tsx`
  - `src/app/admin/(protected)/projects/[id]/edit/page.tsx`
  - `src/app/admin/(protected)/achievements/[id]/edit/page.tsx`
  - `src/app/admin/(protected)/system/page.tsx`
  - `src/components/admin/ProjectImageUploader.tsx`
  - `src/components/admin/DeleteConfirmationModal.tsx`
- **Admin & Auth APIs / Security:**
  - `src/app/api/admin/homepage/route.ts`
  - `src/app/api/admin/projects/route.ts`
  - `src/app/api/admin/projects/[id]/route.ts`
  - `src/app/api/admin/achievements/route.ts`
  - `src/app/api/admin/achievements/[id]/route.ts`
  - `src/app/api/admin/intellectual-property/route.ts`
  - `src/app/api/admin/journey/route.ts`
  - `src/app/api/admin/skills/route.ts`
  - `src/app/api/admin/testimonials/route.ts`
  - `src/app/api/admin/profile/route.ts`
  - `src/app/api/admin/media/upload/route.ts`
  - `src/app/api/admin/media/[id]/route.ts`
  - `src/app/api/admin/system/status/route.ts`
  - `src/app/api/public/profile/route.ts`
  - `src/lib/auth/session.ts`, `src/lib/auth/edgeSession.ts`, `src/lib/auth/adminApiHelper.ts`, `src/lib/auth/csrf.ts`, `src/middleware.ts`
- **Database, Services & Public Renderers:**
  - `src/types/index.ts`
  - `src/lib/data/seedData.ts`
  - `src/lib/mongodb/collections.ts`
  - `src/lib/mongodb/client.ts`
  - `src/lib/services/serverDataService.ts`
  - `src/components/story/CompetitionDarkChapter.tsx`
  - `src/app/page.tsx`, `src/app/projects/page.tsx`, `src/app/achievements/page.tsx`, `src/app/about/page.tsx`

---

## 2. Root Causes Discovered

### A. Why Competition Section Edits Did Not Reflect Consistently
Tracing all 9 stages (`Admin input -> Save handler -> PUT /api/admin/homepage -> Auth/RBAC -> MongoDB write -> Document structure -> Public retrieval -> Revalidation/Cache -> Rendered HTML`):

1. **Client Fallback vs State Desync (`src/app/admin/(protected)/homepage/page.tsx`)**:
   - `handleSectionTextSave(sectionKey)` read `const config = sections[sectionKey];` instead of the merged active config (`projectsConfig` / `competitionsConfig`). If MongoDB `sections['competitions']` was missing or partial, React displayed fallback defaults while `PUT` sent `undefined` and failed validation (`400 INVALID_SECTION_KEY`).
   - `handleSectionTextSave` did not update `sections` state with `data.section` returned from the server or call `router.refresh()`.
   - Admin `GET` fetches (`fetch('/api/admin/...')`) omitted `cache: 'no-store'`.
   - `Heading` used a single-line `<input type="text">` instead of `<textarea>`, stripping `\n` line breaks when saving multi-line headings.
   - `onBlur` row order handlers (`persistProjectUpdate`, `persistAchievementUpdate`) read closure item values rather than `e.currentTarget.value`.
2. **Whole-Object Overwrite & Immutable `_id` Write Risk (`src/app/api/admin/homepage/route.ts` & `src/app/api/admin/profile/route.ts`)**:
   - `PUT /api/admin/homepage` overwrote the entire `sections` object and included `_id: 'homepage_sections'` inside `$set`. Switched to targeted dot-notation `$set: { ['sections.' + sectionKey]: updated, updatedAt }` without modifying `_id`, plus `$unset` on legacy `sections.competitions.statement` and explicit server validation for non-empty `heading` and `description`.
   - `PUT /api/admin/profile` also included `_id: 'profile'` inside `$set`, which has now been removed.
3. **Public Schema Merge Mismatch (`src/lib/services/serverDataService.ts`)**:
   - `getHomepageSections()` returned raw `doc?.sections` without merging missing keys against `INITIAL_HOMEPAGE_SECTIONS` or stripping obsolete `competitions.statement`. Normalized per-section merge guarantees identical schema between Admin CMS and public renderer.
4. **Public Cache & Revalidation Gaps**:
   - Public pages lacked `export const revalidate = 0; export const fetchCache = 'force-no-store';` (and `noStore()` on `src/app/page.tsx`), while `/api/public/profile/route.ts` cached responses for up to 5 minutes (`Cache-Control: public, max-age=60, s-maxage=300`), delaying live updates across `Footer`, `FutureEndingSection`, and `ContactClient`.
   - Admin write handlers did not call `revalidatePath('/', 'layout')` or revalidate old slugs when a project/achievement/IP slug changed.

### B. Additional Audited Findings Fixed
- **24-Hour Banner**: Removed `"24 HOURS. ONE IDEA. A WORKING SOLUTION."` and its `border-y` container from `CompetitionDarkChapter.tsx`, removed the `Large Statement Banner` input from Homepage Manager, removed `statement` from `INITIAL_HOMEPAGE_SECTIONS` and `HomepageSectionConfig`, and added `SCHEMA_VERSION_V3` to cleanly `$unset` legacy `sections.competitions.statement` in MongoDB.
- **Messages CMS Removal**: Confirmed obsolete `/api/admin/messages` and `/api/contact` routes, `ContactMessage`, `CONTACT_MESSAGES` collection/indexes, and `Messages` admin UI are completely removed while preserving EmailJS contact delivery in `ContactClient.tsx`.

---

## 3. Files Modified

- `src/components/story/CompetitionDarkChapter.tsx` — Removed the 24-hour statement banner while preserving eyebrow, heading, description, dark theme, and competition cards.
- `src/types/index.ts` — Removed deprecated `statement?: string` from `HomepageSectionConfig`.
- `src/lib/data/seedData.ts` — Removed `statement` from `INITIAL_HOMEPAGE_SECTIONS.competitions`.
- `src/app/admin/(protected)/homepage/page.tsx` — Removed `Large Statement Banner` input, added `cache: 'no-store'`, `401` redirect handling, merged `config` payload submission, `<textarea>` heading editors, confirmed `data.section` state reconciliation, `router.refresh()`, and stale-closure-free `onBlur` ordering.
- `src/app/admin/(protected)/page.tsx`, `src/app/admin/(protected)/projects/[id]/edit/page.tsx`, `src/app/admin/(protected)/achievements/[id]/edit/page.tsx` — Added `cache: 'no-store'` on admin GET fetches and `router.refresh()` after successful writes/deletes.
- `src/app/api/admin/homepage/route.ts` — Enforced non-empty `heading`/`description` validation, dot-notation `$set`, `$unset` for `sections.competitions.statement`, removed `_id` from `$set`, and revalidated `'/', 'layout'` + `'/'`.
- `src/app/api/admin/{projects,achievements,intellectual-property,skills,journey,testimonials,profile}/route.ts` — Added `revalidatePath('/', 'layout')`, old-slug revalidation on slug edits, email/skill server validation, and removed `_id` from `$set` in `profile/route.ts`.
- `src/app/api/public/profile/route.ts` — Switched headers to `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`.
- `src/lib/services/serverDataService.ts` — Normalized `getHomepageSections()` defaults merge and omitted legacy `statement`.
- `src/lib/mongodb/collections.ts` — Added idempotent `SCHEMA_VERSION_V3` (`v3_remove_competition_statement`) migration.
- `src/app/{page,about/page,projects/page,achievements/page}.tsx` — Enforced `dynamic = 'force-dynamic'`, `revalidate = 0`, `fetchCache = 'force-no-store'`, and `noStore()` on `HomePage`.

---

## 4. Database & API Changes Summary

- **Database**: Zero collections deleted or reset. Existing records preserved intact. Idempotent `SCHEMA_VERSION_V3` unsets only `sections.competitions.statement` inside `site_settings`. Dot-notation writes (`sections.competitions`, `sections.projects`) prevent concurrent overwrites.
- **APIs Repaired**:
  - `GET/PUT /api/admin/homepage`
  - `GET/POST/DELETE /api/admin/projects` (+ `[id]`)
  - `GET/POST/DELETE /api/admin/achievements` (+ `[id]`)
  - `GET/POST/DELETE /api/admin/intellectual-property`
  - `GET/POST/DELETE /api/admin/journey`
  - `GET/POST/DELETE /api/admin/skills`
  - `GET/POST/DELETE /api/admin/testimonials`
  - `GET/PUT /api/admin/profile`
  - `GET /api/public/profile`

---

## 5. Tests Executed & Actual Results

### Local Post-Edit Checks (Executed after final code edit)
1. **`npx tsc --noEmit`**: Passed (`exit 0`, zero errors).
2. **`npm run lint`**: Passed (`exit 0`, zero ESLint errors; 6 pre-existing `@next/next/no-img-element` warnings).
3. **`npm run build`**: Passed (`exit 0`, all 28 app routes/endpoints compiled cleanly).
4. **`verify-portfolio-upgrade.mjs`**: Passed (`status: PASS`, `100` source files verified, zero obsolete message routes, `27` skills verified, zero broken local asset paths, zero `NEXT_PUBLIC_` secret leaks).
5. **`verify-cms-regression.mjs`**: Passed (`status: PASS`, `bannerRemoved: true`, `persistenceSimulation: PASS`, `allCmsGuardsVerified: 9`) — verified banner removal across UI/seed/types, verified responsive grid classes (`hidden md:flex`, `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`, mobile admin strip), HMAC token tampering rejection, and stateful in-memory `homepage_sections` persistence round-trip updating competition heading & description while leaving projects untouched and omitting legacy `statement`. *(Scope note: persistence simulation used an in-memory `Map` document store locally because `.env.local` is absent on this workstation.)*
6. **`verify-runtime.mjs` (`next start -p 3099`)**: Passed (`exit 0`) — verified `200` on all 9 public pages, verified `/` renders `Building taught me skills.` WITHOUT `"24 HOURS. ONE IDEA"`, valid JSON-LD schemas, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `404`, `/certificates` `308 -> /achievements`, `401` on all 6 unauthenticated admin APIs, `307` on `/admin`, and `404` on `/api/contact`.

---

## 6. Remaining Issues / Interactive Production Checks Pending Owner Session

- Live Vercel production verification after pushing this commit will confirm public HTTP rendering (`24 HOURS` banner gone) and `SCHEMA_VERSION_V3` execution on `/api/health` / `/`.
- Interactive authenticated CMS CRUD round-trips (logging in at `/admin/login` with Firebase owner credentials, saving a test competition heading change via UI, confirming live MongoDB write + reload visibility on `/`, restoring original heading, plus live EmailJS contact form submission) require owner credentials in an interactive browser session and were not executed automatically without credentials.
