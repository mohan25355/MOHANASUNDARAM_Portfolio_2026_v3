import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isValidEntityId, sanitizeString } from '@/lib/auth/validation';
import { paginateList } from '@/lib/utils/pagination';

export const runtime = 'nodejs';

const ALLOWED_TYPES = new Set(['Work', 'Internship', 'Education', 'Hackathon']);

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  let experience = await serverDataService.getExperience();
  if (type) {
    experience = experience.filter((e) => e.type === type);
  }
  const paged = paginateList(experience, request.url);
  return noStoreJson({ success: true, experience: paged.items, pagination: paged.pagination });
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

    const itemData = await request.json().catch(() => null);
    if (!itemData || typeof itemData !== 'object' || !isValidEntityId((itemData as any).id)) {
      return noStoreJson({ error: 'Invalid experience data or ID' }, { status: 400 });
    }

    const role = sanitizeString((itemData as any).role, 200);
    const organization = sanitizeString((itemData as any).organization, 200);
    const year = sanitizeString((itemData as any).year, 50);
    if (!role || !organization || !year) {
      return noStoreJson({ error: 'Role, organization, and year are required' }, { status: 400 });
    }

    const type = ALLOWED_TYPES.has((itemData as any).type) ? (itemData as any).type : 'Work';
    const col = await getReadyCollection(COLLECTIONS.EXPERIENCES);
    const existing = await col.findOne({ id: (itemData as any).id });
    const now = new Date().toISOString();

    const saved = {
      id: (itemData as any).id,
      role,
      organization,
      year,
      type,
      location: sanitizeString((itemData as any).location, 150),
      description: sanitizeString((itemData as any).description, 2000),
      technologies: Array.isArray((itemData as any).technologies)
        ? (itemData as any).technologies.map((t: unknown) => sanitizeString(t, 60)).filter(Boolean)
        : [],
      achievements: Array.isArray((itemData as any).achievements)
        ? (itemData as any).achievements.map((a: unknown) => sanitizeString(a, 300)).filter(Boolean)
        : [],
      sortOrder: Number.isFinite(Number((itemData as any).sortOrder))
        ? Number((itemData as any).sortOrder)
        : 1,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await col.updateOne({ id: saved.id }, { $set: saved }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');

    return noStoreJson({ success: true, experience: saved });
  } catch (err) {
    console.error('[Admin Journey API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!isValidEntityId(id)) {
      return noStoreJson({ error: 'Valid experience ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.EXPERIENCES);
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return noStoreJson({ error: 'Experience item not found' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');

    return noStoreJson({ success: true });
  } catch (err) {
    console.error('[Admin Journey Delete Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
