# Portfolio & CMS Complete Project Reference (`data.md`)

> **Project:** `mohanasundaram-b-portfolio` (`v1.0.0`)  
> **Owner:** Mohanasundaram B (`MB`)  
> **Location:** `MOHANASUNDARAM_Portfolio_2026_v3/`  
> **Purpose:** Complete technical, content, CMS schema, and security blueprint to update, add, and modify the entire portfolio safely.

---

## 1. Tech Stack & Core Architecture

| Layer | Technology / Service | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js `^14.2.18` (App Router) | SSR, RSC, API Route Handlers, SEO routes |
| **UI & Language** | React `^18.3.1`, TypeScript `^5.6.3` | Component UI & static typing |
| **Styling & Motion** | Tailwind CSS `^3.4.15`, Framer Motion `^11.11.17`, Lucide React `^0.460.0` | Editorial monochrome aesthetic, scroll animations, icons |
| **Fonts** | `Inter` (`--font-sans`), `JetBrains Mono` (`--font-mono`) via `next/font/google` | Typography in `src/app/layout.tsx` |
| **Primary Content CMS** | Firebase Realtime Database (RTDB) | Stores profile, projects, achievements, IP records, journey, skills, testimonials, social links, homepage section configs |
| **Authentication** | Firebase Auth + Firebase Admin Session Cookie (`admin_session`) | Single-owner CMS authentication |
| **Media Storage** | MongoDB Atlas + GridFS (`portfolioMedia` bucket, default DB `portfolio`) | Stores uploaded project images, certificates, PDFs, profile portraits; streamed via `/api/media/[id]` |
| **Contact Delivery** | EmailJS (`@emailjs/browser` `^4.4.1`) | Client-side email dispatch from `/contact` |
| **Fallback / Seed Data** | `src/lib/data/seedData.ts` + `public/` static assets | Initial seed dataset & SSR/in-memory fallback when RTDB is empty/offline |
| **Legacy / Unused** | Firebase Storage (`storage.rules`) | Present in repo, **NOT USED** in runtime (migrated to MongoDB GridFS) |

### Data Flow Summary
1. **Public SSR Reads (`src/lib/services/serverDataService.ts`)**: Uses `firebase-admin` (`adminRtdb`) to read RTDB nodes; if Firebase Admin is unconfigured or a node is missing, falls back to `INITIAL_*` constants in `src/lib/data/seedData.ts`.
2. **Client Reads/Writes (`src/lib/services/dataService.ts`)**: Uses `firebase/database` (`rtdb` from `src/lib/firebase/client.ts`) with in-memory fallback arrays. **Important:** Because `database.rules.json` sets `".write": false` everywhere, client SDK writes fail silently into in-memory fallback unless routed through authenticated `/api/admin/*` routes using `adminRtdb` (see **Section 7: Security & Persistence Issues**).
3. **Media Pipeline**: Admin uploads via `POST /api/admin/media/upload` -> validates MIME/size -> resolves RTDB entity (auto-seeding from `seedData.ts` if missing) -> writes binary to MongoDB GridFS (`portfolioMedia`) -> saves `/api/media/{objectId}` + `fileId` back to RTDB -> deletes previous unreferenced GridFS file -> revalidates Next.js paths.

---

## 2. Environment Variables (`.env.example`)

Create `.env.local` (never commit `.env*` except `.env.example`) with:

### Public Client Variables (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` (default fallback: `portfolio-ms-2026.firebaseapp.com`)
- `NEXT_PUBLIC_FIREBASE_DATABASE_URL` (default fallback: `https://portfolio-ms-2026-default-rtdb.asia-southeast1.firebasedatabase.app`)
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (default fallback: `portfolio-ms-2026`)
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` (`portfolio-ms-2026.firebasestorage.app`)
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_EMAILJS_SERVICE_ID`
- `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`
- `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`

### Private Server-Only Variables (NEVER prefix with `NEXT_PUBLIC_`)
- `FIREBASE_ADMIN_PROJECT_ID`
- `FIREBASE_ADMIN_CLIENT_EMAIL`
- `FIREBASE_ADMIN_PRIVATE_KEY` (PEM private key with `\n` escaped newlines)
- `FIREBASE_DATABASE_URL`
- `FIREBASE_ADMIN_UID` (**Critical:** must be set to your single owner Firebase Auth UID — see Security section)
- `MONGODB_URI` (MongoDB Atlas connection string)
- `MONGODB_DB` (defaults to `portfolio`)

---

## 3. Complete Routes & File Map

