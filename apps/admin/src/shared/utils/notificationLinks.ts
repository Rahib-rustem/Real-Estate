interface NotificationLike {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: string;
  link?: string;
  metadata?: {
    listingId?: string;
    source?: string;
    [key: string]: any;
  };
}

/**
 * Maps notification links to valid admin routes.
 * Handles links that point to non-existent routes (e.g. /users/:id, /transactions/:id, /system/*)
 * for backward compatibility with existing notifications in the database.
 */
export function getNotificationLink(link: string | undefined): string | undefined {
  if (!link) return undefined;

  // User detail - deep-link with query param so UsersView can auto-open the edit modal
  const userMatch = link.match(/^\/users\/([^/]+)$/);
  if (userMatch) {
    return `/users?userId=${userMatch[1]}`;
  }

  // Transaction detail - deep-link with query param so TransactionsList can highlight the row
  const txMatch = link.match(/^\/transactions\/([^/]+)$/);
  if (txMatch) {
    return `/transactions?txId=${txMatch[1]}`;
  }

  // Backward compatibility: old backup notifications used /system/backups
  if (link === '/system/backups') {
    return '/system/backup';
  }

  return link;
}

/**
 * Resolves the navigation target for a notification.
 * Centralises routing logic previously duplicated in NotificationDropdown and AllNotificationsView.
 */
export function resolveNotificationTarget(notification: NotificationLike): string | undefined {
  // User notifications → users list with query param to auto-open edit modal
  if (notification.metadata?.userId) {
    return `/users?userId=${notification.metadata.userId}`;
  }

  // Transaction notifications → transactions list with query param to highlight row
  if (notification.metadata?.transactionId) {
    return `/transactions?txId=${notification.metadata.transactionId}`;
  }

  // Listing notifications → listing detail page
  if (notification.metadata?.listingId) {
    return `/listings/${notification.metadata.listingId}`;
  }

  // System backup notifications
  if (notification.category === 'system' && notification.metadata?.source === 'backup') {
    return '/system/backup';
  }

  // System error notifications → error detail page
  if (
    notification.category === 'system' &&
    (notification.type === 'error' || notification.metadata?.source === 'error')
  ) {
    return `/system/errors/${notification.id}`;
  }

  // Fall back to the stored link (with backward-compat mapping)
  return getNotificationLink(notification.link);
}
