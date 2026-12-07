import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { seedMongoDatabaseData } from '@/lib/services/seed.service';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Super Admin' });
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => ({}));
    const force = Boolean((body as any)?.force);

    const result = await seedMongoDatabaseData(force);

    return noStoreJson(result, { status: result.success ? 200 : 503 });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
