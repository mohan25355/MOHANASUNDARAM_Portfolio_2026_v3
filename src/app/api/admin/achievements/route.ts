import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isValidEntityId, isValidSlug, isSafeHttpOrRelativeUrl, sanitizeString } from '@/lib/auth/validation';
import { paginateList } from '@/lib/utils/pagination';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  let achievements = await serverDataService.getAchievements(false);
  if (category) {
    achievements = achievements.filter((a) => a.category === category);
  }
  const paged = paginateList(achievements, request.url);
  return noStoreJson({ success: true, achievements: paged.items, pagination: paged.pagination });
}

export async function POST(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const achievementData = (body as any)?.achievement || body;

    if (!achievementData || typeof achievementData !== 'object' || !isValidEntityId(achievementData.id)) {
      return noStoreJson({ error: 'Invalid achievement data or achievement ID' }, { status: 400 });
    }

    const title = sanitizeString(achievementData.title, 200);
    const slug = sanitizeString(achievementData.slug, 120).toLowerCase();
    if (!title || !isValidSlug(slug)) {
      return noStoreJson({ error: 'Valid achievement title and URL slug are required' }, { status: 400 });
    }

    if (
      !isSafeHttpOrRelativeUrl(achievementData.certificateUrl) ||
      !isSafeHttpOrRelativeUrl(achievementData.credentialUrl) ||
      !isSafeHttpOrRelativeUrl(achievementData.coverImageUrl) ||
      !isSafeHttpOrRelativeUrl(achievementData.coverImage) ||
      !isSafeHttpOrRelativeUrl(achievementData.externalUrl)
    ) {
      return noStoreJson({ error: 'Invalid URL in achievement fields' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.ACHIEVEMENTS);
    const existing = await col.findOne({ id: achievementData.id });

    const slugOwner = await col.findOne({ slug, id: { $ne: achievementData.id } });
    if (slugOwner) {
      return noStoreJson({ error: 'SLUG_CONFLICT: Another achievement already uses this slug.' }, { status: 409 });
    }

    const now = new Date().toISOString();
    const { _id, ...cleanInput } = achievementData as Record<string, any>;
    const updated = {
      ...cleanInput,
      id: achievementData.id,
      title,
      slug,
      createdAt: existing?.createdAt || cleanInput.createdAt || now,
      updatedAt: now,
    };

    await col.updateOne({ id: updated.id }, { $set: updated }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/achievements');
    revalidatePath(`/achievements/${updated.slug}`);
    if (existing?.slug && existing.slug !== updated.slug) {
      revalidatePath(`/achievements/${existing.slug}`);
    }
    revalidatePath('/llms.txt');
    revalidatePath('/sitemap.xml');

    return noStoreJson({ success: true, achievement: updated });
  } catch (error: any) {
    console.error('[Admin Save Achievement API Error]:', error instanceof Error ? error.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!isValidEntityId(id)) {
      return noStoreJson({ error: 'INVALID_ENTITY_ID: Valid achievement ID required' }, { status: 400 });
    }

    const { deleteAchievementServer } = await import('@/lib/services/deletion.service');
    const result = await deleteAchievementServer(id);
    return noStoreJson(result);
  } catch (error: any) {
    const msg = error?.message || '';
    if (msg.startsWith('ACHIEVEMENT_NOT_FOUND')) {
      return noStoreJson({ error: msg }, { status: 404 });
    }
    if (msg.startsWith('DATABASE_ERROR')) {
      return noStoreJson({ error: msg }, { status: 503 });
    }
    return noStoreJson({ error: 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
