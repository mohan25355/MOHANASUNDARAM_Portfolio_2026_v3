import { verifyAdminSession } from '@/lib/auth/session';
import { noStoreJson } from '@/lib/auth/csrf';

export const runtime = 'nodejs';

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) {
    return noStoreJson({ authenticated: false }, { status: 401 });
  }

  return noStoreJson({
    authenticated: true,
    username: session.username,
    expiresAt: session.expiresAt.toISOString(),
  });
}