### Public Pages & SEO Routes
| Route | File | Rendering / Cache | Notes |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | ISR (`revalidate = 3600`) | 8-chapter storytelling homepage + `EcoVisionMoment`, `PatentMoment`, `TestimonialsSection`, `JsonLd` |
| `/projects` | `src/app/projects/page.tsx` | ISR (`revalidate = 3600`) | Grid of published projects |
| `/projects/[slug]` | `src/app/projects/[slug]/page.tsx` | Dynamic (`force-dynamic`, `revalidate = 0`) | Full project case study + linked achievements |
| `/achievements` | `src/app/achievements/page.tsx` | ISR (`revalidate = 3600`) | Grid of published achievements (uses `ImagePlaceholder` rather than cover image) |
| `/achievements/[slug]` | `src/app/achievements/[slug]/page.tsx` | Dynamic (`force-dynamic`, `revalidate = 0`) | Achievement story, credentials, certificate link, linked project |
| `/about` | `src/app/about/page.tsx` | ISR (`revalidate = 3600`) | `AboutSection`, `SkillsSection`, `ExperienceSection` |
| `/contact` | `src/app/contact/page.tsx` | Client Component | EmailJS form (with honeypot) + email, phone, WhatsApp, socials |
| `/llms.txt` | `src/app/llms.txt/route.ts` | Route Handler | Machine-readable identity summary for AI crawlers |
| `/robots.txt` | `src/app/robots.ts` | Metadata Route | Allows `/`, disallows `/admin/` & `/api/admin/` |
| `/sitemap.xml` | `src/app/sitemap.ts` | Metadata Route | Static routes + published projects & achievements (uses `dataService`) |

### Admin CMS Pages
| Route | File | Status / Notes |
| :--- | :--- | :--- |
| `/admin/login` | `src/app/admin/login/page.tsx` | Two-stage login: Firebase Client SDK -> `POST /api/auth/session` |
| `/admin` | `src/app/admin/page.tsx` | Tabs: Overview, Projects CMS, Achievements CMS, Journey Timeline, Profile CMS |
| `/admin/homepage` | `src/app/admin/homepage/page.tsx` | Configures `04 / Projects` & `05 / Competitions` section copy, visibility & ordering |
| `/admin/system` | `src/app/admin/system/page.tsx` | Diagnostics for Firebase Auth/Admin/RTDB, MongoDB Atlas, GridFS self-test, DB seeding |
| `/admin/projects/[id]/edit` | `src/app/admin/projects/[id]/edit/page.tsx` | Full project editor + `ProjectImageUploader` |
| `/admin/achievements/[id]/edit` | `src/app/admin/achievements/[id]/edit/page.tsx` | Achievement editor + certificate upload |

