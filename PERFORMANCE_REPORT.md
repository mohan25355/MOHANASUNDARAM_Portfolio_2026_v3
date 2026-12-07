# Performance & Core Web Vitals Report — MOHANASUNDARAM B Portfolio 2026

**Project:** `MOHANASUNDARAM_Portfolio_2026_v3` (`https://www.mohanasundaram.site`)  
**Verification Date:** 2026-12-08  
**Measurement Environment:** Real Chromium Lighthouse runs against local production build (`next start -p 3105 -H 127.0.0.1` using Next.js `14.2.35`, without optional local `sharp` binary; Vercel production includes `sharp` automatically).

---

## 1. Final Post-Optimization Lighthouse Results

| Route | Form Factor | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | Desktop | **87** | **100** | **100** | **100** | `1.2 s` | `1.2 s` (`1155 ms`) | `160 ms` | `0.001` (`0.0013`) |
| `/` | Mobile | **95** | **100** | **100** | **100** | `1.1 s` | `1.1 s` (`1118 ms`) | `184 ms` | `0.096` (`0.0959`) |
| `/about` | Desktop | **95** | **100** | **100** | **100** | `1.1 s` | `1.1 s` (`1065 ms`) | `93 ms` | `0` (`0.0003`) |
| `/projects` | Desktop | **89** | **100** | **100** | **100** | `0.9 s` | `1.9 s` (`1862 ms`) | `116 ms` | `0.009` (`0.0094`) |
| `/achievements` | Desktop | **93** | **100** | **100** | **100** | `1.0 s` | `1.0 s` (`1043 ms`) | `154 ms` | `0` (`0.0005`) |
| `/contact` | Desktop | **98** | **100** | **100** | **100** | `0.8 s` | `0.8 s` (`820 ms`) | `93 ms` | `0.001` (`0.0006`) |

**Failing Accessibility Audits Across All 6 Runs:** `0` (`failingA11y: []` on every tested route).

---

## 2. Performance Bottlenecks Found & Fixed

### Issue 1 — Heavy Client Animation Runtime Blocking Main Thread (TBT `360ms` on `/`)
- **Problem:** Homepage `/` Desktop initially measured **74 Performance** with **360 ms Total Blocking Time (TBT)** due to importing the full `framer-motion` runtime on every scroll chapter, Hero, Navbar, and child section.
- **Root cause:** 12+ components eagerly bundled `framer-motion` (`motion.div`, `whileInView`, `AnimatePresence`), adding script evaluation & hydration work on initial load.
- **Files affected:** Created [MotionReveal.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/ui/MotionReveal.tsx); updated [Navbar.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/navigation/Navbar.tsx), [HeroStorySection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/hero/HeroStorySection.tsx), [OriginSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/OriginSection.tsx), [KnowledgeConstellation.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/KnowledgeConstellation.tsx), [StickyProjectShowcase.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/StickyProjectShowcase.tsx), [CompetitionDarkChapter.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/CompetitionDarkChapter.tsx), [MilestoneJourneyTimeline.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/MilestoneJourneyTimeline.tsx), [TodaySection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/TodaySection.tsx), [TestimonialsSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/testimonials/TestimonialsSection.tsx), [AboutSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/about/AboutSection.tsx), [SkillsSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/skills/SkillsSection.tsx), [ExperienceSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/experience/ExperienceSection.tsx).
- **Fix implemented:** Replaced `framer-motion` across all active public components with a lightweight shared `IntersectionObserver` wrapper (`MotionReveal`) and GPU-composited CSS `opacity`/`transform` transitions that honor `prefers-reduced-motion`, plus CSS `animate-spin-slow` in `HeroStorySection`. Note that `/` SSR payload drops First Load JS to **`124 kB`** (versus heavy motion runtime) while `/about`, `/projects`, and `/achievements` drop to **`108–111 kB`**.
- **Test performed:** Production `next build` and before/after Lighthouse desktop & mobile sweeps.
- **Actual result:** `/` Desktop Performance improved from **74 → 87** and TBT dropped **360 ms → 160 ms** (`-200 ms`, `-55.6%`); `/about` Desktop Performance rose **82 → 95** (`LCP 2.2s → 1.1s`, `TBT 140ms → 93ms`).

### Issue 2 — Hero Mouse Parallax Triggering 60–120Hz React Re-renders
- **Problem:** Moving a desktop pointer over the Hero caused continuous React state updates (`setMousePos`).
- **Root cause:** Non-passive `mousemove` listener mutated React state inside [HeroStorySection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/hero/HeroStorySection.tsx).
- **File affected:** [HeroStorySection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/hero/HeroStorySection.tsx)
- **Fix implemented:** Replaced `setMousePos` state with direct DOM transform updates throttled via `requestAnimationFrame` on passive `pointermove`, gated to fine-pointer non-reduced-motion devices.
- **Test performed:** Production build + Playwright runtime interaction check + Lighthouse desktop run.
- **Actual result:** Zero React re-renders during cursor movement; `TBT` reduced cleanly and scroll/pointer latency stayed smooth.

