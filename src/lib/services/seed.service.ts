import 'server-only';
import { adminRtdb } from '@/lib/firebase/admin';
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
} from '@/lib/data/seedData';

export interface SeedResult {
  success: boolean;
  message: string;
  created?: number;
  preserved?: number;
}

export const seedRealtimeDatabaseData = async (forceOverwrite = false): Promise<SeedResult> => {
  if (!adminRtdb) {
    return {
      success: false,
      message: 'ADMIN_DATABASE_CONFIG_MISSING: Firebase Admin SDK is not initialized on the server.',
    };
  }

  const db = adminRtdb;
  let createdCount = 0;
  let preservedCount = 0;

  try {
    // Helper function to safely seed a node idempotently
    const seedNodeIfMissing = async (path: string, initialData: any) => {
      const snap = await db.ref(path).get();
      if (!snap.exists() || forceOverwrite) {
        await db.ref(path).set({
          ...initialData,
          createdAt: initialData.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        createdCount++;
      } else {
        preservedCount++;
      }
    };

    // 1. Seed Profile
    await seedNodeIfMissing('site/profile', INITIAL_PROFILE);

    // 2. Seed Projects
    for (const proj of INITIAL_PROJECTS) {
      await seedNodeIfMissing(`projects/${proj.id}`, proj);
    }

    // 3. Seed Achievements
    for (const ach of INITIAL_ACHIEVEMENTS) {
      await seedNodeIfMissing(`achievements/${ach.id}`, ach);
    }

    // 4. Seed IP Records
    for (const ip of INITIAL_IP_RECORDS) {
      await seedNodeIfMissing(`intellectualProperty/${ip.id}`, ip);
    }

    // 5. Seed Journey Timeline / Experiences
    for (const exp of INITIAL_EXPERIENCE) {
      await seedNodeIfMissing(`journey/${exp.id}`, exp);
    }

    // 6. Seed Skill Categories
    for (const cat of INITIAL_SKILLS) {
      await seedNodeIfMissing(`skillCategories/${cat.id}`, cat);
    }

    // 7. Seed Testimonials
    for (const test of INITIAL_TESTIMONIALS) {
      await seedNodeIfMissing(`testimonials/${test.id}`, test);
    }

    // 8. Seed Social Links
    for (const soc of INITIAL_SOCIAL_LINKS) {
      await seedNodeIfMissing(`socialLinks/${soc.id}`, soc);
    }

    // 9. Seed Homepage Section Text Settings
    for (const [key, section] of Object.entries(INITIAL_HOMEPAGE_SECTIONS)) {
      await seedNodeIfMissing(`site/homepageSections/${key}`, section);
    }

    return {
      success: true,
      created: createdCount,
      preserved: preservedCount,
      message: `Database initialized successfully. ${createdCount} records created, ${preservedCount} existing records preserved.`,
    };
  } catch (error: any) {
    console.error('[Seed RTDB Admin Service Error]:', error);
    return {
      success: false,
      message: `Failed to seed Realtime Database: ${error?.message || error}`,
    };
  }
};
