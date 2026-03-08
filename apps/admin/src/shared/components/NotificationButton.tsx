import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button } from './Button';
import { NotificationDropdown, type Notification } from './NotificationDropdown';
import { BellIcon } from './icons';
import { useNotificationSocketIO } from '@/shared/hooks/useNotificationSocketIO';
import { ErrorBoundary } from './ErrorBoundary';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { useAuth } from '@/shared/contexts/AuthContext';
import {
  useLazyGetNotificationsQuery,
  useLazyGetUnreadNotificationCountQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
} from '@/api/notificationsApi';
import { getApiErrorMessage } from '@/shared/utils/apiError';

// Mapping of notification categories/modules to permissions
const CATEGORY_PERMISSION_MAP: Record<string, string[]> = {
  listing: ['listings.read', 'moderation_queue.read'],
  listings: ['listings.read', 'moderation_queue.read'],
  moderation: ['moderation_queue.read'],
  user: ['users.read'],
  users: ['users.read'],
  transaction: ['listings.read'], // Transactions are related to listings
  transactions: ['listings.read'],
  agency: ['agencies.read'],
  agencies: ['agencies.read'],
  agentlik: ['agencies.read', 'agentlik.read'], // Support custom module names
  system: [], // System notifications visible to all
  audit: ['audit_logs.read'],
  audit_logs: ['audit_logs.read'],
};

interface NotificationButtonProps {
  onNotificationClick?: () => void;
}

