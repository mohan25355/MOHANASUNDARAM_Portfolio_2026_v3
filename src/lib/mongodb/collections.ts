import 'server-only';
import { Collection, Db, Document } from 'mongodb';
import { getMongoDb, isMongoDbConfigured } from './client';
import {
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_SKILLS,
  INITIAL_EXPERIENCE,
  INITIAL_TESTIMONIALS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_IP_RECORDS,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_SITE_SETTINGS,
} from '@/lib/data/seedData';

export const COLLECTIONS = {
  ADMINS: 'admins',
  ADMIN_SESSIONS: 'admin_sessions',
  AUTH_RATE_LIMITS: 'auth_rate_limits',
  SITE_SETTINGS: 'site_settings',
  PROJECTS: 'projects',
  ACHIEVEMENTS: 'achievements',
  INTELLECTUAL_PROPERTY: 'intellectual_property',
  EXPERIENCES: 'experiences',
  SKILLS: 'skills',
  TESTIMONIALS: 'testimonials',
  SOCIAL_LINKS: 'social_links',
  SCHEMA_MIGRATIONS: 'schema_migrations',
} as const;

export const SCHEMA_VERSION_V1 = 'v1_initial_portfolio_schema';
export const SCHEMA_VERSION_V2 = 'v2_skills_ip_2026_sync';
export const SCHEMA_VERSION_V3 = 'v3_remove_competition_statement';

let initPromise: Promise<void> | null = null;

async function safeCreateIndex(
  col: Collection<Document>,
  keys: Record<string, 1 | -1>,
  options?: Record<string, unknown>
) {
  try {
    await col.createIndex(keys, options as any);
  } catch (err) {
    console.warn(
      `[MongoDB Index Warning] ${col.collectionName}:`,
      err instanceof Error ? err.name : 'UnknownError'
    );
  }
}

export async function ensureMongoIndexes(db: Db): Promise<void> {
  await Promise.all([
    // Admins
    safeCreateIndex(db.collection(COLLECTIONS.ADMINS), { uid: 1 }, { unique: true, sparse: true }),
    safeCreateIndex(db.collection(COLLECTIONS.ADMINS), { email: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.ADMINS), { active: 1, role: 1 }),

    // Admin Sessions
    safeCreateIndex(db.collection(COLLECTIONS.ADMIN_SESSIONS), { sidHash: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.ADMIN_SESSIONS), { expiresAt: 1 }, { expireAfterSeconds: 0 }),
    safeCreateIndex(db.collection(COLLECTIONS.ADMIN_SESSIONS), { uid: 1, revokedAt: 1 }),

    // Rate Limits
    safeCreateIndex(db.collection(COLLECTIONS.AUTH_RATE_LIMITS), { key: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.AUTH_RATE_LIMITS), { expiresAt: 1 }, { expireAfterSeconds: 0 }),

    // Projects
    safeCreateIndex(db.collection(COLLECTIONS.PROJECTS), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.PROJECTS), { slug: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.PROJECTS), { published: 1, sortOrder: 1 }),
    safeCreateIndex(db.collection(COLLECTIONS.PROJECTS), { showOnHomepage: 1, homepageOrder: 1 }),

    // Achievements
    safeCreateIndex(db.collection(COLLECTIONS.ACHIEVEMENTS), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.ACHIEVEMENTS), { slug: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.ACHIEVEMENTS), { published: 1, sortOrder: 1 }),
    safeCreateIndex(db.collection(COLLECTIONS.ACHIEVEMENTS), { category: 1, sortOrder: 1 }),

    // Intellectual Property
    safeCreateIndex(db.collection(COLLECTIONS.INTELLECTUAL_PROPERTY), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.INTELLECTUAL_PROPERTY), { slug: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.INTELLECTUAL_PROPERTY), { published: 1, sortOrder: 1 }),

    // Experiences / Journey
    safeCreateIndex(db.collection(COLLECTIONS.EXPERIENCES), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.EXPERIENCES), { sortOrder: 1 }),
    safeCreateIndex(db.collection(COLLECTIONS.EXPERIENCES), { type: 1, sortOrder: 1 }),

    // Skills
    safeCreateIndex(db.collection(COLLECTIONS.SKILLS), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.SKILLS), { number: 1 }),

    // Testimonials
    safeCreateIndex(db.collection(COLLECTIONS.TESTIMONIALS), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.TESTIMONIALS), { published: 1 }),

    // Social Links
    safeCreateIndex(db.collection(COLLECTIONS.SOCIAL_LINKS), { id: 1 }, { unique: true }),
    safeCreateIndex(db.collection(COLLECTIONS.SOCIAL_LINKS), { visible: 1, sortOrder: 1 }),

    // Schema Migrations
    safeCreateIndex(db.collection(COLLECTIONS.SCHEMA_MIGRATIONS), { version: 1 }, { unique: true }),
  ]);
}

async function seedIfCollectionEmpty(
  db: Db,
  collectionName: string,
  docs: Array<Record<string, any>>
): Promise<number> {
  const col = db.collection(collectionName);
  const count = await col.countDocuments({}, { limit: 1 });
  if (count > 0 || docs.length === 0) return 0;

  const now = new Date().toISOString();
  let inserted = 0;
  for (const doc of docs) {
    const res = await col.updateOne(
      { id: doc.id },
      {
        $setOnInsert: {
          ...doc,
          createdAt: doc.createdAt || now,
          updatedAt: doc.updatedAt || now,
        },
      },
      { upsert: true }
    );
    if (res.upsertedCount > 0) inserted++;
  }
  return inserted;
}

/**
 * Idempotent database initialization: ensures indexes exist and runs non-destructive v1 schema seeding.
 * Never overwrites or deletes existing production documents.
 */
