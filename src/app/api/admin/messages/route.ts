import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isValidEntityId } from '@/lib/auth/validation';
import { paginateList } from '@/lib/utils/pagination';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get('unreadOnly') === 'true';
  let messages = await serverDataService.getContactMessages();
  if (unreadOnly) {
    messages = messages.filter((m) => !m.read);
  }
  const paged = paginateList(messages, request.url);
  return noStoreJson({ success: true, messages: paged.items, pagination: paged.pagination });
}

export async function PATCH(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson({ error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' }, { status: 503 });
    }

    const body = await request.json().catch(() => null);
    const id = (body as any)?.id;
    const read = Boolean((body as any)?.read);

    if (!isValidEntityId(id)) {
      return noStoreJson({ error: 'Valid message ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.CONTACT_MESSAGES);
    const res = await col.updateOne({ id }, { $set: { read, updatedAt: new Date().toISOString() } });
    if (res.matchedCount === 0) {
      return noStoreJson({ error: 'Message not found' }, { status: 404 });
    }

    return noStoreJson({ success: true });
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
      return noStoreJson({ error: 'Valid message ID required' }, { status: 400 });
    }

    const col = await getReadyCollection(COLLECTIONS.CONTACT_MESSAGES);
    const res = await col.deleteOne({ id });
    if (res.deletedCount === 0) {
      return noStoreJson({ error: 'Message not found' }, { status: 404 });
    }

    return noStoreJson({ success: true });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
