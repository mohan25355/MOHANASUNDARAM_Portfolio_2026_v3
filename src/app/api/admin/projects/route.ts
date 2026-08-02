import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/firebase/authServer';
import { adminRtdb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const projectData = body.project || body;

    if (!projectData || !projectData.id) {
      return NextResponse.json({ error: 'Invalid project data or missing project ID' }, { status: 400 });
    }

    const updated = {
      ...projectData,
      updatedAt: new Date().toISOString(),
      publishedAt: projectData.published ? projectData.publishedAt || new Date().toISOString() : undefined,
    };

    if (adminRtdb) {
      await adminRtdb.ref(`projects/${projectData.id}`).set(updated);
    }

    revalidatePath('/');
    revalidatePath('/projects');
    if (updated.slug) {
      revalidatePath(`/projects/${updated.slug}`);
    }

    return NextResponse.json({ success: true, project: updated });
  } catch (error: any) {
    console.error('[Admin Save Project API Error]:', error);
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'INVALID_ENTITY_ID: Project ID required' }, { status: 400 });
    }

    const { deleteProjectServer } = await import('@/lib/services/deletion.service');
    const result = await deleteProjectServer(id);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[Admin Delete Project API Error]:', error);
    const msg = error?.message || '';
    if (msg === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'FORBIDDEN: Unauthorized admin session' }, { status: 403 });
    }
    if (msg.startsWith('PROJECT_NOT_FOUND')) {
      return NextResponse.json({ error: msg }, { status: 404 });
    }
    return NextResponse.json({ error: msg || 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
