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

  const projects = await serverDataService.getProjects(false);
  return noStoreJson({ success: true, projects });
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
    const projectData = (body as any)?.project || body;

    if (!projectData || typeof projectData !== 'object' || !isValidEntityId(projectData.id)) {
      return noStoreJson({ error: 'Invalid project data or project ID' }, { status: 400 });
    }

    const title = sanitizeString(projectData.title, 200);
    const slug = sanitizeString(projectData.slug, 120);
    if (!title || !slug) {
      return noStoreJson({ error: 'Project title and slug are required' }, { status: 400 });
    }

    if (
      !isSafeHttpOrRelativeUrl(projectData.liveDemoUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.githubUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.caseStudyUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.coverImageUrl) ||
      !isSafeHttpOrRelativeUrl(projectData.coverImage)
    ) {
      return noStoreJson({ error: 'Invalid URL in project fields' }, { status: 400 });
    }

    const updated = {
      ...projectData,
      title,
      slug,
      updatedAt: new Date().toISOString(),
      publishedAt: projectData.published ? projectData.publishedAt || new Date().toISOString() : null,
    };

    await adminRtdb.ref(`projects/${projectData.id}`).set(updated);

    revalidatePath('/');
    revalidatePath('/projects');
    revalidatePath(`/projects/${updated.slug}`);
    revalidatePath('/sitemap.xml');

    return noStoreJson({ success: true, project: updated });
  } catch (error: any) {
    console.error('[Admin Save Project API Error]:', error?.message || 'Unknown error');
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