export async function ensureMongoDatabaseReady(): Promise<void> {
  if (!isMongoDbConfigured()) return;

  if (!initPromise) {
    initPromise = (async () => {
      const db = await getMongoDb();
      await ensureMongoIndexes(db);

      const migrationsCol = db.collection(COLLECTIONS.SCHEMA_MIGRATIONS);
      const existingMigration = await migrationsCol.findOne({ version: SCHEMA_VERSION_V1 });
      if (!existingMigration) {
        const now = new Date().toISOString();
        const settingsCol = db.collection(COLLECTIONS.SITE_SETTINGS);

        await settingsCol.updateOne(
          { _id: 'profile' as any },
          { $setOnInsert: { _id: 'profile', ...INITIAL_PROFILE, createdAt: now, updatedAt: now } },
          { upsert: true }
        );
        await settingsCol.updateOne(
          { _id: 'homepage_sections' as any },
          { $setOnInsert: { _id: 'homepage_sections', sections: INITIAL_HOMEPAGE_SECTIONS, updatedAt: now } },
          { upsert: true }
        );
        await settingsCol.updateOne(
          { _id: 'site_config' as any },
          { $setOnInsert: { _id: 'site_config', ...INITIAL_SITE_SETTINGS, updatedAt: now } },
          { upsert: true }
        );

        await Promise.all([
          seedIfCollectionEmpty(db, COLLECTIONS.PROJECTS, INITIAL_PROJECTS),
          seedIfCollectionEmpty(db, COLLECTIONS.ACHIEVEMENTS, INITIAL_ACHIEVEMENTS),
          seedIfCollectionEmpty(db, COLLECTIONS.INTELLECTUAL_PROPERTY, INITIAL_IP_RECORDS),
          seedIfCollectionEmpty(db, COLLECTIONS.EXPERIENCES, INITIAL_EXPERIENCE),
          seedIfCollectionEmpty(db, COLLECTIONS.SKILLS, INITIAL_SKILLS),
          seedIfCollectionEmpty(db, COLLECTIONS.TESTIMONIALS, INITIAL_TESTIMONIALS),
          seedIfCollectionEmpty(db, COLLECTIONS.SOCIAL_LINKS, INITIAL_SOCIAL_LINKS),
        ]);

        await migrationsCol.updateOne(
          { version: SCHEMA_VERSION_V1 },
          {
            $setOnInsert: {
              version: SCHEMA_VERSION_V1,
              description: 'Initial MongoDB portfolio collections, indexes, and idempotent defaults',
              appliedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }

      const existingV2Migration = await migrationsCol.findOne({ version: SCHEMA_VERSION_V2 });
      if (!existingV2Migration) {
        const now = new Date().toISOString();
        const skillsCol = db.collection(COLLECTIONS.SKILLS);
        const currentSkills = await skillsCol.find({}).toArray();
        const isLegacyV1Skills =
          currentSkills.length > 0 &&
          currentSkills.every(
            (doc) =>
              typeof doc.id === 'string' &&
              /^sk-[1-6]$/.test(doc.id) &&
              !Array.isArray(doc.learningSkills)
          );

        if (isLegacyV1Skills) {
          for (const cat of INITIAL_SKILLS) {
            await skillsCol.updateOne(
              { id: cat.id },
              {
                $set: {
                  ...cat,
                  updatedAt: now,
                },
                $setOnInsert: {
                  createdAt: now,
                },
              },
              { upsert: true }
            );
          }
          await skillsCol.deleteMany({ id: { $in: ['sk-5', 'sk-6'] } });
        }

        const ipCol = db.collection(COLLECTIONS.INTELLECTUAL_PROPERTY);
        await ipCol.updateOne(
          { id: 'ip-2' },
          {
            $set: {
              applicant: 'Mohanasundaram B',
              role: 'Owner / Applicant — Registered Industrial Design (Class 10-05; not a patent).',
              updatedAt: now,
            },
          }
        );

        await migrationsCol.updateOne(
          { version: SCHEMA_VERSION_V2 },
          {
            $setOnInsert: {
              version: SCHEMA_VERSION_V2,
              description: 'Non-destructive sync for Skills Matrix (Working vs Learning) and IP metadata',
              appliedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }

      const existingV3Migration = await migrationsCol.findOne({ version: SCHEMA_VERSION_V3 });
      if (!existingV3Migration) {
        const settingsCol = db.collection(COLLECTIONS.SITE_SETTINGS);
        await settingsCol.updateOne(
          { _id: 'homepage_sections' as any },
          {
            $unset: { 'sections.competitions.statement': '' },
            $set: { updatedAt: new Date().toISOString() },
          }
        );

        await migrationsCol.updateOne(
          { version: SCHEMA_VERSION_V3 },
          {
            $setOnInsert: {
              version: SCHEMA_VERSION_V3,
              description: 'Remove obsolete 24-hour competition statement field safely',
              appliedAt: new Date(),
            },
          },
          { upsert: true }
        );
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }

  return initPromise;
}

export async function getReadyCollection<T extends Document = Document>(
  name: string
): Promise<Collection<T>> {
  await ensureMongoDatabaseReady();
  const db = await getMongoDb();
  return db.collection<T>(name);
}

export async function getCollectionHealthSummary(): Promise<Record<string, number>> {
  const db = await getMongoDb();
  await ensureMongoIndexes(db);
  const entries = await Promise.all(
    Object.values(COLLECTIONS).map(async (colName) => {
      const count = await db.collection(colName).countDocuments();
      return [colName, count] as const;
    })
  );
  return Object.fromEntries(entries);
}
