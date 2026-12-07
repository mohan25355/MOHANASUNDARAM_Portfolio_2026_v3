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
  let projects = await serverDataService.getProjects(false);
  if (category) {
    projects = projects.filter((p) => p.category === category);
  }
  const paged = paginateList(projects, request.url);
  return noStoreJson({ success: true, projects: paged.items, pagination: paged.pagination });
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
    const projectData = (body as any)?.project || body;

    if (!projectData || typeof projectData !== 'object' || !isValidEntityId(projectData.id)) {
      return noStoreJson({ error: 'Invalid project data or project ID' }, { status: 400 });
    }

    const title = sanitizeString(projectData.title, 200);
    const slug = sanitizeString(projectData.slug, 120).toLowerCase();
    if (!title || !isValidSlug(slug)) {
      return noStoreJson({ error: 'Valid project title and URL slug (lowercase letters, numbers, hyphens) are required' }, { status: 400 });
    }

    const gallery = Array.isArray(projectData.gallery)
      ? projectData.gallery.map((g: unknown) => sanitizeString(g, 500)).filter(Boolean)
      : [];

    if (
      !isSafeHttpOrRelativeUrl(projectData.liveDemoUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.githubUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.caseStudyUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.coverImageUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.coverImage) ||
      !gallery.every((url: string) => isSafeHttpOrRelativeUrl(url))
    ) {
      return noStoreJson({ error: 'Invalid URL in project fields' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.PROJECTS);
    const existing = await col.findOne({ id: projectData.id });

    // Prevent accidental slug collision with another project
    const slugOwner = await col.findOne({ slug, id: { $ne: projectData.id } });
    if (slugOwner) {
      return noStoreJson({ error: 'SLUG_CONFLICT: Another project already uses this slug.' }, { status: 409 });
    }

    const now = new Date().toISOString();
    const { _id, ...cleanInput } = projectData as Record<string, any>;
    const updated = {
      ...cleanInput,
      id: projectData.id,
      title,
      slug,
      gallery,
      fullDescription: sanitizeString(projectData.fullDescription, 6000) || undefined,
      seoTitle: sanitizeString(projectData.seoTitle, 160) || undefined,
      seoDescription: sanitizeString(projectData.seoDescription, 320) || undefined,
      createdAt: existing?.createdAt || cleanInput.createdAt || now,
      updatedAt: now,
      publishedAt: projectData.published ? existing?.publishedAt || cleanInput.publishedAt || now : null,
    };

    await col.updateOne({ id: updated.id }, { $set: updated }, { upsert: true });

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/projects');
    revalidatePath(`/projects/${updated.slug}`);
    if (existing?.slug && existing.slug !== updated.slug) {
      revalidatePath(`/projects/${existing.slug}`);
    }
    revalidatePath('/llms.txt');
    revalidatePath('/sitemap.xml');

    return noStoreJson({ success: true, project: updated });
  } catch (error: any) {
    console.error('[Admin Save Project API Error]:', error instanceof Error ? error.name : 'UnknownError');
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
      return noStoreJson({ error: 'INVALID_ENTITY_ID: Valid project ID required' }, { status: 400 });
    }

    const { deleteProjectServer } = await import('@/lib/services/deletion.service');
    const result = await deleteProjectServer(id);
    return noStoreJson(result);
  } catch (error: any) {
    const msg = error?.message || '';
    if (msg.startsWith('PROJECT_NOT_FOUND')) {
      return noStoreJson({ error: msg }, { status: 404 });
    }
    if (msg.startsWith('DATABASE_ERROR')) {
      return noStoreJson({ error: msg }, { status: 503 });
    }
    return noStoreJson({ error: 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
