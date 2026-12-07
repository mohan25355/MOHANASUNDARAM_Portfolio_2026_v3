import 'server-only';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import {
  COLLECTIONS,
  ensureMongoIndexes,
  SCHEMA_VERSION_V1,
} from '@/lib/mongodb/collections';
import { adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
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

export interface SeedResult {
  success: boolean;
  message: string;
  created?: number;
  preserved?: number;
  importedFromRtdb?: number;
}

/**
 * Idempotent MongoDB Atlas database seeder & optional non-destructive RTDB importer.
 * Never overwrites existing documents unless forceOverwrite=true is explicitly passed.
 */
export const seedMongoDatabaseData = async (forceOverwrite = false): Promise<SeedResult> => {
  if (!isMongoDbConfigured()) {
    return {
      success: false,
      message: 'MONGODB_CONFIG_MISSING: MONGODB_URI is not configured on the server.',
    };
  }

  let createdCount = 0;
  let preservedCount = 0;
  let importedFromRtdb = 0;

  try {
    const db = await getMongoDb();
    await ensureMongoIndexes(db);
    const now = new Date().toISOString();

    const upsertDoc = async (
      collectionName: string,
      filter: Record<string, any>,
      data: Record<string, any>,
      fromRtdb = false
    ) => {
      const col = db.collection(collectionName);
      const existing = await col.findOne(filter);
      if (!existing || forceOverwrite) {
        await col.updateOne(
          filter,
          {
            $set: {
              ...data,
              createdAt: existing?.createdAt || data.createdAt || now,
              updatedAt: now,
            },
          },
          { upsert: true }
        );
        createdCount++;
        if (fromRtdb) importedFromRtdb++;
      } else {
        preservedCount++;
      }
    };

    // Optional non-destructive import from Firebase RTDB if configured
    let rtdbProfile: any = null;
    let rtdbSections: any = null;
    let rtdbProjects: any[] = [];
    let rtdbAchievements: any[] = [];
    let rtdbIP: any[] = [];
    let rtdbJourney: any[] = [];
    let rtdbSkills: any[] = [];
    let rtdbTestimonials: any[] = [];
    let rtdbSocials: any[] = [];

    if (adminRtdb && isFirebaseAdminConfigured()) {
      try {
        const [pSnap, sSnap, projSnap, achSnap, ipSnap, jSnap, skSnap, tSnap, socSnap] =
          await Promise.all([
            adminRtdb.ref('site/profile').get(),
            adminRtdb.ref('site/homepageSections').get(),
            adminRtdb.ref('projects').get(),
            adminRtdb.ref('achievements').get(),
            adminRtdb.ref('intellectualProperty').get(),
            adminRtdb.ref('journey').get(),
            adminRtdb.ref('skillCategories').get(),
            adminRtdb.ref('testimonials').get(),
            adminRtdb.ref('socialLinks').get(),
          ]);

        if (pSnap.exists()) rtdbProfile = pSnap.val();
        if (sSnap.exists()) rtdbSections = sSnap.val();
        if (projSnap.exists()) {
          rtdbProjects = Object.entries(projSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (achSnap.exists()) {
          rtdbAchievements = Object.entries(achSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (ipSnap.exists()) {
          rtdbIP = Object.entries(ipSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (jSnap.exists()) {
          rtdbJourney = Object.entries(jSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (skSnap.exists()) {
          rtdbSkills = Object.entries(skSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (tSnap.exists()) {
          rtdbTestimonials = Object.entries(tSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
        if (socSnap.exists()) {
          rtdbSocials = Object.entries(socSnap.val()).map(([id, v]: [string, any]) => ({ ...v, id }));
        }
      } catch (rtdbErr) {
        console.warn(
          '[Seed] Optional RTDB read skipped:',
          rtdbErr instanceof Error ? rtdbErr.name : 'UnknownError'
        );
      }
    }

    await upsertDoc(
      COLLECTIONS.SITE_SETTINGS,
      { _id: 'profile' },
      { _id: 'profile', ...(rtdbProfile || INITIAL_PROFILE) },
      Boolean(rtdbProfile)
    );
    await upsertDoc(
      COLLECTIONS.SITE_SETTINGS,
      { _id: 'homepage_sections' },
      { _id: 'homepage_sections', sections: rtdbSections || INITIAL_HOMEPAGE_SECTIONS },
      Boolean(rtdbSections)
    );
    await upsertDoc(
      COLLECTIONS.SITE_SETTINGS,
      { _id: 'site_config' },
      { _id: 'site_config', ...INITIAL_SITE_SETTINGS },
      false
    );

    const projectSource = rtdbProjects.length > 0 ? rtdbProjects : INITIAL_PROJECTS;
    for (const proj of projectSource) {
      await upsertDoc(COLLECTIONS.PROJECTS, { id: proj.id }, proj, rtdbProjects.length > 0);
    }

    const achSource = rtdbAchievements.length > 0 ? rtdbAchievements : INITIAL_ACHIEVEMENTS;
    for (const ach of achSource) {
      await upsertDoc(COLLECTIONS.ACHIEVEMENTS, { id: ach.id }, ach, rtdbAchievements.length > 0);
    }

    const ipSource = rtdbIP.length > 0 ? rtdbIP : INITIAL_IP_RECORDS;
    for (const ip of ipSource) {
      await upsertDoc(COLLECTIONS.INTELLECTUAL_PROPERTY, { id: ip.id }, ip, rtdbIP.length > 0);
    }

    const expSource = rtdbJourney.length > 0 ? rtdbJourney : INITIAL_EXPERIENCE;
    for (const exp of expSource) {
      await upsertDoc(COLLECTIONS.EXPERIENCES, { id: exp.id }, exp, rtdbJourney.length > 0);
    }

    const skillSource = rtdbSkills.length > 0 ? rtdbSkills : INITIAL_SKILLS;
    for (const cat of skillSource) {
      await upsertDoc(COLLECTIONS.SKILLS, { id: cat.id }, cat, rtdbSkills.length > 0);
    }

    const testSource = rtdbTestimonials.length > 0 ? rtdbTestimonials : INITIAL_TESTIMONIALS;
    for (const test of testSource) {
      await upsertDoc(COLLECTIONS.TESTIMONIALS, { id: test.id }, test, rtdbTestimonials.length > 0);
    }

    const socSource = rtdbSocials.length > 0 ? rtdbSocials : INITIAL_SOCIAL_LINKS;
    for (const soc of socSource) {
      await upsertDoc(COLLECTIONS.SOCIAL_LINKS, { id: soc.id }, soc, rtdbSocials.length > 0);
    }

    await db.collection(COLLECTIONS.SCHEMA_MIGRATIONS).updateOne(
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

    return {
      success: true,
      created: createdCount,
      preserved: preservedCount,
      importedFromRtdb,
      message: `MongoDB initialized successfully. ${createdCount} records created/updated, ${preservedCount} existing records preserved.`,
    };
  } catch (error: any) {
    console.error('[Seed MongoDB Service Error]:', error instanceof Error ? error.name : 'UnknownError');
    return {
      success: false,
      message: 'Failed to seed MongoDB database.',
    };
  }
};
