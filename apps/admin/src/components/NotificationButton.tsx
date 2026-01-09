import { useState, useEffect, useRef, useCallback } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { NotificationDropdown, type Notification } from './NotificationDropdown';
import { BellIcon } from './icons';
import { useNotificationWebSocket } from '../hooks/useNotificationWebSocket';
import * as api from '../lib/api';

interface NotificationButtonProps {
  onNotificationClick?: () => void;
}

const NOTIFICATION_STORAGE_KEY = 'admin_notifications';
const NOTIFICATION_LAST_CHECK_KEY = 'admin_notifications_last_check';

export function NotificationButton({ onNotificationClick }: NotificationButtonProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousUnreadCountRef = useRef(0);
  const notificationSoundRef = useRef<HTMLAudioElement | null>(null);
  const isInitialLoadRef = useRef(true);

  // Load persisted notifications on mount
  useEffect(() => {
    const stored = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setNotifications(parsed);
        const unread = parsed.filter((n: Notification) => !n.read).length;
        setUnreadCount(unread);
        previousUnreadCountRef.current = unread;
      } catch (err) {
        console.error('Error loading stored notifications:', err);
      }
    }
  }, []);

  // Persist notifications to localStorage
  useEffect(() => {
    if (notifications.length > 0) {
      localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
    }
  }, [notifications]);

  // Handle new notification from WebSocket
  const handleNewNotification = useCallback((notification: Notification) => {
    setNotifications(prev => {
      // Avoid duplicates
      const exists = prev.find(n => n.id === notification.id);
      if (exists) return prev;

      const updated = [notification, ...prev].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      return updated;
    });

    if (!notification.read) {
      setUnreadCount(prev => prev + 1);
      setHasNewNotifications(true);
      playNotificationSound();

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
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } else {
      setNotifications(prev => {
        const updated = prev.map(n => (n.id === notificationId ? { ...n, read: true } : n));
        const unread = updated.filter(n => !n.read).length;
        setUnreadCount(unread);
        return updated;
      });
    }
  }, []);

  // Handle notification deleted from WebSocket
  const handleNotificationDeleted = useCallback((notificationId: string) => {
    setNotifications(prev => {
      const updated = prev.filter(n => n.id !== notificationId);
      const unread = updated.filter(n => !n.read).length;
      setUnreadCount(unread);
      return updated;
    });
  }, []);

  // Handle unread count update from WebSocket
  const handleUnreadCountUpdate = useCallback((count: number) => {
    setUnreadCount(count);
  }, []);

  // Handle WebSocket errors
  const handleWebSocketError = useCallback((_err: Error) => {
    // Don't show WebSocket errors to user - it's expected if backend is not available
    // The system will fall back to polling automatically
    console.debug('[NotificationButton] WebSocket not available, using polling fallback');
    setError(null); // Clear any previous errors
  }, []);

  // WebSocket connection
  const {
    isConnected,
    isConnecting,
    error: wsError,
    reconnect,
    markAsRead: wsMarkAsRead,
    markAllAsRead: wsMarkAllAsRead,
  } = useNotificationWebSocket({
    enabled: true,
    onNotification: handleNewNotification,
    onNotificationRead: handleNotificationRead,
    onNotificationDeleted: handleNotificationDeleted,
    onUnreadCountUpdate: handleUnreadCountUpdate,
    onError: handleWebSocketError,
  });

  // Load initial notifications from API
  useEffect(() => {
    if (isInitialLoadRef.current) {
      loadInitialNotifications();
      isInitialLoadRef.current = false;
    }
  }, []);

  // Check for new notifications when WebSocket connects
  useEffect(() => {
    if (isConnected && !isInitialLoadRef.current) {
      // WebSocket connected, sync with server
      loadInitialNotifications();
    }
  }, [isConnected]);

  // Play sound when new notifications arrive
  useEffect(() => {
    if (unreadCount > previousUnreadCountRef.current && !isOpen) {
      setHasNewNotifications(true);
      playNotificationSound();
    }
    previousUnreadCountRef.current = unreadCount;
  }, [unreadCount, isOpen]);

  const playNotificationSound = () => {
    try {
      // Create audio context for notification sound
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
      // Fallback: silent if audio context not available
      console.debug('Audio context not available');
    }
  };

  const loadInitialNotifications = async () => {
    try {
      setLoading(true);
      setError(null);

      // TODO: Replace with actual API call
      // const data = await api.getNotifications();
      
      // For now, using enhanced mock data
      const mockNotifications: Notification[] = [
        {
          id: '1',
          type: 'success',
          category: 'listing',
          title: t('admin.newListingApproved'),
          message: t('admin.listingApprovedMessage', { title: 'Beautiful Apartment' }),
          read: false,
          createdAt: new Date(Date.now() - 5 * 60000).toISOString(),
          link: '/listings',
        },
        {
          id: '2',
          type: 'warning',
          category: 'moderation',
          title: t('admin.pendingModeration'),
          message: t('admin.pendingModerationMessage', { count: 5 }),
          read: false,
          createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
          link: '/moderation-queue',
        },
        {
          id: '3',
          type: 'info',
          category: 'system',
          title: t('admin.systemUpdate'),
          message: t('admin.systemUpdateMessage'),
          read: true,
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        },
        {
          id: '4',
          type: 'error',
          category: 'transaction',
          title: t('admin.transactionFailed'),
          message: t('admin.transactionFailedMessage', { id: '12345' }),
          read: false,
          createdAt: new Date(Date.now() - 45 * 60000).toISOString(),
          link: '/transactions',
        },
        {
          id: '5',
          type: 'success',
          category: 'user',
          title: t('admin.newUserRegistered'),
          message: t('admin.newUserRegisteredMessage'),
          read: true,
          createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
          link: '/users',
        },
      ];

      setNotifications(mockNotifications);
      const unread = mockNotifications.filter(n => !n.read).length;
      setUnreadCount(unread);
      previousUnreadCountRef.current = unread;

      localStorage.setItem(NOTIFICATION_LAST_CHECK_KEY, new Date().toISOString());
    } catch (err: any) {
      console.error('Error loading notifications:', err);
      setError(err.message || t('errors.generic'));
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = useCallback(
    async (id: string) => {
      try {
        // Mark as read via WebSocket
        if (isConnected) {
          wsMarkAsRead(id);
        } else {
          // Fallback to API if WebSocket not connected
          try {
            await api.markNotificationAsRead(id);
          } catch (apiErr) {
            // If API fails, update locally anyway
            console.debug('API mark as read failed, updating locally:', apiErr);
          }
          setNotifications(prev => {
            const updated = prev.map(n => (n.id === id ? { ...n, read: true } : n));
            const unread = updated.filter(n => !n.read).length;
            setUnreadCount(unread);
            return updated;
          });
        }
      } catch (err) {
        console.error('Error marking notification as read:', err);
        // Don't show error to user, just log it
      }
    },
    [isConnected, wsMarkAsRead, t]
  );

  const handleMarkAllAsRead = useCallback(async () => {
    try {
      // Mark all as read via WebSocket
      if (isConnected) {
        wsMarkAllAsRead();
      } else {
        // Fallback to API if WebSocket not connected
        try {
          await api.markAllNotificationsAsRead();
        } catch (apiErr) {
          // If API fails, update locally anyway
          console.debug('API mark all as read failed, updating locally:', apiErr);
        }
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
      // Don't show error to user, just log it
    }
  }, [isConnected, wsMarkAllAsRead]);

  const handleToggle = () => {
    const newState = !isOpen;
    setIsOpen(newState);

    if (newState && hasNewNotifications) {
      setHasNewNotifications(false);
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
    loadInitialNotifications();
    if (!isConnected) {
      reconnect();
    }
  }, [isConnected, reconnect]);

  // Only show API errors, not WebSocket errors (WebSocket is optional, falls back to polling)
  const displayError = error || null;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={handleToggle}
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
      >
        <BellIcon
          className={`
          w-6 h-6 transition-colors duration-200
          ${isOpen ? 'text-indigo-600' : 'text-gray-600 group-hover:text-indigo-600'}
          ${!isConnected && !isConnecting ? 'opacity-50' : ''}
        `}
        />
        {!isConnected && !isConnecting && (
          <span
            className="absolute top-0 right-0 w-2 h-2 bg-gray-400 rounded-full ring-2 ring-white opacity-50"
            title={t('admin.websocketNotAvailable')}
          />
        )}
        {isConnecting && (
          <span
            className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full ring-2 ring-white animate-pulse"
            title={t('admin.connecting')}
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
      </button>

      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          loading={loading}
          error={displayError}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onClose={() => setIsOpen(false)}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  );
}
