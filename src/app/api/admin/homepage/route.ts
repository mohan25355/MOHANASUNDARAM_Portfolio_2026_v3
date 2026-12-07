import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

const ALLOWED_SECTION_KEYS = new Set(['projects', 'competitions']);

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const sections = await serverDataService.getHomepageSections();
  return noStoreJson({ success: true, sections });
}

export async function PUT(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return noStoreJson({ error: 'INVALID_PAYLOAD: Expected JSON object.' }, { status: 400 });
    }

    const sectionKey = sanitizeString((body as any).sectionKey, 40);
    const config = (body as any).config;

    if (!ALLOWED_SECTION_KEYS.has(sectionKey) || !config || typeof config !== 'object') {
      return noStoreJson({ error: 'INVALID_SECTION_KEY: Invalid homepage section configuration.' }, { status: 400 });
    }

    const currentSections = await serverDataService.getHomepageSections();
    const current = currentSections[sectionKey] || { id: sectionKey, enabled: true };

    const updated = {
      ...current,
      id: sectionKey,
      enabled: typeof config.enabled === 'boolean' ? config.enabled : current.enabled,
      eyebrow: sanitizeString(config.eyebrow ?? current.eyebrow, 120),
      heading: sanitizeString(config.heading ?? current.heading, 300),
      statement: sanitizeString(config.statement ?? current.statement, 300),
      description: sanitizeString(config.description ?? current.description, 1500),
      featuredLabel: sanitizeString(config.featuredLabel ?? current.featuredLabel, 120),
      maxItems:
        Number.isFinite(Number(config.maxItems)) && Number(config.maxItems) > 0 && Number(config.maxItems) <= 50
          ? Number(config.maxItems)
          : current.maxItems,
      updatedAt: new Date().toISOString(),
    };

    const nextSections = { ...currentSections, [sectionKey]: updated };
    const col = await getReadyCollection(COLLECTIONS.SITE_SETTINGS);
    await col.updateOne(
      { _id: 'homepage_sections' as any },
      { $set: { _id: 'homepage_sections', sections: nextSections, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );

    revalidatePath('/');

    return noStoreJson({ success: true, section: updated });
  } catch (err) {
    console.error('[Admin Homepage API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
