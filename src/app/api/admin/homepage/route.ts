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

    const heading = sanitizeString(config.heading ?? current.heading, 300);
    const description = sanitizeString(config.description ?? current.description, 1500);
    const eyebrow = sanitizeString(config.eyebrow ?? current.eyebrow, 120);

    if (!heading || !description) {
      return noStoreJson(
        { error: 'VALIDATION_ERROR: Section heading and description are required.' },
        { status: 400 }
      );
    }

    const updated = {
      id: sectionKey,
      enabled: typeof config.enabled === 'boolean' ? config.enabled : current.enabled,
      eyebrow,
      heading,
      description,
      ...(sectionKey === 'projects'
        ? { featuredLabel: sanitizeString(config.featuredLabel ?? current.featuredLabel, 120) }
        : {}),
      ...(sectionKey === 'competitions'
        ? {
            maxItems:
              Number.isFinite(Number(config.maxItems)) &&
              Number(config.maxItems) > 0 &&
              Number(config.maxItems) <= 50
                ? Number(config.maxItems)
                : current.maxItems || 6,
          }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const now = new Date().toISOString();
    const col = await getReadyCollection(COLLECTIONS.SITE_SETTINGS);
    await col.updateOne(
      { _id: 'homepage_sections' as any },
      {
        $set: {
          [`sections.${sectionKey}`]: updated,
          updatedAt: now,
        },
        ...(sectionKey === 'competitions'
          ? { $unset: { 'sections.competitions.statement': '' } }
          : {}),
      },
      { upsert: true }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/');

    return noStoreJson({ success: true, section: updated });
  } catch (err) {
    console.error('[Admin Homepage API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
