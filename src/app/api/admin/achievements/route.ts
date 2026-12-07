import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { serverDataService } from '@/lib/services/serverDataService';
import { isValidEntityId, isSafeHttpOrRelativeUrl, sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const achievements = await serverDataService.getAchievements(false);
  return noStoreJson({ success: true, achievements });
}

export async function POST(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!adminRtdb || !isFirebaseAdminConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: Firebase Admin RTDB is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const achievementData = (body as any)?.achievement || body;

    if (!achievementData || typeof achievementData !== 'object' || !isValidEntityId(achievementData.id)) {
      return noStoreJson({ error: 'Invalid achievement data or achievement ID' }, { status: 400 });
    }

    const title = sanitizeString(achievementData.title, 200);
    const slug = sanitizeString(achievementData.slug, 120);
    if (!title || !slug) {
      return noStoreJson({ error: 'Achievement title and slug are required' }, { status: 400 });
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

    const updated = {
      ...achievementData,
      title,
      slug,
      updatedAt: new Date().toISOString(),
    };

    await adminRtdb.ref(`achievements/${achievementData.id}`).set(updated);

    revalidatePath('/');
    revalidatePath('/achievements');
    revalidatePath(`/achievements/${updated.slug}`);
    revalidatePath('/sitemap.xml');

    return noStoreJson({ success: true, achievement: updated });
  } catch (error: any) {
    console.error('[Admin Save Achievement API Error]:', error?.message || 'Unknown error');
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
