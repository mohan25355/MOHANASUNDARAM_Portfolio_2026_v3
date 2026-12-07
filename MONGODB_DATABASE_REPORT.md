# MongoDB Atlas Database Report

**Project:** MOHANASUNDARAM_Portfolio_2026_v3  
**Database Engine:** MongoDB Atlas (`mongodb` v7.5.0 driver, GridFS bucket `portfolioMedia`)  
**Default Database Name:** `portfolio` (via `MONGODB_DB`, connection via server-only `MONGODB_URI`)

---

## 1. Connection Architecture (`src/lib/mongodb/client.ts`)

- Enforces `'server-only'` boundary; never exposed to client components or `NEXT_PUBLIC_*` environment variables.
- Uses a reusable `global._mongoClientPromise` singleton across Next.js development HMR and warm Vercel Serverless Functions.
- Serverless-safe pooling and timeout configuration:
  - `maxPoolSize: 10`, `minPoolSize: 0`
  - `serverSelectionTimeoutMS: 5000`
  - `connectTimeoutMS: 5000`
  - `socketTimeoutMS: 20000`
- Strips accidental wrapping quotes from `MONGODB_URI` / `MONGODB_DB` and clears `global._mongoClientPromise` on rejected connection promises so subsequent requests recover automatically instead of poisoning warm serverless containers.

---

## 2. Schema, Collections & Indexes (`src/lib/mongodb/collections.ts`)

All 13 application collections (`COLLECTIONS`) and GridFS storage live under `portfolio`:

| Collection | Key Schema Purpose | Indexes Created (`ensureMongoIndexes`) |
|---|---|---|
| `admins` | Authorized portfolio owner records (`uid`, `email`, `role`, `active`, `lastLoginAt`) | `uid` (unique, sparse), `email` (unique), `active + role` |
| `admin_sessions` | Revocable server-side sessions (`sidHash`, `uid`, `email`, `expiresAt`, `revokedAt`) | `sidHash` (unique), `expiresAt` (TTL `expireAfterSeconds: 0`), `uid + revokedAt` |
| `auth_rate_limits` | Persistent brute-force protection for auth and contact endpoints (`key`, `count`, `windowStart`, `lockedUntil`, `expiresAt`) | `key` (unique), `expiresAt` (TTL `expireAfterSeconds: 0`) |
| `site_settings` | Document `_id: 'profile'`, `_id: 'homepage_sections'`, `_id: 'site_config'` | Primary `_id` lookup |
| `projects` | Case studies, architecture breakdowns, GridFS image IDs | `id` (unique), `slug` (unique), `published + sortOrder`, `showOnHomepage + homepageOrder` |
| `achievements` | Hackathons, awards, certificates, GridFS cover/certificate IDs | `id` (unique), `slug` (unique), `published + sortOrder`, `category + sortOrder` |
| `intellectual_property` | Patents and registered designs | `id` (unique), `slug` (unique), `published + sortOrder` |
| `experiences` | Journey timeline milestones (`Work`, `Internship`, `Education`, `Hackathon`) | `id` (unique), `sortOrder`, `type + sortOrder` |
| `skills` | Skills matrix categories | `id` (unique), `number` |
| `testimonials` | Endorsements and quotes (`published`, `isPlaceholder`) | `id` (unique), `published` |
| `social_links` | Ordered social links | `id` (unique), `visible + sortOrder` |
| `contact_messages` | Visitor contact inquiries from `POST /api/contact` (`name`, `email`, `subject`, `message`, `read`, `createdAt`) | `id` (unique), `createdAt: -1`, `read + createdAt: -1` |
| `schema_migrations` | Idempotent schema marker (`v1_initial_portfolio_schema`) | `version` (unique) |
| GridFS (`portfolioMedia`) | Uploaded covers, certificates, portraits, documents (`portfolioMedia.files`, `portfolioMedia.chunks`) | Built-in GridFS indexes |

---

## 3. Idempotent Initialization & Migration (`src/lib/mongodb/collections.ts`, `src/lib/services/seed.service.ts`)

- `ensureMongoDatabaseReady()` runs idempotently once per process (`initPromise`) to:
  1. Ensure all indexes exist (`ensureMongoIndexes`).
  2. Check `schema_migrations` for `v1_initial_portfolio_schema`.
  3. Insert defaults via `$setOnInsert` / empty-collection checks (`seedIfCollectionEmpty`) without ever overwriting existing production data.
- `seedMongoDatabaseData(forceOverwrite)` in `src/lib/services/seed.service.ts` supports:
  - Safe non-destructive initialization (`force: false`).
  - Optional one-time import from legacy Firebase RTDB (`adminRtdb`) when `FIREBASE_DATABASE_URL` is provided.
  - Explicit destructive reset ONLY when requested by an authenticated admin with `{ force: true }` + CSRF validation.

---

## 4. Data Access & Media Services

- **Public SSR Reads (`src/lib/services/serverDataService.ts`)**: Reads directly from MongoDB (`_id` stripped via projection, `cache('no-store')` semantics with clean ISR path revalidation on admin mutations) and falls back gracefully to `seedData.ts` defaults if `MONGODB_URI` is unconfigured during static build/first deploy.
- **Public Client Profile (`src/lib/services/dataService.ts`, `src/app/api/public/profile/route.ts`)**: Calls `/api/public/profile` (`GET`) rather than connecting to Firebase RTDB from browser JavaScript.
- **Media Upload, Streaming & Safe Reference Cleanup (`src/app/api/admin/media/upload/route.ts`, `src/app/api/media/[id]/route.ts`, `src/lib/services/mediaReference.service.ts`, `src/lib/services/deletion.service.ts`)**:
  - Validates MIME type, file size limits (8 MB images, 15 MB PDFs), and binary magic bytes (`verifyFileMagicBytes`).
  - Streams media via GridFS with `ObjectId.isValid` checks, HTTP `Range` (`206 Partial Content`), `X-Content-Type-Options: nosniff`, and immutable caching.
  - Checks cross-collection MongoDB media references (`findMediaReferences`) before deleting unreferenced GridFS files on entity or replacement deletion.

---

## 5. Verification Status (Local Integration Suite)

Tested locally against an isolated `mongod` 8.3 server (`portfolio_test` database):
- Index creation (`projects.slug` unique, `admin_sessions.expiresAt` TTL `expireAfterSeconds: 0`) verified.
- `schema_migrations` (`v1_initial_portfolio_schema`) and idempotent `{ force: false }` seeding verified.
- Full CRUD round-trips verified across `/api/admin/projects` (including `409 SLUG_CONFLICT`), `/api/admin/journey`, `/api/admin/skills`, `/api/admin/testimonials`, `/api/admin/profile`, `/api/contact` -> `/api/admin/messages`, and GridFS upload + magic-byte rejection + `Range: bytes=0-7` `206` streaming + delete.
- Live Atlas connectivity (`MONGODB_URI` on Vercel) remains to be verified in the live Vercel deployment environment after setting production environment variables.
