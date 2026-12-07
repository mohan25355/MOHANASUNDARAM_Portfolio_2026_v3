# Codebase Audit Report — MOHANASUNDARAM B Portfolio 2026

**Repository:** `MOHANASUNDARAM_Portfolio_2026_v3`  
**Production URL:** `https://www.mohanasundaram.site`  
**Audit Date:** 2026-12-08  
**Baseline Tooling:** Next.js `14.2.18` (App Router), React `18.3.1`, TypeScript `5.6.3`, Tailwind CSS `3.4.15`, Framer Motion `11.11.17`, Firebase `12.17.0`, Firebase Admin `13.10.0`, MongoDB Driver `7.5.0`, EmailJS `@emailjs/browser 4.4.1`.

---

## 1. Architecture & Inspected Scope

- **App Router Public Routes:** `src/app/page.tsx`, `src/app/about/page.tsx`, `src/app/projects/page.tsx`, `src/app/projects/[slug]/page.tsx`, `src/app/achievements/page.tsx`, `src/app/achievements/[slug]/page.tsx`, `src/app/intellectual-property/[slug]/page.tsx`, `src/app/contact/page.tsx`, `src/app/not-found.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/llms.txt/route.ts`.
- **Admin Routes & Components:** `src/app/admin/login/*`, `src/app/admin/(protected)/page.tsx`, `homepage/page.tsx`, `system/page.tsx`, `projects/[id]/edit/page.tsx`, `achievements/[id]/edit/page.tsx`, `src/components/admin/*`.
- **API & Auth Layer:** `src/middleware.ts`, `src/app/api/auth/*`, `src/app/api/admin/*`, `src/app/api/health/route.ts`, `src/app/api/media/[id]/route.ts`, `src/app/api/public/profile/route.ts`, `src/lib/auth/*`, `src/lib/firebase/*`, `src/lib/mongodb/*`.
- **UI, Animation & Styling:** `src/app/globals.css`, `tailwind.config.ts`, `src/components/navigation/*`, `src/components/hero/*`, `src/components/story/*`, `src/components/about/*`, `src/components/contact/*`, `src/components/ui/*`, `src/components/seo/JsonLd.tsx`.

---

## 2. Actual Findings by Category

### A. Broken HTML / Accessibility / Contrast Bugs
1. **Invalid Nested Interactive Elements (`<a>` inside `<button>`)**
   - **File:** `src/components/story/StickyProjectShowcase.tsx` (lines 79–125)
   - **Root Cause:** Desktop project cards are wrapped in `<button onClick={...}>` while containing `<Link href={targetUrl}>` ("Explore Case Study"). HTML forbids interactive descendants inside `<button>`, breaking keyboard focus, screen-reader navigation, and WCAG/Lighthouse Accessibility (`nested-interactive`).
2. **Missing `<main>` Landmark & Skip-to-Content Link on Homepage**
   - **File:** `src/app/page.tsx`, `src/app/layout.tsx`, `src/components/navigation/Navbar.tsx`
   - **Root Cause:** `HomePage` renders chapter sections directly inside a `<div>` without a `<main id="main-content">` landmark, and no keyboard skip link exists before navigation links.
3. **Skipped Heading Levels**
   - **Files:** `src/components/navigation/Footer.tsx` (`<h4>` headings with no `<h2>`/`<h3>`), `src/components/story/KnowledgeConstellation.tsx` (`<h2>` → `<h4>`), `src/components/testimonials/TestimonialsSection.tsx` (`<h2>` → `<h4>`), `src/components/contact/ContactClient.tsx` (`<h1>` → `<h3>`), `src/app/projects/[slug]/page.tsx` (`<h2>` → `<h4>`).
4. **Low-Contrast Muted Labels on White/Dark Surfaces**
   - **Files:** `src/components/hero/HeroStorySection.tsx`, `src/components/story/OriginSection.tsx`, `src/components/story/KnowledgeConstellation.tsx`, `src/components/story/CompetitionDarkChapter.tsx`, `src/components/testimonials/TestimonialsSection.tsx`.
   - **Root Cause:** Several small monospace labels use `text-neutral-400` on white (`~2.54:1` contrast) or `text-neutral-500`/`text-neutral-600` on dark `#080808`/`#141414` (`<4.5:1`), falling short of WCAG 2.2 AA contrast.
