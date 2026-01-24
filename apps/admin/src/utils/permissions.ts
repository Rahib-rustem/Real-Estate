/**
 * Extract all unique permissions from sidebar menu items
 * This ensures that permissions defined in the sidebar are always available
 * in the permissions dropdown, even if they don't exist in the database yet
 */

// All permissions used in the sidebar menu items
// This should be kept in sync with Sidebar.tsx menuItems
export const SIDEBAR_PERMISSIONS = [
  'statistics.read',
  'moderation_queue.read',
  'agencies.read',
  'listings.read',
  'users.read',
  'audit_logs.read',
  'admin_users.manage',
  'roles.manage',
  'locations.read',
  'settings.manage',
  'taxonomy.manage',
  'user_management.read',
  'support.read',
  'newsletter_subscribers.read',
  // CMS permissions
  'cms.read',
  'cms.write',
  'cms.delete',
  // Promotions permissions
  'promotions.read',
  'promotions.write',
  'promotions.delete',
  // Transactions permissions
  'transactions.read',
  'transactions.write',
  'transactions.refund',
  // Residential Complexes permissions
  'residential_complexes.read',
  'residential_complexes.write',
  'residential_complexes.delete',
] as const;

/**
 * Get all permissions that should be available in the system
 * Combines permissions from sidebar with permissions from database
 */
export function getAllSystemPermissions(dbPermissions: Array<{ key: string; id?: string; description?: string }>) {
  const dbPermissionsMap = new Map(dbPermissions.map(p => [p.key, p]));

  // Create permission objects for all sidebar permissions
  const allPermissions = SIDEBAR_PERMISSIONS.map(key => {
    const dbPerm = dbPermissionsMap.get(key);
    return {
      key,
      id: dbPerm?.id || `virtual-${key}`, // Virtual ID for permissions not in DB
      description: dbPerm?.description || `Permission for ${key}`,
      existsInDb: !!dbPerm, // Flag to indicate if permission exists in database
    };
  });

  // Add any additional permissions from DB that aren't in sidebar
  type PermEntry = { key: string; id?: string; description?: string; existsInDb: boolean };
  dbPermissions.forEach(perm => {
    if (!(SIDEBAR_PERMISSIONS as readonly string[]).includes(perm.key)) {
      (allPermissions as PermEntry[]).push({
        key: perm.key,
        id: perm.id || `virtual-${perm.key}`,
        description: perm.description || `Permission for ${perm.key}`,
        existsInDb: true,
      });
    }
  });

  return allPermissions;
}
