import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isSafeHttpOrRelativeUrl, isValidEntityId, sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const testimonials = await serverDataService.getTestimonials(false);
  return noStoreJson({ success: true, testimonials });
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
      return noStoreJson({ error: 'Invalid testimonial ID' }, { status: 400 });
    }

    const quote = sanitizeString((body as any).quote, 1500);
    const authorName = sanitizeString((body as any).authorName, 120);
    const authorRole = sanitizeString((body as any).authorRole, 200);
    const authorImage = sanitizeString((body as any).authorImage, 300);

    if (!quote || !authorName) {
      return noStoreJson({ error: 'Quote and author name are required' }, { status: 400 });
    }
    if (!isSafeHttpOrRelativeUrl(authorImage)) {
      return noStoreJson({ error: 'Invalid author image URL' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.TESTIMONIALS);
    const existing = await col.findOne({ id: (body as any).id });
    const now = new Date().toISOString();

    const saved = {
      id: (body as any).id,
      quote,
      authorName,
      authorRole,
      authorImage: authorImage || undefined,
      isPlaceholder: Boolean((body as any).isPlaceholder),
      published: (body as any).published !== false,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    await col.updateOne({ id: saved.id }, { $set: saved }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');

    return noStoreJson({ success: true, testimonial: saved });
  } catch {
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
      return noStoreJson({ error: 'Valid testimonial ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.TESTIMONIALS);
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return noStoreJson({ error: 'Testimonial not found' }, { status: 404 });
    }

    revalidatePath('/', 'layout');
    revalidatePath('/');

    return noStoreJson({ success: true });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
