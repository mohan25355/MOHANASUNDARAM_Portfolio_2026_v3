import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isValidEntityId } from '@/lib/auth/validation';
import { deleteAchievementServer } from '@/lib/services/deletion.service';

export const runtime = 'nodejs';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    const id = params.id;
    if (!isValidEntityId(id)) {
      return noStoreJson({ error: 'INVALID_ENTITY_ID: Valid achievement ID is required' }, { status: 400 });
    }

    const result = await deleteAchievementServer(id);
    return noStoreJson(result);
  } catch (error: any) {
    const msg = error?.message || '';
    if (msg.startsWith('ACHIEVEMENT_NOT_FOUND')) {
      return noStoreJson({ error: msg }, { status: 404 });
    }
    if (msg.startsWith('INVALID_ENTITY_ID')) {
      return noStoreJson({ error: msg }, { status: 400 });
    }
    if (msg.startsWith('DATABASE_ERROR')) {
      return noStoreJson({ error: msg }, { status: 503 });
    }
    return noStoreJson({ error: 'DATABASE_DELETE_FAILED' }, { status: 500 });
  }
}
