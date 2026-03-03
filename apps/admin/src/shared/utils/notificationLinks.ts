/**
 * Maps notification links to valid admin routes.
 * Handles links that point to non-existent routes (e.g. /users/:id, /transactions/:id, /system/*)
 * for backward compatibility with existing notifications in the database.
 */
export function getNotificationLink(link: string | undefined): string | undefined {
  if (!link) return undefined;

  // User detail - no /users/:id route exists, use users list
  if (/^\/users\/[^/]+$/.test(link)) {
    return '/users';
  }

  // Transaction detail - no /transactions/:id route exists, use transactions list
  if (/^\/transactions\/[^/]+$/.test(link)) {
    return '/transactions';
  }

  // Backward compatibility: old backup notifications used /system/backups
  if (link === '/system/backups') {
    return '/system/backup';
  }

  return link;
}
