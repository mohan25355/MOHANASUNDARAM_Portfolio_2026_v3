import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/firebase/authServer';
import { deleteAchievementServer } from '@/lib/services/deletion.service';

export const runtime = 'nodejs';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();

    const id = params.id;
    if (!id) {
      return NextResponse.json({ error: 'INVALID_ENTITY_ID: Achievement ID is required' }, { status: 400 });
    }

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
    if (msg.startsWith('INVALID_ENTITY_ID')) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ error: msg || 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