### API Endpoints
| Endpoint | Methods | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/session` | `POST` | Public (verifies Firebase ID Token) | Verifies ID token + `FIREBASE_ADMIN_UID`, sets `admin_session` HTTP-only cookie (5 days) |
| `/api/auth/logout` | `POST` | Public | Clears `admin_session` cookie |
| `/api/media/[id]` | `GET` | Public | Streams binary media from MongoDB GridFS (supports HTTP `Range`, `?download=true`, `immutable` cache) |
| `/api/admin/profile` | `PUT` | `requireAdmin()` | Updates profile (currently calls `dataService.updateProfile` — see bug note below) |
| `/api/admin/projects` | `POST`, `DELETE` | `requireAdmin()` | Saves project to `adminRtdb`; deletes via `deleteProjectServer(id)` |
| `/api/admin/projects/[id]` | `DELETE` | `requireAdmin()` | Deletes project + orphaned GridFS media + dangling refs in achievements & IP |
| `/api/admin/achievements` | `POST`, `DELETE` | `requireAdmin()` | Saves achievement to `adminRtdb`; deletes via `deleteAchievementServer(id)` |
| `/api/admin/achievements/[id]` | `DELETE` | `requireAdmin()` | Deletes achievement + orphaned GridFS media + dangling refs in projects & IP |
| `/api/admin/journey` | `POST`, `DELETE` | `requireAdmin()` | Saves/deletes experience item (currently calls `dataService` — see bug note below) |
| `/api/admin/media/upload` | `POST` | `requireAdmin()` | Uploads image (max 8 MB: JPG/PNG/WebP/AVIF) or PDF (max 15 MB) to GridFS and updates RTDB |
| `/api/admin/media/[id]` | `DELETE` | `requireAdmin()` | Deletes unreferenced GridFS file (blocks if `findMediaReferences(id) > 0`) |
| `/api/admin/database/seed` | `POST` | `requireAdmin()` | Runs `seedRealtimeDatabaseData(force)` to populate RTDB from `seedData.ts` |
| `/api/admin/system/status` | `GET` | `requireAdmin()` | Health check for Firebase Admin, RTDB, MongoDB Atlas, GridFS |
| `/api/admin/system/test-storage` | `POST` | `requireAdmin()` | Write/Read/Delete smoke test on MongoDB GridFS |

### Gaps, Unfinished Admin Actions & Unused Files Found in Codebase
- **Empty admin route directories**: `src/app/admin/projects/` and `src/app/admin/achievements/` have no `page.tsx` (only `[id]/edit/page.tsx`).
- **Unwired UI buttons in `/admin` (`src/app/admin/page.tsx`)**:
  - `Add New Project` button (line 412) has no `onClick` handler.
  - `Add Achievement` button (line 484) has no `onClick` handler.
  - `Add Milestone` button (line 523), Journey `Edit` (line 536), and Journey `Trash2` (line 539) have no `onClick` handlers.
- **Unimplemented tabs in `/admin/projects/[id]/edit` (`src/app/admin/projects/[id]/edit/page.tsx`)**: Sidebar lists `role`, `hardware-ai`, and `seo`, and state union includes them, but no JSX tab panels exist for those three tab IDs. Also `liveDemoUrl`, `githubUrl`, `caseStudyUrl`, `team`, `myContribution`, `gallery`, `homepageImage`, `homepageLabel`, `homepageCtaLabel`, `sortOrder` are not exposed in the editor UI.
- **Mismatched tab in `/admin/achievements/[id]/edit`**: State includes `'media'`, which is not in the sidebar button list (no cover image uploader is rendered there, only certificate uploader).
- **No Admin UI yet for**: `intellectualProperty` records, `skillCategories`, `testimonials`, `socialLinks`, `SiteSettings`, or resume PDF upload.
- **Missing public route**: `src/lib/utils/urlResolver.ts` and `src/app/api/admin/media/upload/route.ts` reference `/intellectual-property/[slug]` (and `deletion.service.ts` revalidates `/certificates`), neither of which exists as a page under `src/app/`.
- **Unused/Legacy components in `src/components/`**: `HeroSection.tsx`, `HeroPortraitVisual.tsx`, `CredibilityStrip.tsx`, `CTASection.tsx`, `SelectedWorkSection.tsx`, `AchievementsSection.tsx` (replaced by the `src/components/story/*` components on `/`).

---

## 4. Database Schema (Firebase RTDB + TypeScript Types)

Defined in `src/types/index.ts` and seeded by `src/lib/services/seed.service.ts`:

| RTDB Path | TypeScript Interface | Seeded? | Read by SSR? | Editable via Admin API (`adminRtdb`)? |
| :--- | :--- | :---: | :---: | :--- |
| `site/profile` | `Profile` | Yes | Yes | Partial (`PUT /api/admin/profile` uses `dataService` client SDK) |
| `site/homepageSections/{id}` | `HomepageSectionConfig` | Yes | Yes | Broken in prod rules (`/admin/homepage` uses client `dataService`) |
| `projects/{id}` | `Project` | Yes | Yes | Yes (`POST /api/admin/projects`, `DELETE /api/admin/projects/[id]`) |
| `achievements/{id}` | `Achievement` | Yes | Yes | Yes (`POST /api/admin/achievements`, `DELETE /api/admin/achievements/[id]`) |
| `intellectualProperty/{id}` | `IntellectualPropertyRecord` | Yes | Yes (`getIPRecords`) | No admin API/UI yet; no RTDB rule in `database.rules.json` |
| `journey/{id}` | `ExperienceItem` | Yes | Yes | Partial (`/api/admin/journey` uses `dataService` client SDK) |
| `skillCategories/{id}` | `SkillCategory` | Yes | Yes | No admin API/UI yet |
| `testimonials/{id}` | `Testimonial` | Yes | Yes | No admin API/UI yet |
| `socialLinks/{id}` | `SocialLink` | Yes | Yes | No admin API/UI yet |
| `site/settings` *(unused)* | `SiteSettings` | No | No | Defined in `types/index.ts` & `seedData.ts`, not wired |
| `contactMessages` *(unused)* | `ContactMessage` | No | No | Defined in `types/index.ts` & `database.rules.json`, not wired |

---

## 5. Complete Current Portfolio Content (`src/lib/data/seedData.ts` & Hardcoded Components)

Use this inventory when updating, adding, or replacing your portfolio content.

### A. Profile (`INITIAL_PROFILE` -> `site/profile`)
- **ID:** `prof-1`
- **Name / Monogram:** `MOHANASUNDARAM B` / `MB`
- **Tagline:** `Computer Science Engineer / Full-Stack Developer / Product Builder`
- **Headline:** `I build thoughtful digital products by combining software engineering, intelligent systems and user-focused design.`
- **Biography (3 paragraphs):**
  1. `"I'm Mohanasundaram B, a Computer Science Engineering student and full-stack developer who enjoys turning complex ideas into practical, high-impact digital products."`
  2. `"My engineering work spans scalable web development, computer vision prototypes, AI-driven solutions, and IoT hardware experimentation. I learn best by competing in national hackathons, publishing innovative work, and shipping production applications."`
  3. `"I care deeply about software craftsmanship, clean visual hierarchy, performant code architecture, and solving meaningful real-world problems."`
- **Education & Metrics:**
  - Degree: `B.E. Computer Science and Engineering`
  - College: `Mailam Engineering College`
  - Graduation Year: `2028`
  - CGPA: `8.7`
  - Location: `Tamil Nadu, India`
  - Current Role: `Student & Full-Stack Developer`
  - Internship: `OneYes InfoTech Solutions`
  - Counts: `clientProjectsCount: '10+'`, `hackathonWinsCount: '5+'`, `patentsCount: '1'`, `yearsBuildingCount: '3+'`
- **Media & Documents:**
  - `portraitUrl`: `/images/portrait.jpg` (exists in `public/images/`)
  - `lifestyleImageUrl`: `/images/lifestyle.jpg` (exists in `public/images/`)
  - `resumeUrl`: `/documents/Mohanasundaram_B_Resume.pdf` (exists in `public/documents/`)
- **Contact & Socials:**
  - Email: `mohanasundaram25355@gmail.com`
  - Phone / Display / WhatsApp: `+916382445409` / `+91 63824 45409` / `916382445409`
  - LinkedIn: `https://www.linkedin.com/in/mohanasundaram-b-a2891335b`
  - GitHub: `https://github.com/mohan25355`
  - Instagram: `https://www.instagram.com/mohanasundaram25355`

### B. Projects (`INITIAL_PROJECTS` -> `projects/{id}`)
1. **`proj-1` — EcoVision AI** (`slug: ecovision-ai`)
   - Category: `AI / ML` | Status: `Patent Published` | Year: `2025 - 2026` | Featured: `true` | `showOnHomepage: true` (`homepageOrder: 1`)
   - Role: `Lead Architect & ML Developer` | Team: `Team EAGLE'S EYE`
   - Tech: `Python`, `Computer Vision`, `TensorFlow`, `React`, `FastAPI`, `Tailwind CSS`
   - Links: `githubUrl: https://github.com` *(placeholder)*, `liveDemoUrl: https://ecovision.dev`
   - Cover Image: `/images/projects/ecovision-real.jpg` *(exists in `public/`)* | Linked Achievements: `ach-2`, `ach-7`
2. **`proj-2` — AI Electricity Load Forecasting System** (`slug: ai-load-forecasting`)
   - Category: `AI / ML` | Status: `Completed` | Year: `2025` | Featured: `true`
   - Role: `ML Developer` | Tech: `Python`, `Scikit-Learn`, `Pandas`, `NumPy`, `Flask`, `Chart.js`
   - Cover Image: `/images/projects/load-forecasting.webp` *(missing locally in `public/`)*
3. **`proj-3` — AI Crop Disease Prediction** (`slug: ai-crop-disease-prediction`)
   - Category: `AI / ML` | Status: `Completed` | Year: `2025` | Featured: `true`
   - Role: `Full-Stack Developer & ML Engineer` | Tech: `Python`, `PyTorch`, `Next.js`, `Tailwind CSS`, `REST API`
   - Cover Image: `/images/projects/crop-disease.webp` *(missing locally in `public/`)*
4. **`proj-4` — Smart 4-DOF Robotic Crane** (`slug: smart-4dof-crane`)
   - Category: `IoT` | Status: `Prototype` | Year: `2025` | Featured: `true`
   - Role: `Hardware & Embedded C++ Developer` | Tech: `ESP32`, `Embedded C++`, `Servo Motors`, `Load Cell Sensors`, `WebSockets`
   - Cover Image: `/images/projects/crane.webp` *(missing locally in `public/`)*
5. **`proj-5` — Trend Hunters Digital Platform** (`slug: trend-hunters`)
   - Category: `Web Development` | Status: `Completed` | Year: `2024` | Featured: `false`
   - Role: `Frontend Developer` | Tech: `React`, `Next.js`, `Tailwind CSS`, `Framer Motion`
   - Links: `liveDemoUrl: https://trendhunters.dev` | Cover Image: `/images/projects/trend-hunters.webp` *(missing locally in `public/`)*
6. **`proj-6` — Dine Fine Smart Menu** (`slug: dine-fine-smart-menu`)
   - Category: `Web Development` | Status: `Completed` | Year: `2024` | Featured: `false`
   - Role: `Full-Stack Developer` | Tech: `JavaScript`, `HTML5`, `CSS3`, `Firebase`, `Tailwind CSS`
   - Cover Image: `/images/projects/dine-fine.webp` *(missing locally in `public/`)*
7. **`proj-7` — Touristo Travel Platform** (`slug: touristo`)
   - Category: `Web Development` | Status: `Completed` | Year: `2024` | Featured: `false`
   - Role: `Frontend Developer` | Tech: `React`, `JavaScript`, `Tailwind CSS`, `REST API`
   - Cover Image: `/images/projects/touristo.webp` *(missing locally in `public/`)*

*(Note: All `proj-2` to `proj-7` have `githubUrl: 'https://github.com'` placeholder and `showOnHomepage` unset, which evaluates to `true` because `StickyProjectShowcase` filters `p.showOnHomepage !== false`.)*

### C. Achievements (`INITIAL_ACHIEVEMENTS` -> `achievements/{id}`)
1. **`ach-1` — CODEFEST '26 International Hackathon — 3rd Prize** (`slug: codefest-26`) | Organizer: `Arunai Engineering College` | `2026` | `showOnHomepage: true` (`homepageOrder: 1`) | Related: `proj-1`
2. **`ach-2` — VELAAN AI 2026 National Hackathon — 2nd Prize** (`slug: velaan-ai-2026`) | Organizer: `National Agricultural Technology Forum` | Team: `Team EAGLE'S EYE` | `2026` | `showOnHomepage: true` (`homepageOrder: 2`) | Related: `proj-1` | Image: `/images/projects/ecovision-real.jpg`
3. **`ach-3` — Puduvai Youth Fest 2026 AI Hackathon — 3rd Prize** (`slug: puduvai-youth-fest-2026`) | Organizer: `Government Youth Forum & Tech Association` | Team: `Team EAGLE'S EYE` | `2026` | `showOnHomepage: true` (`homepageOrder: 3`) | Related: `proj-1`
4. **`ach-4` — 5G Technology Hackathon — 1st Prize** (`slug: 5g-hackathon`) | Organizer: `Mailam Engineering College` | `2026`
5. **`ach-5` — India AI Impact Buildathon — Certificate of Participation** (`slug: india-ai-impact-buildathon`) | Organizer: `HCL GUVI` | `February 2026` | Credential ID: `S2vZ4645L1I35717m9`
6. **`ach-6` — Naukri Campus Young Turks 2025 — Certificate of Merit** (`slug: naukri-young-turks-2025`) | Organizer: `Naukri Campus` | `September 2025` | Credential ID: `68d9bef07baf842bcc2d8e89`
7. **`ach-7` — Intellectual Property Patent — EcoVision** (`slug: ecovision-patent-publication`) | Organizer: `Indian Patent Office (IPO)` | `11 July 2025` | Patent No: `202541061145 A` | Related: `proj-1`

*(Note: Default `/images/achievements/*.webp` and `/images/certificates/*.webp` files are not in `public/` yet — upload real images/PDFs via CMS to store in MongoDB GridFS.)*

### D. Intellectual Property Records (`INITIAL_IP_RECORDS` -> `intellectualProperty/{id}`)
1. **`ip-1` — Ecovision: Leaf-Based Plant Identification and Knowledge Platform**
   - Type: `Patent Application` | Country: `India` | App No: `202541061145 A` | Filing: `26 June 2025` | Published: `11 July 2025` | Journal: `The Patent Office Journal No. 28/2025` | Applicant: `Mailam Engineering College` | Role: First Inventor (`Mr. Mohanasundaram B (No. 1 Inventor)` + 10 co-inventors) | Related Project: `proj-1`
2. **`ip-2` — ANTI-MALPRACTICE PAPER DETECTION DEVICE**
   - Type: `Registered Design` | Country: `India` | Design No: `466085-001` | Class: `10-05` | Reg Date: `17 July 2025` | Certificate Issue Date: `19 January 2026` | Authority: `The Patent Office, Government of India` | Co-holders: `Mr. Rajeshkumar M`, `Mr. Mohanasundaram B`, `Dr. P. Remya`, `Mr. Vigneshkumar S`, `Mr. Raguraman M`, `Mr. Thamari Manalan D`

### E. Skills (`INITIAL_SKILLS` -> `skillCategories/{id}`)
- **`sk-1` (`01`) FRONTEND:** `HTML5`, `CSS3`, `JavaScript (ES6+)`, `TypeScript`, `React.js`, `Next.js`, `Tailwind CSS`
- **`sk-2` (`02`) BACKEND / DATABASE:** `Node.js`, `Express.js`, `MongoDB`, `Firebase`, `Supabase`, `REST APIs`, `PostgreSQL`
- **`sk-3` (`03`) PROGRAMMING:** `Python`, `C Language`, `C++`, `Java`, `Data Structures & Algorithms`
- **`sk-4` (`04`) AI / ML & VISION:** `Machine Learning`, `Computer Vision`, `Data Science Fundamentals`, `PyTorch / TensorFlow`, `AI API Integration`
- **`sk-5` (`05`) TOOLS & HARDWARE:** `Git`, `GitHub`, `VS Code`, `ESP32 IoT`, `Embedded C++`, `Postman`
- **`sk-6` (`06`) DESIGN & MEDIA:** `Figma`, `Adobe XD`, `Photoshop`, `Illustrator`, `Canva`, `UI/UX Prototyping`

### F. Experience / Journey (`INITIAL_EXPERIENCE` -> `journey/{id}`)
- **`exp-1` (`2025 - Present`, Work):** Full-Stack Developer & Freelancer — Independent Client Work (`10+ client projects`)
- **`exp-2` (`2025`, Internship):** Web Development Intern — OneYes InfoTech Solutions (Chennai, India)
- **`exp-3` (`2024 - 2028`, Education):** B.E. Computer Science and Engineering — Mailam Engineering College (CGPA 8.7)
- **`exp-4` (`2025 - 2026`, Hackathon):** Hackathon Competitor & Patent Author — National & Regional Competitions (Team EAGLE'S EYE, Patent `#202541061145 A`)

### G. Testimonials (`INITIAL_TESTIMONIALS` -> `testimonials/{id}`)
- **`test-1`:** `Engineering Mentor` — Department of CSE, Mailam Engineering College (`isPlaceholder: true`)
- **`test-2`:** `Hackathon Teammate` — Team EAGLE'S EYE Co-Builder (`isPlaceholder: true`)
- **`test-3`:** `Client Project Lead` — Independent Business Client (`isPlaceholder: true`)

### H. Hardcoded Content Currently Bypassing the CMS
If you edit data in Firebase RTDB / Admin CMS, the following sections **will NOT update** until their components are refactored to read props from `serverDataService`:
1. **`src/components/hero/HeroStorySection.tsx`**: Hardcodes `Mohanasundaram B.`, tagline, quote, bio paragraph, `CSE '28`, `TAMIL NADU, INDIA`, `AI / WEB / IOT`, coordinates `11.94°N, 79.49°E`, `MAILAM ENGG COLLEGE`, and `BUILDING REAL PRODUCTS` badge.
2. **`src/components/story/OriginSection.tsx`**: Hardcodes `CURIOUS -> LEARN -> BUILD -> SHIP` steps and `B.E. Computer Science & Engineering`, `Mailam Engineering College`, `8.7 / 10`, `2024 — 2028`.
3. **`src/components/story/EcoVisionMoment.tsx`**: Hardcodes patent badge `202541061145 A`, `2nd Prize Velaan AI`, metadata table, and `/projects/ecovision-ai` link.
4. **`src/components/story/MilestoneJourneyTimeline.tsx`**: Receives `experience` prop from `page.tsx`, **ignores it**, and renders a hardcoded `journeyTimeline` array (`2024`, `2025`, `2025`, `2026`).
5. **`src/components/story/PatentMoment.tsx`**: Hardcodes the EcoVision Indian Patent card and does not render `intellectualProperty` records (so `ip-2` Registered Design is invisible).
6. **`src/components/story/TodaySection.tsx`**: Hardcodes 3 engineering focus areas, 4 availability bullets, college, and location.
7. **`src/components/story/FutureEndingSection.tsx`**: Hardcodes `"THE STORY IS STILL BEING BUILT."` and CTA paragraph.
8. **`src/components/about/AboutSection.tsx`**: Hardcodes `8.7`, `Class of 2028`, `Eagles Eye`, `B.E. Computer Science & Engineering`, `Mailam Engineering College`, `Tamil Nadu, India` instead of reading `profile.*`.
9. **`src/components/navigation/Navbar.tsx` & `Footer.tsx`**: Hardcode brand name, subtitle, college blurb, and copyright line.
10. **`src/app/llms.txt/route.ts`**: Hardcodes Core Technical Expertise and Intellectual Property Patent text instead of reading `skillCategories` and `intellectualProperty` from `serverDataService`.
11. **`src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `JsonLd.tsx`**: Hardcode domain `https://mohanasundaram.dev` (consider `NEXT_PUBLIC_SITE_URL`).

---

## 6. Public Static Assets Inventory (`public/`)

Files currently present on disk:
- `public/documents/Mohanasundaram_B_Resume.pdf`
- `public/images/portrait.jpg` & `public/images/portrait.webp`
- `public/images/lifestyle.jpg` & `public/images/lifestyle.webp`
- `public/images/projects/ecovision-real.jpg` & `public/images/projects/ecovision.webp`

**Note:** `seedData.ts` references additional `/images/projects/*.webp`, `/images/achievements/*.webp`, `/images/certificates/*.webp`, and `/images/testimonials/*.webp` paths that **do not exist** in `public/`. Pages like `ProjectDetailPage` or `StickyProjectShowcase` will attempt to load those missing paths until you upload images to GridFS or add them under `public/images/`.

---

## 7. Security Audit & Critical Fixes Needed

Below are the exact security and persistence issues verified in the codebase, ordered by severity:

### 1. CRITICAL — Admin Session Auth Bypass When `FIREBASE_ADMIN_UID` Is Unset
- **Where:** `src/lib/firebase/authServer.ts` (lines 24–32) and `src/app/api/auth/session/route.ts` (lines 47–56).
- **Issue:**
  ```ts
  const expectedAdminUid = process.env.FIREBASE_ADMIN_UID;
  const isOwnerUid = expectedAdminUid ? decoded.uid === expectedAdminUid : true;
  const hasAdminClaim = Boolean(decoded.admin === true || isOwnerUid);
  ```
  If `FIREBASE_ADMIN_UID` is omitted or empty in environment variables, `isOwnerUid` evaluates to `true`, allowing **any** authenticated Firebase user on `portfolio-ms-2026` to pass `verifyAdminSession()` and `POST /api/auth/session`.
- **Fix:** Fail closed. If `!expectedAdminUid`, deny access unless `decoded.admin === true` (or require BOTH `expectedAdminUid` to be configured AND `decoded.uid === expectedAdminUid`).

### 2. HIGH — No Server-Side Route Guard (`middleware.ts`) on `/admin/*` Pages
- **Where:** `src/app/admin/**` (no `src/middleware.ts` exists).
- **Issue:** All `/admin` pages are `'use client'` components without a server layout or Next.js middleware verifying `admin_session`. Unauthenticated users can visit `/admin`, `/admin/homepage`, `/admin/system`, and edit pages (rendering the admin UI shell), even though `/api/admin/*` endpoints enforce `requireAdmin()`.
- **Fix:** Add `src/app/admin/(protected)/layout.tsx` (Server Component) or `src/middleware.ts` that validates `admin_session` (via `verifyAdminSession()` in a server layout) and redirects unauthenticated visitors to `/admin/login`.

### 3. HIGH — Broken Persistence & Client-Side RTDB Writes Bypassing Admin APIs
- **Where:**
  - `database.rules.json` (`".write": false` on all nodes; `intellectualProperty` not listed at all).
  - `src/app/admin/page.tsx` (`handleSaveProfile` calls `dataService.updateProfile()`).
  - `src/app/admin/homepage/page.tsx` (calls `dataService.updateHomepageSection()`, `saveProject()`, `saveAchievement()`).
  - `src/app/api/admin/profile/route.ts` and `src/app/api/admin/journey/route.ts` (call `dataService.*` which uses the **client** Firebase SDK `rtdb` instead of `adminRtdb`).
- **Issue:** Because `database.rules.json` denies all client writes (`".write": false`), both browser `dataService` writes AND server API routes calling `dataService` get rejected by RTDB rules, silently fall back to ephemeral in-memory variables (`inMemoryProfile`, `inMemoryProjects`, etc.), and **do not persist to Firebase RTDB**.
- **Fix:**
  1. Refactor `/api/admin/profile`, `/api/admin/journey`, and add `/api/admin/homepage` to write directly via `adminRtdb` (from `src/lib/firebase/admin.ts`), just like `/api/admin/projects` and `/api/admin/achievements`.
  2. Update `/admin` and `/admin/homepage` to `fetch()` those `/api/admin/*` endpoints instead of calling `dataService` write methods in the browser.
  3. Add `"intellectualProperty": { ".read": true, ".write": false }` to `database.rules.json` and deploy rules.

### 4. HIGH — Draft (`published: false`) Projects & Achievements Exposed by Slug
- **Where:** `src/app/projects/[slug]/page.tsx` (calls `serverDataService.getProjectBySlug(slug)` -> `getProjects(false)`) and `src/app/achievements/[slug]/page.tsx` (calls `getAchievementBySlug(slug)` -> `getAchievements(false)`).
- **Issue:** Unpublished drafts are accessible publicly if someone knows or guesses the slug.
- **Fix:** Filter `published !== false` on public `[slug]` detail pages (or only allow unpublished previews when `verifyAdminSession()` is valid).

### 5. MEDIUM — Hardcoded Firebase Client Config Fallbacks in Source
- **Where:** `src/lib/firebase/client.ts` (lines 5–12) and `src/lib/firebase/admin.ts` (lines 17, 41).
- **Issue:** Production `apiKey`, `projectId`, `databaseURL`, and `appId` are hardcoded as fallback strings in source code. While Firebase client config is public by design, hardcoded fallbacks risk writing to production during local testing if `.env.local` is missing.
- **Fix:** Remove hardcoded fallback literals and validate required env vars explicitly.

### 6. MEDIUM — Unvalidated `externalUrl` & Overly Broad `next.config.mjs` Image Remote Pattern
- **Where:** `src/lib/utils/urlResolver.ts` (line 17) and `next.config.mjs` (lines 5–10).
- **Issue:**
  - `next.config.mjs` allows `hostname: '**'` for HTTPS image optimization, enabling Next.js `/_next/image` to proxy arbitrary external HTTPS URLs. Restrict to your specific trusted hostnames.
  - `urlResolver.ts` returns `item.externalUrl` verbatim without validating protocol (`https://` / `http://`), which could allow `javascript:` URIs if malformed data enters RTDB.

### 7. MEDIUM — Media Upload Validation & Serving Headers
- **Where:** `src/app/api/admin/media/upload/route.ts` and `src/app/api/media/[id]/route.ts`.
- **Issue:**
  - Upload validates `file.type` (client-supplied MIME header) rather than inspecting magic bytes (e.g., `%PDF`, JPEG/PNG/WebP/AVIF signatures).
  - `/api/media/[id]` does not send `X-Content-Type-Options: nosniff`.
  - Range header parsing (`start`, `end`) should reject `NaN` or negative `start`/`end` (`start < 0 || start > end`).

### 8. MEDIUM — Logout & Session Revocation + No Rate Limiting
- **Where:** `src/app/api/auth/logout/route.ts`, `src/app/admin/page.tsx`, `src/app/api/auth/session/route.ts`, `src/app/contact/page.tsx`.
- **Issues:**
  - `POST /api/auth/logout` clears the cookie without cookie flags (`httpOnly`, `sameSite`, `secure`) and does not call `adminAuth.revokeRefreshTokens(uid)`. Also `admin/page.tsx` `handleLogout()` doesn't call `logoutAdminClient()`.
  - `POST /api/auth/session` has no rate limiting against token/credential brute-force attempts.
  - `/contact` uses browser-side EmailJS (`NEXT_PUBLIC_EMAILJS_*` is public); enable EmailJS domain restrictions and CAPTCHA/reCAPTCHA in EmailJS settings or move mail sending server-side.

### 9. LOW — Missing Security Headers & SEO/Sitemap Consistency
- **Where:** `next.config.mjs`, `src/app/sitemap.ts`, `src/app/admin/*`.
- **Issues:**
  - No `headers()` in `next.config.mjs` for `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, or `Content-Security-Policy`.
  - `src/app/sitemap.ts` uses client `dataService` instead of `serverDataService` (making SSR sitemap reads bypass Firebase Admin SDK).
  - `AdminSystemStatusPage` (`src/app/admin/system/page.tsx`) uses browser `confirm()` for force re-seed, and `seedRealtimeDatabaseData(true)` overwrites all CMS edits with `seedData.ts`.

---

## 8. Recommended Upgrade Plan Before Modifying Your Portfolio

When you are ready to update, add, and modify the complete portfolio, follow this sequence:

1. **Fix Security & Persistence First (Foundation):**
   - Lock down `authServer.ts` & `/api/auth/session` so `FIREBASE_ADMIN_UID` is strictly mandatory (fail-closed).
   - Add server-side auth protection (`src/app/admin/(protected)/layout.tsx` or `middleware.ts`) so `/admin` pages require a valid session cookie.
   - Switch `/api/admin/profile`, `/api/admin/journey`, and a new `/api/admin/homepage` route to use `adminRtdb` (Firebase Admin SDK), and update `/admin` and `/admin/homepage` to call those APIs.
   - Enforce `published !== false` on public `[slug]` routes and add `X-Content-Type-Options: nosniff` + magic-byte checks on `/api/media/*`.
   - Restrict `next.config.mjs` `images.remotePatterns` and add security headers.
2. **Complete CMS CRUD Coverage:**
   - Wire "Add New Project", "Add Achievement", "Add/Edit/Delete Milestone" in `/admin`.
   - Add Admin CMS editors for **Skills**, **Intellectual Property (`ip-1`, `ip-2`, ...)**, **Testimonials**, **Social Links**, **Resume PDF upload**, and **Homepage Hero/About/Today/Future copy**.
   - Finish missing tabs (`role`, `hardware-ai`, `seo`, `liveDemoUrl`, `githubUrl`, `team`, `myContribution`) in `/admin/projects/[id]/edit` and add cover image upload in `/admin/achievements/[id]/edit`.
   - Build `/intellectual-property` or `/intellectual-property/[slug]` (since `urlResolver.ts` already targets it).
3. **Wire Hardcoded Components to Live CMS Data:**
   - Connect `MilestoneJourneyTimeline.tsx` to its `experience` prop, `PatentMoment.tsx` to `intellectualProperty` records, `AboutSection.tsx` & `HeroStorySection.tsx` & `TodaySection.tsx` to `profile` / CMS config, and `llms.txt` to `skills` & `intellectualProperty`.
4. **Replace Placeholder Content & Missing Assets:**
   - Replace `https://github.com` project URLs with exact repo links.
   - Replace `isPlaceholder: true` testimonials with real endorsements (or hide when unpublished).
   - Upload real project covers, achievement photos, and certificates via the Admin CMS (MongoDB GridFS) or place optimized `.webp`/`.jpg` assets in `public/images/`.
   - Update `seedData.ts` so your baseline matches your latest 2026–2027 resume, projects, IP records, and achievements.