5. **Mobile Drawer Dialog & Keyboard Accessibility**
   - **File:** `src/components/navigation/Navbar.tsx`
   - **Root Cause:** Toggle button lacks `aria-expanded` and `aria-controls`; overlay menu lacks `role="dialog"`, `aria-modal="true"`, `Escape` key handler, and body-scroll lock when open.
6. **`select-none` Blocking Text Selection in Content Chapters**
   - **Files:** `src/components/hero/HeroStorySection.tsx`, `src/components/story/CompetitionDarkChapter.tsx` apply `select-none` across whole sections, preventing visitors from copying bio or award details.

### B. CSS & Tailwind v3 Mismatches (Silent Non-Rendering Utility Classes)
- **Root Cause:** Project runs `tailwindcss@3.4.15`, yet multiple files use Tailwind v4-only or plugin-less utility names that emit **no CSS rules** in TW3:
  - `shadow-xs` / `shadow-2xs` across 15+ files (`Navbar.tsx`, `HeroStorySection.tsx`, `OriginSection.tsx`, `KnowledgeConstellation.tsx`, `StickyProjectShowcase.tsx`, `AboutSection.tsx`, `SkillsSection.tsx`, `ContactClient.tsx`, `projects/page.tsx`, `achievements/page.tsx`, `admin/*`, `DeleteConfirmationModal.tsx`, `ImagePlaceholder.tsx`).
  - `focus:outline-hidden` (`Navbar.tsx`) → invalid in TW3 (`focus:outline-none`).
  - `backdrop-blur-xs` (`projects/page.tsx`, `DeleteConfirmationModal.tsx`) → invalid in TW3 (`backdrop-blur-[2px]`).
  - `bg-white/98` (`Navbar.tsx`) → invalid opacity step in TW3 (`bg-white/[0.98]`).
  - `animate-in fade-in zoom-in-95` (`DeleteConfirmationModal.tsx`) → requires `tailwindcss-animate` plugin which is not installed.

### C. Responsive Layout Defects (320px–2560px)
1. **320px Contact Social Grid Cramping:** `src/components/contact/ContactClient.tsx:314` uses `grid-cols-3` for LinkedIn/GitHub/Instagram regardless of viewport, squeezing `Instagram` + icon inside ~75px columns at 320px.
2. **320px Hero `h1` Sizing & Fixed Badge Overflow Risk:** `HeroStorySection.tsx:70` uses `clamp(2.15rem,4.4vw,5rem)` with `lg:whitespace-nowrap`; at `320px` (`272px` content width), `2.15rem` is tight for `"Mohanasundaram B."` and floating badges lack overflow constraints.
3. **Tablet (`768px`–`1024px`) Navbar Tightness & Chapter Tracker Overlap:** `Navbar.tsx` uses `md:gap-8` across 5 links + monogram + Resume button inside `768px`, and `ScrollChapterTracker.tsx` floats inside `md` right padding (`right-3 sm:right-4`), risking overlap near `px-6 md:px-12` content edges.
4. **Admin System Status Missing Mobile Navigation:** `src/app/admin/(protected)/system/page.tsx` hides `<aside className="hidden md:flex">` on `<768px` without rendering a mobile header/navigation strip, leaving mobile admins stranded without links to Overview/Homepage/Logout.

### D. Animation & Rendering Performance Issues
1. **Unthrottled Hero `mousemove` Causing High-Frequency React Re-renders:** `HeroStorySection.tsx:19-28` attaches a non-passive `mousemove` listener calling `setMousePos({ x, y })`, forcing full component React re-renders at 60–120Hz on desktop pointer movement.
2. **No `prefers-reduced-motion` Support:** Neither `globals.css` (`scroll-smooth`, CSS keyframe pulse/ping/spin) nor a root Framer Motion `<MotionConfig reducedMotion="user">` respects user reduced-motion preferences.
3. **Hero Scroll Listener Non-Passive:** `Navbar.tsx:28` registers `scroll` without `{ passive: true }`.
4. **Chapter Contrast Tracker Edge Cases:** `ScrollChapterTracker.tsx` works well via `elementsFromPoint`, though dark cards inside light sections or transparent overlays over dark backdrops benefit from unified backdrop pill affordance and deeper parent luminance fallback.

