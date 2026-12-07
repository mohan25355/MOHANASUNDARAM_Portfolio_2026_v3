import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import {
  isValidEntityId,
  isValidSlug,
  isSafeHttpOrRelativeUrl,
  sanitizeString,
} from '@/lib/auth/validation';

export const runtime = 'nodejs';

const ALLOWED_IP_TYPES = new Set(['Patent Application', 'Registered Design']);

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const ipRecords = await serverDataService.getIPRecords(false);
  return noStoreJson({ success: true, ipRecords });
}

export async function POST(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson({ error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' }, { status: 503 });
    }

    const body = await request.json().catch(() => null);
    const raw = (body as any)?.ipRecord || body;

    if (!raw || typeof raw !== 'object' || !isValidEntityId(raw.id)) {
      return noStoreJson({ error: 'Invalid IP record data or ID' }, { status: 400 });
    }

    const title = sanitizeString(raw.title, 250);
    const slug = sanitizeString(raw.slug, 120).toLowerCase();
    if (!title || !isValidSlug(slug)) {
      return noStoreJson(
        { error: 'Valid IP title and URL slug (lowercase letters, numbers, hyphens) are required' },
        { status: 400 }
      );
    }

    if (
      !isSafeHttpOrRelativeUrl(raw.documentUrl) ||
      !isSafeHttpOrRelativeUrl(raw.coverImageUrl)
    ) {
      return noStoreJson({ error: 'Invalid URL in IP document/image fields' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
    const existing = await col.findOne({ id: raw.id });

    const slugOwner = await col.findOne({ slug, id: { $ne: raw.id } });
    if (slugOwner) {
      return noStoreJson({ error: 'SLUG_CONFLICT: Another IP record already uses this slug.' }, { status: 409 });
    }

    const type = ALLOWED_IP_TYPES.has(raw.type) ? raw.type : 'Patent Application';
    const now = new Date().toISOString();

    const saved = {
      id: raw.id,
      slug,
      type,
      title,
      shortTitle: sanitizeString(raw.shortTitle, 140) || title,
      country: sanitizeString(raw.country, 80) || 'India',
      applicationNumber: sanitizeString(raw.applicationNumber, 80) || undefined,
      designNumber: sanitizeString(raw.designNumber, 80) || undefined,
      filingDate: sanitizeString(raw.filingDate, 80) || undefined,
      registrationDate: sanitizeString(raw.registrationDate, 80) || undefined,
      publicationDate: sanitizeString(raw.publicationDate, 80) || undefined,
      certificateIssueDate: sanitizeString(raw.certificateIssueDate, 80) || undefined,
      journalNumber: sanitizeString(raw.journalNumber, 160) || undefined,
      classNumber: sanitizeString(raw.classNumber, 40) || undefined,
      applicant: sanitizeString(raw.applicant, 200) || undefined,
      issuingAuthority: sanitizeString(raw.issuingAuthority, 200) || undefined,
      role: sanitizeString(raw.role, 300),
      people: Array.isArray(raw.people)
        ? raw.people.map((p: unknown) => sanitizeString(p, 120)).filter(Boolean)
        : [],
      description: sanitizeString(raw.description, 2500),
      abstract: sanitizeString(raw.abstract, 3000) || undefined,
      relatedProjectId: sanitizeString(raw.relatedProjectId, 80) || undefined,
      relatedAchievementIds: Array.isArray(raw.relatedAchievementIds)
        ? raw.relatedAchievementIds.map((id: unknown) => sanitizeString(id, 80)).filter(Boolean)
        : [],
      documentUrl: sanitizeString(raw.documentUrl, 500) || undefined,
      documentFileId: sanitizeString(raw.documentFileId, 80) || undefined,
      coverImageUrl: sanitizeString(raw.coverImageUrl, 500) || undefined,
      coverImageFileId: sanitizeString(raw.coverImageFileId, 80) || undefined,
      coverImageAlt: sanitizeString(raw.coverImageAlt, 250) || undefined,
      statusLabel: sanitizeString(raw.statusLabel, 120) || (type === 'Patent Application' ? 'Published Patent Application' : 'Registered Design'),
      featured: raw.featured !== false,
      sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
      published: raw.published !== false,
      createdAt: existing?.createdAt || raw.createdAt || now,
      updatedAt: now,
    };

    await col.updateOne({ id: saved.id }, { $set: saved }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/achievements');
    revalidatePath(`/intellectual-property/${saved.slug}`);
    if (existing?.slug && existing.slug !== saved.slug) {
      revalidatePath(`/intellectual-property/${existing.slug}`);
    }
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true, ipRecord: saved });
  } catch (error: any) {
    console.error('[Admin IP Save API Error]:', error instanceof Error ? error.name : 'UnknownError');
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
      return noStoreJson({ error: 'Valid IP record ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
    const existing = await col.findOne({ id });
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return noStoreJson({ error: 'IP record not found' }, { status: 404 });
    }

    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/achievements');
    if (existing?.slug) {
      revalidatePath(`/intellectual-property/${existing.slug}`);
    }
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true });
  } catch (error: any) {
    console.error('[Admin IP Delete API Error]:', error instanceof Error ? error.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
