import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/firebase/authServer';
import { adminRtdb } from '@/lib/firebase/admin';

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const achievementData = body.achievement || body;

    if (!achievementData || !achievementData.id) {
      return NextResponse.json({ error: 'Invalid achievement data or missing achievement ID' }, { status: 400 });
    }

    const updated = {
      ...achievementData,
      updatedAt: new Date().toISOString(),
    };

    if (adminRtdb) {
      await adminRtdb.ref(`achievements/${achievementData.id}`).set(updated);
    }

    revalidatePath('/');
    revalidatePath('/achievements');
    if (updated.slug) {
      revalidatePath(`/achievements/${updated.slug}`);
    }

    return NextResponse.json({ success: true, achievement: updated });
  } catch (error: any) {
    console.error('[Admin Save Achievement API Error]:', error);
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
      return NextResponse.json({ error: 'INVALID_ENTITY_ID: Achievement ID required' }, { status: 400 });
    }

    const { deleteAchievementServer } = await import('@/lib/services/deletion.service');
    const result = await deleteAchievementServer(id);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[Admin Delete Achievement API Error]:', error);
    const msg = error?.message || '';
    if (msg === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'FORBIDDEN: Unauthorized admin session' }, { status: 403 });
    }
    if (msg.startsWith('ACHIEVEMENT_NOT_FOUND')) {
      return NextResponse.json({ error: msg }, { status: 404 });
    }
    return NextResponse.json({ error: msg || 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
