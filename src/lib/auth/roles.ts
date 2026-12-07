export type AdminRole = 'Super Admin' | 'Admin' | 'Editor';

const ROLE_RANK: Record<AdminRole, number> = {
  'Super Admin': 3,
  Admin: 2,
  Editor: 1,
};

export function normalizeAdminRole(raw: unknown): AdminRole | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'super admin' || trimmed === 'super_admin' || trimmed === 'owner') {
    return 'Super Admin';
  }
  if (trimmed === 'admin') {
    return 'Admin';
  }
  if (trimmed === 'editor') {
    return 'Editor';
  }
  return null;
}

export function hasRequiredAdminRole(
  userRole: AdminRole,
  minRole: AdminRole = 'Editor'
): boolean {
  return (ROLE_RANK[userRole] || 0) >= (ROLE_RANK[minRole] || 1);
}