export function NotificationButton({ onNotificationClick }: NotificationButtonProps) {
  const { t, language } = useI18n();
  const { isSuperAdmin } = useAuth();
  const { hasAnyPermission, loading: permissionsLoading } = usePermissions();
  const [isOpen, setIsOpen] = useState(false);
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [isMuted, setIsMuted] = useState(() => {
    try { return localStorage.getItem('notificationMuted') === 'true'; } catch { return false; }
  });
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousUnreadCountRef = useRef(0);
  const loadInFlightRef = useRef(false);
  const hasLoadedNotificationsRef = useRef(false);
  const lastLoadAtRef = useRef(0);

  // Filter notifications based on user permissions
  const filterNotificationsByPermission = useCallback((notifs: Notification[]): Notification[] => {
    // Super admin sees all notifications
    if (isSuperAdmin) return notifs;

    return notifs.filter(notification => {
      const category = (notification.category || notification.metadata?.module || 'system').toLowerCase();
      let requiredPermissions = CATEGORY_PERMISSION_MAP[category];

      // If no permissions required (system notifications), show to all
      if (!requiredPermissions || requiredPermissions.length === 0) {
        // Check if it's a system notification
        if (category === 'system') {
          return true;
        }
        // For unknown categories, try to infer from module name
        const moduleVariations = [
          category,
          category.replace('lik', 'cies'), // agentlik -> agencies
          category.replace('cies', 'lik'), // agencies -> agentlik
        ];

        // Try to find matching permissions for custom module names
        for (const variation of moduleVariations) {
          const mappedPerms = CATEGORY_PERMISSION_MAP[variation];
          if (mappedPerms && mappedPerms.length > 0) {
            requiredPermissions = mappedPerms;
            break;
          }
        }

        // If still no permissions found, check if user has any permission matching the module name
        if (!requiredPermissions || requiredPermissions.length === 0) {
          const hasModulePermission = hasAnyPermission([
            `${category}.read`,
            `${category}.create`,
            `${category}.update`,
            `${category}.delete`,
            `${category}.manage`,
            category,
          ]);

          if (hasModulePermission) {
            return true;
          }

          // For unknown categories without permissions, hide them (safer default)
          return false;
        }
      }

      // Check if user has any of the required permissions
      const hasRequired = hasAnyPermission(requiredPermissions);

      // Also check for custom module name variations
      if (!hasRequired) {
        const moduleVariations = requiredPermissions.map(perm => {
          const moduleName = perm.split('.')[0];
          return [
            moduleName,
            moduleName.replace('lik', 'cies'),
            moduleName.replace('cies', 'lik'),
          ];
        }).flat();

        return hasAnyPermission(moduleVariations);
      }

      return hasRequired;
    });
  }, [isSuperAdmin, hasAnyPermission]);

  // Filtered notifications based on permissions
  const notifications = useMemo(() => {
    if (permissionsLoading) return [];
    return filterNotificationsByPermission(allNotifications);
  }, [allNotifications, filterNotificationsByPermission, permissionsLoading]);

  // Compute permitted categories for the unread count API
  const permittedCategories = useMemo((): string[] | undefined => {
    if (isSuperAdmin || permissionsLoading) return undefined; // no filter for super admins
    const categories = new Set<string>();
    for (const [category, perms] of Object.entries(CATEGORY_PERMISSION_MAP)) {
      if (perms.length === 0) {
        // System notifications visible to all
        categories.add(category);
      } else if (hasAnyPermission(perms)) {
        categories.add(category);
      }
    }
    return categories.size > 0 ? Array.from(categories) : [];
  }, [isSuperAdmin, permissionsLoading, hasAnyPermission]);

  // Helper function to check if a string is a translation key (starts with admin. or common.)
  const isTranslationKey = (str: string): boolean => {
    return str.startsWith('admin.') || str.startsWith('common.');
  };

  // Helper function to check if a string contains placeholder variables
  const hasPlaceholders = (str: string): boolean => {
    return /\{\{[a-zA-Z0-9_]+\}\}/.test(str);
  };

  // Re-translate notifications if they contain raw translation keys or placeholders
  const retranslateNotifications = useCallback((notifs: Notification[]): Notification[] => {
    return notifs.map(notif => {
      let newTitle = notif.title;
      let newMessage = notif.message;

      if (isTranslationKey(notif.title)) {
        newTitle = t(notif.title);
      }

      if (isTranslationKey(notif.message)) {
        const params = notif.metadata?.translationParams || {};
        newMessage = t(notif.message, params);
      } else if (hasPlaceholders(notif.message) && notif.metadata?.translationKey) {
        const params = notif.metadata?.translationParams || {};
        newMessage = t(notif.metadata.translationKey, params);
      }

      return {
        ...notif,
        title: newTitle,
        message: newMessage,
      };
    });
  }, [t]);

  // Re-translate notifications when language changes
  useEffect(() => {
    if (allNotifications.length > 0) {
      const retranslated = retranslateNotifications(allNotifications);
      if (JSON.stringify(retranslated) !== JSON.stringify(allNotifications)) {
        setAllNotifications(retranslated);
      }
    }
  }, [language, retranslateNotifications, allNotifications]);

  // Handle new notification from WebSocket
  const handleNewNotification = useCallback((notification: Notification) => {
    setAllNotifications(prev => {
      // Avoid duplicates
      const exists = prev.find(n => n.id === notification.id);
      if (exists) {
        return prev;
      }

      const updated = [notification, ...prev].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      return updated;
    });

    if (!notification.read) {
      // Re-fetch accurate count from the server with category filtering
      loadUnreadCount();
      setHasNewNotifications(true);
      if (!isMutedRef.current) {
        playNotificationSound();
      }

      // Show browser notification if permission granted
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.ico',
          tag: notification.id,
        });
      }
    }
  }, []);

  // Handle notification read from WebSocket
  const handleNotificationRead = useCallback((notificationId: string) => {
    if (notificationId === 'all') {
      setAllNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } else {
      setAllNotifications(prev => {
        const updated = prev.map(n => (n.id === notificationId ? { ...n, read: true } : n));
        const unread = updated.filter(n => !n.read).length;
        setUnreadCount(unread);
        return updated;
      });
    }
  }, []);

  // Handle notification deleted from WebSocket
  const handleNotificationDeleted = useCallback((notificationId: string) => {
    setAllNotifications(prev => {
      const updated = prev.filter(n => n.id !== notificationId);
      const unread = updated.filter(n => !n.read).length;
      setUnreadCount(unread);
      return updated;
    });
  }, []);

  // Handle unread count update from WebSocket — re-fetch with category filter
  const handleUnreadCountUpdate = useCallback((_count: number) => {
    // Ignore the unfiltered count from WebSocket; re-fetch with permission-filtered categories
    loadUnreadCount();
  }, []);

  // Handle WebSocket errors
  const handleWebSocketError = useCallback((_err: Error) => {
    console.debug('[NotificationButton] WebSocket not available, using polling fallback');
    setError(null);
  }, []);

  // WebSocket connection
  const {
    isConnected,
    isConnecting,
    reconnect,
    markAsRead: wsMarkAsRead,
    markAllAsRead: wsMarkAllAsRead,
  } = useNotificationSocketIO({
    enabled: true,
    onNotification: handleNewNotification,
    onNotificationRead: handleNotificationRead,
    onNotificationDeleted: handleNotificationDeleted,
    onUnreadCountUpdate: handleUnreadCountUpdate,
    onError: handleWebSocketError,
  });

  const playNotificationSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800;
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (err) {
      console.debug('Audio context not available');
    }
  };

  const permittedCategoriesRef = useRef(permittedCategories);
  permittedCategoriesRef.current = permittedCategories;

  const [fetchUnreadCount] = useLazyGetUnreadNotificationCountQuery();
  const [fetchNotifications] = useLazyGetNotificationsQuery();
  const [markAsReadMutation] = useMarkNotificationAsReadMutation();
  const [markAllAsReadMutation] = useMarkAllNotificationsAsReadMutation();

  const unreadCountInFlightRef = useRef(false);
  const lastUnreadCountAtRef = useRef(0);
  const loadUnreadCount = useCallback(async () => {
    const now = Date.now();
    if (unreadCountInFlightRef.current) return;
    if (now - lastUnreadCountAtRef.current < 2000) return;
    try {
      unreadCountInFlightRef.current = true;
      lastUnreadCountAtRef.current = now;
      const result = await fetchUnreadCount(permittedCategoriesRef.current);
      const count = result.data ?? 0;
      setUnreadCount(count);
      previousUnreadCountRef.current = count;
    } catch (err) {
      console.debug('Could not fetch unread count:', err);
    } finally {
      unreadCountInFlightRef.current = false;
    }
  }, [fetchUnreadCount]);

  // Fetch unread count on mount and when permitted categories change (permissions finish loading)
  const permittedCategoriesReadyRef = useRef(false);
  useEffect(() => {
    // Skip the very first render if permissions are still loading — wait for them
    if (permissionsLoading && !permittedCategoriesReadyRef.current) return;
    permittedCategoriesReadyRef.current = true;
    loadUnreadCount();
  }, [permissionsLoading, loadUnreadCount]);

  // When WebSocket connects, sync the unread count
  const hasSyncedOnConnectRef = useRef(false);
  useEffect(() => {
    if (!isConnected) {
      hasSyncedOnConnectRef.current = false;
      return;
    }
    if (hasSyncedOnConnectRef.current) return;
    hasSyncedOnConnectRef.current = true;
    loadUnreadCount();
  }, [isConnected, loadUnreadCount]);

  // Play sound when new notifications arrive
  useEffect(() => {
    if (unreadCount > previousUnreadCountRef.current && !isOpen) {
      setHasNewNotifications(true);
      if (!isMutedRef.current) {
        playNotificationSound();
      }
    }
    previousUnreadCountRef.current = unreadCount;
  }, [unreadCount, isOpen]);

  const NOTIFICATIONS_PAGE_SIZE = 50;

  const loadNotifications = async () => {
    const now = Date.now();
    if (loadInFlightRef.current) return;
    if (now - lastLoadAtRef.current < 2000) return;
    try {
      loadInFlightRef.current = true;
      lastLoadAtRef.current = now;
      setLoading(true);
      setError(null);

      const result = await fetchNotifications({ limit: NOTIFICATIONS_PAGE_SIZE });
      const response = result.data;
      const notifs = response?.notifications || [];

      if (Array.isArray(notifs)) {
        setAllNotifications(notifs);
        setTotalCount(response?.total || notifs.length);
        setHasMore(notifs.length >= NOTIFICATIONS_PAGE_SIZE && notifs.length < (response?.total || 0));
      } else {
        setAllNotifications([]);
        setTotalCount(0);
        setHasMore(false);
      }
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        console.error('Error loading notifications:', err);
        setError(message);
      } else {
        setError(null);
      }
      setAllNotifications([]);
      setHasMore(false);
    } finally {
      hasLoadedNotificationsRef.current = true;
      loadInFlightRef.current = false;
      setLoading(false);
    }
  };

  const loadMoreInFlightRef = useRef(false);
  const loadMoreNotifications = useCallback(async () => {
    if (loadMoreInFlightRef.current) return;
    try {
      loadMoreInFlightRef.current = true;
      setLoadingMore(true);
      const result = await fetchNotifications({
        limit: NOTIFICATIONS_PAGE_SIZE,
        offset: allNotifications.length,
      });
      const response = result.data;
      const notifs = response?.notifications || [];
      if (Array.isArray(notifs) && notifs.length > 0) {
        setAllNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newNotifs = notifs.filter((n: Notification) => !existingIds.has(n.id));
          return [...prev, ...newNotifs];
        });
        setHasMore(notifs.length >= NOTIFICATIONS_PAGE_SIZE);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error('Error loading more notifications:', err);
    } finally {
      setLoadingMore(false);
      // Keep the in-flight guard active briefly so scroll events during DOM reflow don't retrigger
      setTimeout(() => { loadMoreInFlightRef.current = false; }, 300);
    }
  }, [allNotifications.length, fetchNotifications]);

  const handleMarkAsRead = useCallback(
    async (id: string) => {
      try {
        if (isConnected) {
          wsMarkAsRead(id);
        } else {
          try {
            await markAsReadMutation(id).unwrap();
          } catch (apiErr) {
            console.debug('API mark as read failed, updating locally:', apiErr);
          }
          setAllNotifications(prev => {
            const updated = prev.map(n => (n.id === id ? { ...n, read: true } : n));
            const unread = updated.filter(n => !n.read).length;
            setUnreadCount(unread);
            return updated;
          });
        }
      } catch (err) {
        console.error('Error marking notification as read:', err);
      }
    },
    [isConnected, wsMarkAsRead, markAsReadMutation]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    try {
      if (isConnected) {
        wsMarkAllAsRead();
      } else {
        try {
          await markAllAsReadMutation().unwrap();
        } catch (apiErr) {
          console.debug('API mark all as read failed, updating locally:', apiErr);
        }
        setAllNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, [isConnected, wsMarkAllAsRead, markAllAsReadMutation]);

  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);

    if (newState) {
      if (hasNewNotifications) {
        setHasNewNotifications(false);
      }
      // Load full notifications when dropdown opens
      if (!hasLoadedNotificationsRef.current || allNotifications.length === 0) {
        loadNotifications();
      }
    }

    if (onNotificationClick) {
      onNotificationClick();
    }

    // Request notification permission when first opened
    if (newState && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  };

  const handleRefresh = useCallback(() => {
    loadNotifications();
    if (!isConnected) {
      reconnect();
    }
  }, [isConnected, reconnect]);

  const handleToggleMute = useCallback(() => {
    setIsMuted(prev => {
      const next = !prev;
      try { localStorage.setItem('notificationMuted', String(next)); } catch { /* noop */ }
      return next;
    });
  }, []);

  // Only show API errors, not WebSocket errors (WebSocket is optional, falls back to polling)
  const displayError = error || null;
  const connectionStatusLabel = isConnected
    ? t('admin.websocketConnected')
    : isConnecting
      ? t('admin.connecting')
      : t('admin.websocketDisconnected');

  return (
    <div className="relative">
      <Button
        ref={buttonRef}
        onClick={handleToggle}
        variant="ghost"
        size="sm"
        className={`
          relative p-2.5 rounded-xl transition-all duration-200
          hover:bg-gray-100 active:bg-gray-200
          hover:scale-105 active:scale-95
          group
          ${isOpen ? 'bg-indigo-50' : ''}
        `}
        aria-label={t('admin.notifications')}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title={`${t('admin.notifications')} - ${connectionStatusLabel}`}
      >
        <BellIcon
          className={`
          w-6 h-6 transition-colors duration-200
          ${isOpen ? 'text-indigo-600' : 'text-gray-600 group-hover:text-indigo-600'}
          ${!isConnected && !isConnecting ? 'opacity-50' : ''}
        `}
        />
        {/* WebSocket connection indicator */}
        {isConnected ? (
          <span
            className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full ring-2 ring-white"
            title="WebSocket Connected"
          />
        ) : isConnecting ? (
          <span
            className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full ring-2 ring-white animate-pulse"
            title="Connecting to WebSocket..."
          />
        ) : (
          <span
            className="absolute top-0 right-0 w-2 h-2 bg-gray-400 rounded-full ring-2 ring-white opacity-50"
            title="WebSocket Disconnected - Using Polling"
          />
        )}
        {unreadCount > 0 && (
          <span
            className={`
            absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full
            ring-2 ring-white shadow-sm
            ${hasNewNotifications ? 'animate-ping' : 'animate-pulse'}
          `}
          />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-lg ring-2 ring-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <ErrorBoundary fallback={<div className="p-4 text-red-600">Error loading notifications</div>}>
          <NotificationDropdown
            notifications={notifications}
            unreadCount={unreadCount}
            totalCount={totalCount}
            loading={loading}
            error={displayError}
            onMarkAsRead={handleMarkAsRead}
            onMarkAllAsRead={handleMarkAllAsRead}
            onClose={() => setIsOpen(false)}
            onRefresh={handleRefresh}
            onLoadMore={loadMoreNotifications}
            hasMore={hasMore}
            loadingMore={loadingMore}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        </ErrorBoundary>
      )}
    </div>
  );
}