### Issue 3 — Unoptimized Portrait `<img>` Elements & Misplaced `priority` Attribute
- **Problem:** `/about` Desktop measured `2.2 s` LCP due to raw `<img>` loading, and Hero portrait bypassed `next/image` optimization while below-fold `EcoVisionMoment` falsely claimed `priority`.
- **Root cause:** `HeroStorySection.tsx` and `AboutSection.tsx` rendered raw `<img>`, `EcoVisionMoment.tsx` had `priority`, and `next.config.mjs` lacked `images: { formats: ['image/webp'] }`.
- **Files affected:** [HeroStorySection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/hero/HeroStorySection.tsx), [AboutSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/about/AboutSection.tsx), [EcoVisionMoment.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/EcoVisionMoment.tsx), [next.config.mjs](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/next.config.mjs)
- **Fix implemented:** Converted Hero & About portraits to Next.js `<Image fill priority sizes="..." />` with SSR visible opacity (`opacity-100`), removed `priority` from below-fold `EcoVisionMoment`, and enabled `formats: ['image/webp']` in `next.config.mjs`.
- **Test performed:** Lighthouse runs on `/` (desktop & mobile) and `/about` (desktop), plus ESLint check (`@next/next/no-img-element` warnings eliminated on active public components).
- **Actual result:** `/about` LCP dropped **2.2 s → 1.1 s**, `/` LCP measured **1.2 s** (desktop) and **1.1 s** (mobile).

### Issue 4 — Redundant Client `/api/public/profile` Fetches on SSR Pages
- **Problem:** Visiting `/`, `/contact`, and subpages fired 2–3 redundant client-side `GET /api/public/profile` requests immediately after SSR hydration.
- **Root cause:** `Footer.tsx`, `FutureEndingSection.tsx`, and `ContactClient.tsx` unconditionally ran `useEffect(() => dataService.getProfile())` even when server components already passed `profile` / `initialProfile`.
- **Files affected:** [Footer.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/navigation/Footer.tsx), [FutureEndingSection.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/story/FutureEndingSection.tsx), [ContactClient.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/contact/ContactClient.tsx), and server route callers passing `profile={profile}`.
- **Fix implemented:** Guarded client `useEffect` hooks so they only fetch `/api/public/profile` as a fallback when no server prop is supplied.
- **Test performed:** Playwright network/console audit and `next build`.
- **Actual result:** Zero duplicate profile fetches when server-rendered pages pass `profile`.

### Issue 5 — Missing Favicon Causing `/favicon.ico` 404 & Best Practices Penalty
- **Problem:** Initial Lighthouse Best Practices scored `96` due to a browser `404` error on `/favicon.ico`.
- **Root cause:** No icon file existed under `src/app/` or `public/`.
- **File affected:** [icon.svg](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/icon.svg)
- **Fix implemented:** Created monochrome `MB` SVG app icon in `src/app/icon.svg`.
- **Test performed:** Production build (confirmed `○ /icon.svg` prerendered) + Playwright `consoleErrors` check + Lighthouse Best Practices audit across all 6 runs.
- **Actual result:** `0` console errors; Best Practices achieved **100** across all 6 Lighthouse runs.

### Issue 6 — Non-Passive Scroll Listener & Missing Reduced Motion Reset
- **Problem:** Top navbar scroll listener lacked `{ passive: true }`, and smooth scrolling ignored `prefers-reduced-motion`.
- **Root cause:** `window.addEventListener('scroll', handleScroll)` in `Navbar.tsx` and unconditional `scroll-behavior: smooth` in `globals.css`.
- **Files affected:** [Navbar.tsx](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/components/navigation/Navbar.tsx), [globals.css](file:///c:/Users/HP/OneDrive/Desktop/New%20folder%20(3)/MOHANASUNDARAM_Portfolio_2026_v3/src/app/globals.css)
- **Fix implemented:** Added `{ passive: true }` to `Navbar` scroll listener and added `@media (prefers-reduced-motion: reduce)` CSS rule resetting `scroll-behavior: auto` and animation/transition durations.
- **Test performed:** Playwright `emulateMedia({ reducedMotion: 'reduce' })` runtime check.
- **Actual result:** `scrollBehaviorUnderReducedMotion: "auto"`.