### E. Performance, Images & Data Fetching Bottlenecks
1. **Hero & About Portraits Bypass `next/image`:** `HeroStorySection.tsx:153` and `AboutSection.tsx:32` render raw `<img>` tags without `next/image` `priority`, `sizes`, or AVIF/WebP optimization, hurting LCP and generating ESLint `@next/next/no-img-element` warnings.
2. **Misplaced `priority` Below the Fold:** `EcoVisionMoment.tsx:54` marks a mid-page image as `priority`, competing with the above-the-fold Hero LCP portrait.
3. **Missing AVIF/WebP Config:** `next.config.mjs` `images` omits `formats: ['image/avif', 'image/webp']`.
4. **Duplicate Client `/api/public/profile` Requests on SSR Pages:** `Footer.tsx`, `FutureEndingSection.tsx`, and `ContactClient.tsx` unconditionally run `useEffect(() => dataService.getProfile())` on mount even when SSR parent pages already passed `profile` / `initialProfile` from MongoDB, causing 2–3 redundant uncached serverless/DB reads per visit.
5. **Preconnect Hint & Unused Fonts:** `globals.css` uses `font-serif` in hero quote (`HeroStorySection.tsx:80`) while only `Inter` and `JetBrains_Mono` are loaded.

### F. Security & Dependency Vulnerabilities
1. **Production CSP Includes `'unsafe-eval'`:** `next.config.mjs:4` leaves `'unsafe-eval'` enabled even in `NODE_ENV === 'production'`.
2. **GridFS Resume Upload / Reference Bug:**
   - `src/app/api/admin/media/upload/route.ts:148` reads `doc?.portraitFileId` as `oldFileId` even when `mediaType === 'resume'`, failing to clean up replaced resume PDFs.
   - `src/lib/services/mediaReference.service.ts:47` omits `resumeFileId` and `resumeUrl` when counting active GridFS references.
3. **401 Handling in Detail Editors:** `src/app/admin/(protected)/projects/[id]/edit/page.tsx` and `achievements/[id]/edit/page.tsx` throw raw HTTP errors instead of redirecting expired sessions to `/admin/login`.
4. **Archive vs Homepage Ordering Subtlety:** `serverDataService.getProjects()` and `getAchievements()` sort globally by `homepageOrder ?? sortOrder` instead of `sortOrder`, mixing archive ordering with homepage slot ordering.
5. **Dependencies (`npm audit`):** Reported `37` advisories (`3 critical, 14 high, 20 moderate`), including fixable non-breaking transitive packages (`@fastify/busboy`, `nanoid`, `fast-xml-parser`, `cross-spawn`, `brace-expansion`, `re2js`, `source-map-js`, `websocket-driver`) and semver-major notices on `next`, `firebase-admin` (intentionally pinned to `13.10.0` for CJS compatibility in Next 14), `firebase`, and `eslint-config-next`.

### G. SEO / AEO / GEO Gaps
1. **Child Routes Overwrite Parent OpenGraph Images:** In Next.js App Router, defining `openGraph` without `images` on `about/page.tsx`, `projects/page.tsx`, `achievements/page.tsx`, `achievements/[slug]/page.tsx`, `intellectual-property/[slug]/page.tsx`, and `contact/page.tsx` drops the inherited `profile-photo.jpg` OG/Twitter card image.
2. **Missing Explicit AEO FAQ Entries & Visible Breadcrumbs:** `src/lib/seo/aboutFaq.ts` covers general topics, but lacks dedicated direct questions for *"What AI and machine learning projects has he built?"* and *"Is Mohanasundaram available for internships?"*, and `/about`, `/projects`, `/achievements` lack visible `<nav aria-label="Breadcrumb">` trails matching their `BreadcrumbList` JSON-LD.

### H. Duplicate / Unused Files Identified
- Unused components not imported by any active page (except internal references):
  - `src/components/hero/HeroSection.tsx` & `src/components/hero/HeroPortraitVisual.tsx` (replaced by `HeroStorySection.tsx`)
  - `src/components/credibility/CredibilityStrip.tsx`
  - `src/components/cta/CTASection.tsx` (replaced by `FutureEndingSection.tsx`)
  - `src/components/projects/SelectedWorkSection.tsx` (replaced by `StickyProjectShowcase.tsx`)
  - `src/components/achievements/AchievementsSection.tsx` (replaced by `CompetitionDarkChapter.tsx` & `achievements/page.tsx`)
- Note: Retained non-destructively (not bundled into active App Router routes due to per-route tree-shaking) to preserve backward reference compatibility while fixing any invalid utility classes if kept.
