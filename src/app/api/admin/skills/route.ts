import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isValidEntityId, sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const skills = await serverDataService.getSkillCategories();
  return noStoreJson({ success: true, skills });
}

export async function POST(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson({ error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' }, { status: 503 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || !isValidEntityId((body as any).id)) {
      return noStoreJson({ error: 'Invalid skill category ID' }, { status: 400 });
    }

    const categoryName = sanitizeString((body as any).categoryName, 100);
    const number = sanitizeString((body as any).number, 10) || '01';
    if (!categoryName) {
      return noStoreJson({ error: 'Category name is required' }, { status: 400 });
    }

    const rawWorking = Array.isArray((body as any).workingSkills)
      ? (body as any).workingSkills.map((s: unknown) => sanitizeString(s, 80)).filter(Boolean)
      : null;
    const rawLearning = Array.isArray((body as any).learningSkills)
      ? (body as any).learningSkills.map((s: unknown) => sanitizeString(s, 80)).filter(Boolean)
      : null;
    const rawSkills = Array.isArray((body as any).skills)
      ? (body as any).skills.map((s: unknown) => sanitizeString(s, 80)).filter(Boolean)
      : [];

    const workingSkills = rawWorking !== null ? rawWorking : rawSkills;
    const learningSkills = rawLearning !== null ? rawLearning : [];
    const skills = Array.from(new Set([...workingSkills, ...learningSkills, ...rawSkills]));
    if (skills.length === 0) {
      return noStoreJson({ error: 'At least one skill is required.' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.SKILLS);
    const existing = await col.findOne({ id: (body as any).id });
    const now = new Date().toISOString();

    const saved = {
      id: (body as any).id,
      number,
      categoryName,
      skills,
      workingSkills,
      learningSkills,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await col.updateOne({ id: saved.id }, { $set: saved }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true, skillCategory: saved });
  } catch (err) {
    console.error('[Admin Skills API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson({ error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' }, { status: 503 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!isValidEntityId(id)) {
      return noStoreJson({ error: 'Valid skill category ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.SKILLS);
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return noStoreJson({ error: 'Skill category not found' }, { status: 404 });
    }

    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
