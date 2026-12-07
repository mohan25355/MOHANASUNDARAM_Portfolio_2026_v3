import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { runSafeAuthDiagnostics } from '@/lib/auth/diagnostics';

export const runtime = 'nodejs';

/**
 * Owner-only authenticated authentication-health endpoint.
 * Never exposes secrets, hashes, usernames, connection strings, or stack traces.
 */
export async function GET(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Super Admin' });
  if (!guard.ok) return guard.response;

  const diagnostics = await runSafeAuthDiagnostics();
  return noStoreJson({
    success: true,
    ...diagnostics,
  });
}
