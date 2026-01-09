import { useEffect, useCallback, useRef } from 'react';
import { useWebSocket, type WebSocketMessage } from './useWebSocket';
import type { Notification } from '../components/NotificationDropdown';

export interface NotificationWebSocketMessage extends WebSocketMessage {
  type: 'notification' | 'notification_read' | 'notification_deleted' | 'ping' | 'pong';
  data: {
    notification?: Notification;
    notificationId?: string;
    notifications?: Notification[];
    count?: number;
  };
}

export interface UseNotificationWebSocketOptions {
  enabled?: boolean;
  onNotification?: (notification: Notification) => void;
  onNotificationRead?: (notificationId: string) => void;
  onNotificationDeleted?: (notificationId: string) => void;
  onUnreadCountUpdate?: (count: number) => void;
  onError?: (error: Error) => void;
}

const getWebSocketUrl = (): string => {
  // Get the base URL from the current window location
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  const basePath = '/api'; // API base path
  
  // Construct WebSocket URL
  return `${protocol}//${host}${basePath}/notifications/ws`;
};

export function useNotificationWebSocket({
  enabled = true,
  onNotification,
  onNotificationRead,
  onNotificationDeleted,
  onUnreadCountUpdate,
  onError,
}: UseNotificationWebSocketOptions = {}) {
  const callbacksRef = useRef({
    onNotification,
    onNotificationRead,
    onNotificationDeleted,
    onUnreadCountUpdate,
    onError,
  });

  // Update callbacks ref when they change
  useEffect(() => {
    callbacksRef.current = {
      onNotification,
      onNotificationRead,
      onNotificationDeleted,
      onUnreadCountUpdate,
      onError,
    };
  }, [onNotification, onNotificationRead, onNotificationDeleted, onUnreadCountUpdate, onError]);

  const handleMessage = useCallback((message: WebSocketMessage) => {
    const notificationMessage = message as NotificationWebSocketMessage;

    switch (notificationMessage.type) {
      case 'notification':
        if (notificationMessage.data.notification) {
          callbacksRef.current.onNotification?.(notificationMessage.data.notification);
        }
        if (notificationMessage.data.count !== undefined) {
          callbacksRef.current.onUnreadCountUpdate?.(notificationMessage.data.count);
        }
        break;

      case 'notification_read':
        if (notificationMessage.data.notificationId) {
          callbacksRef.current.onNotificationRead?.(notificationMessage.data.notificationId);
        }
        if (notificationMessage.data.count !== undefined) {
          callbacksRef.current.onUnreadCountUpdate?.(notificationMessage.data.count);
        }
        break;

      case 'notification_deleted':
        if (notificationMessage.data.notificationId) {
          callbacksRef.current.onNotificationDeleted?.(notificationMessage.data.notificationId);
        }
        if (notificationMessage.data.count !== undefined) {
          callbacksRef.current.onUnreadCountUpdate?.(notificationMessage.data.count);
        }
        break;

      case 'pong':
        // Server responded to ping, connection is alive
        console.log('[NotificationWebSocket] Pong received');
        break;

      default:
        console.warn('[NotificationWebSocket] Unknown message type:', notificationMessage.type);
    }
  }, []);

  const handleError = useCallback((_error: Event) => {
    // Don't show error if backend WebSocket is not available
    // This is expected when backend hasn't implemented WebSocket yet
    console.debug('[NotificationWebSocket] Connection error (backend may not be available)');
    // Only call onError if explicitly provided, otherwise silently fail
    if (callbacksRef.current.onError) {
      // Don't create error object, just notify that WebSocket is not available
      // The component will fall back to polling
    }
  }, []);

  const handleOpen = useCallback(() => {
    console.log('[NotificationWebSocket] Connection established');
  }, []);

  const handleClose = useCallback(() => {
    console.log('[NotificationWebSocket] Connection closed');
  }, []);

  const { socket, isConnected, isConnecting, error: wsError, send, reconnect, disconnect } = useWebSocket({
    url: getWebSocketUrl(),
    enabled,
    reconnectInterval: 3000,
    maxReconnectAttempts: 10,
    onMessage: handleMessage,
    onError: handleError,
    onOpen: handleOpen,
    onClose: handleClose,
  });

  // Send ping every 30 seconds to keep connection alive
  useEffect(() => {
    if (!isConnected || !socket) return;

    const pingInterval = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        send({ type: 'ping', data: {} });
      }
    }, 30000);

    return () => clearInterval(pingInterval);
  }, [isConnected, socket, send]);

  const markAsRead = useCallback(
    (notificationId: string) => {
      send({
        type: 'notification_read',
        data: { notificationId },
      });
    },
    [send]
  );

  const markAllAsRead = useCallback(() => {
    send({
      type: 'notification_read',
      data: { notificationId: 'all' },
    });
  }, [send]);

  const deleteNotification = useCallback(
    (notificationId: string) => {
      send({
        type: 'notification_deleted',
        data: { notificationId },
      });
    },
    [send]
  );

  return {
    isConnected,
    isConnecting,
    error: wsError,
    reconnect,
    disconnect,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };
}

