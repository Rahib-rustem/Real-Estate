import { useState, useEffect, useRef, useCallback } from 'react';
import { useI18n } from '../contexts/I18nContext';
import { Button } from './Button';
import { NotificationDropdown, type Notification } from './NotificationDropdown';
import { BellIcon } from './icons';
import { useNotificationSocketIO } from '../hooks/useNotificationSocketIO';
import { ErrorBoundary } from './ErrorBoundary';
import * as api from '../lib/api';

interface NotificationButtonProps {
  onNotificationClick?: () => void;
}

const NOTIFICATION_STORAGE_KEY = 'admin_notifications';
const NOTIFICATION_LAST_CHECK_KEY = 'admin_notifications_last_check';

export function NotificationButton({ onNotificationClick }: NotificationButtonProps) {
  const { t, language } = useI18n();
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

      // If title is a translation key, re-translate it
      if (isTranslationKey(notif.title)) {
        newTitle = t(notif.title);
      }

      // If message is a translation key, re-translate it with params
      if (isTranslationKey(notif.message)) {
        const params = notif.metadata?.translationParams || {};
        newMessage = t(notif.message, params);
      }
      // If message contains placeholders (like {{title}} or {{count}}), re-translate it
      else if (hasPlaceholders(notif.message) && notif.metadata?.translationKey) {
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

  // Load persisted notifications on mount and re-translate if needed
  useEffect(() => {
    const stored = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Check if any notification has raw translation keys or placeholders
        const hasRawKeys = parsed.some((n: Notification) => 
          isTranslationKey(n.title) || 
          isTranslationKey(n.message) || 
          hasPlaceholders(n.title) || 
          hasPlaceholders(n.message)
        );
        
        if (hasRawKeys) {
          // Clear cache with raw keys - fresh notifications will be loaded by loadInitialNotifications
          console.log('Clearing notification cache with raw translation keys');
          localStorage.removeItem(NOTIFICATION_STORAGE_KEY);
        } else {
          // Re-translate notifications if needed (for language changes)
          const retranslated = retranslateNotifications(parsed);
          setNotifications(retranslated);
          const unread = retranslated.filter((n: Notification) => !n.read).length;
          setUnreadCount(unread);
          previousUnreadCountRef.current = unread;
          // Update localStorage with re-translated notifications
          localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(retranslated));
        }
      } catch (err) {
        console.error('Error loading stored notifications:', err);
        // Clear corrupted cache - fresh notifications will be loaded by loadInitialNotifications
        localStorage.removeItem(NOTIFICATION_STORAGE_KEY);
      }
    }
    // Fresh notifications will be loaded by loadInitialNotifications effect below
  }, [retranslateNotifications]);

  // Re-translate notifications when language changes
  useEffect(() => {
    if (notifications.length > 0) {
      const retranslated = retranslateNotifications(notifications);
      if (JSON.stringify(retranslated) !== JSON.stringify(notifications)) {
        setNotifications(retranslated);
      }
    }
  }, [language, retranslateNotifications]);

  // Persist notifications to localStorage
  useEffect(() => {
    if (notifications.length > 0) {
      localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
    }
  }, [notifications]);

  // Handle new notification from WebSocket
  const handleNewNotification = useCallback((notification: Notification) => {
    console.log('🔔 [NotificationButton] Received new notification via WebSocket:', notification);
    setNotifications(prev => {
      // Avoid duplicates
      const exists = prev.find(n => n.id === notification.id);
      if (exists) {
        console.log('⚠️ [NotificationButton] Duplicate notification ignored:', notification.id);
        return prev;
      }

      const updated = [notification, ...prev].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      console.log('✅ [NotificationButton] Added notification, total:', updated.length);
      return updated;
    });

    if (!notification.read) {
      setUnreadCount(prev => {
        const newCount = prev + 1;
        console.log('📊 [NotificationButton] Unread count updated:', newCount);
        return newCount;
      });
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
  } = useNotificationSocketIO({
    enabled: true,
    onNotification: handleNewNotification,
    onNotificationRead: handleNotificationRead,
    onNotificationDeleted: handleNotificationDeleted,
    onUnreadCountUpdate: handleUnreadCountUpdate,
    onError: handleWebSocketError,
    onOpen: () => {
      console.log('✅ [NotificationButton] WebSocket connected');
    },
    onClose: () => {
      console.log('⚠️ [NotificationButton] WebSocket disconnected');
    },
  });

  // Log WebSocket connection status - ALWAYS VISIBLE
  useEffect(() => {
    const status = isConnected ? '✅ Connected' : isConnecting ? '🔄 Connecting...' : '❌ Disconnected';
    console.log(`%c🔌 [NotificationButton] WebSocket status: ${status}`, 
      isConnected ? 'color: green; font-weight: bold; font-size: 14px;' : 
      isConnecting ? 'color: blue; font-weight: bold; font-size: 14px;' : 
      'color: red; font-weight: bold; font-size: 14px;');
    
    // Also log to help user debug
    if (!isConnected && !isConnecting) {
      console.warn('⚠️ [NotificationButton] WebSocket is disconnected. Notifications will be loaded via API polling.');
      console.warn('💡 To enable WebSocket: Check browser console for connection errors and verify auth token exists.');
      console.warn('💡 Check API server logs to see if WebSocket gateway is running.');
    }
  }, [isConnected, isConnecting]);

  // Load initial notifications from API
  useEffect(() => {
    if (isInitialLoadRef.current) {
      loadInitialNotifications();
      isInitialLoadRef.current = false;
    }
  }, []);

  // Check for new notifications when WebSocket connects (only once)
  const hasSyncedOnConnectRef = useRef(false);
  useEffect(() => {
    if (isConnected && !hasSyncedOnConnectRef.current) {
      // WebSocket connected, sync with server (only once)
      hasSyncedOnConnectRef.current = true;
      loadInitialNotifications();
    } else if (!isConnected) {
      // Reset when disconnected so we sync again on next connect
      hasSyncedOnConnectRef.current = false;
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

      // Load notifications from API
      console.log('🔔 Loading notifications from API...');
      const response = await api.getNotifications();
      console.log('📬 Received notifications from API:', response?.notifications?.length || 0, 'notifications');
      
      // API returns { notifications: [...], total: ... }
      const notifications = response?.notifications || [];
      
      if (Array.isArray(notifications)) {
        // Use real API data (even if empty array)
        console.log('✅ Setting notifications:', notifications.length);
        setNotifications(notifications);
        const unread = notifications.filter((n: Notification) => !n.read).length;
        setUnreadCount(unread);
        previousUnreadCountRef.current = unread;
        localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notifications));
        localStorage.setItem(NOTIFICATION_LAST_CHECK_KEY, new Date().toISOString());
      } else {
        // No notifications or invalid response
        console.warn('⚠️ Invalid notification data received:', response);
        setNotifications([]);
        setUnreadCount(0);
        previousUnreadCountRef.current = 0;
        localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify([]));
        localStorage.setItem(NOTIFICATION_LAST_CHECK_KEY, new Date().toISOString());
      }
      
    } catch (err: any) {
      console.error('❌ Error loading notifications:', err);
      console.error('Error details:', err.response?.data || err.message);
      setError(err.message || t('errors.generic'));
      // Set empty notifications on error
      setNotifications([]);
      setUnreadCount(0);
      previousUnreadCountRef.current = 0;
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
            loading={loading}
            error={displayError}
            onMarkAsRead={handleMarkAsRead}
            onMarkAllAsRead={handleMarkAllAsRead}
            onClose={() => setIsOpen(false)}
            onRefresh={handleRefresh}
          />
        </ErrorBoundary>
      )}
    </div>
  );
}
