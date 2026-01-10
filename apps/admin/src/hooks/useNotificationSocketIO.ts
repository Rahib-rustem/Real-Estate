import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Notification } from '../components/NotificationDropdown';
import * as api from '../lib/api';

export interface UseNotificationSocketIOOptions {
  enabled?: boolean;
  onNotification?: (notification: Notification) => void;
  onNotificationRead?: (notificationId: string) => void;
  onNotificationDeleted?: (notificationId: string) => void;
  onUnreadCountUpdate?: (count: number) => void;
  onError?: (error: Error) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

const getSocketIOUrl = (): string => {
  // For development: connect directly to API server on port 9002
  // For production: use the same host as the admin panel (assuming reverse proxy)
  const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  if (isDevelopment) {
    // Connect directly to API server in development (bypassing Vite proxy for WebSocket)
    // The Vite proxy might not handle Socket.IO upgrades correctly
    return 'http://localhost:9002';
  } else {
    // In production, use the same host (assuming reverse proxy handles routing)
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
    const host = window.location.host;
    return `${protocol}//${host}`;
  }
};

export function useNotificationSocketIO({
  enabled = true,
  onNotification,
  onNotificationRead,
  onNotificationDeleted,
  onUnreadCountUpdate,
  onError,
  onOpen,
  onClose,
}: UseNotificationSocketIOOptions = {}) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const callbacksRef = useRef({
    onNotification,
    onNotificationRead,
    onNotificationDeleted,
    onUnreadCountUpdate,
    onError,
    onOpen,
    onClose,
  });

  // Update callbacks ref when they change
  useEffect(() => {
    callbacksRef.current = {
      onNotification,
      onNotificationRead,
      onNotificationDeleted,
      onUnreadCountUpdate,
      onError,
      onOpen,
      onClose,
    };
  }, [onNotification, onNotificationRead, onNotificationDeleted, onUnreadCountUpdate, onError, onOpen, onClose]);

  // Get auth token - check multiple possible storage locations
  const getAuthToken = useCallback(() => {
    if (typeof window !== 'undefined') {
      // Try authToken first (most common)
      const authToken = localStorage.getItem('authToken');
      if (authToken) {
        return authToken;
      }
      
      // Try auth object
      const authStr = localStorage.getItem('auth');
      if (authStr) {
        try {
          const auth = JSON.parse(authStr);
          const token = auth.accessToken || auth.token;
          if (token) {
            return token;
          }
        } catch {
          // Ignore parse errors
        }
      }
      
      // Try user object
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          const token = user.token || user.accessToken || user.access_token;
          if (token) {
            return token;
          }
        } catch {
          // Ignore parse errors
        }
      }
    }
    return null;
  }, []);

  // Track current token to detect changes
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  // Update token when it changes in localStorage
  useEffect(() => {
    const checkToken = () => {
      const token = getAuthToken();
      // Only update if token actually changed (not just a re-read of the same token)
      if (token !== tokenRef.current) {
        // Only log and update if there's a meaningful change
        if (tokenRef.current === null && token !== null) {
          // Initial token set - don't log
          tokenRef.current = token;
          setCurrentToken(token);
        } else if (tokenRef.current !== null && token === null) {
          // Token removed (logout)
          console.log('[NotificationSocketIO] Token removed, will disconnect WebSocket');
          tokenRef.current = null;
          setCurrentToken(null);
        } else if (token !== null && tokenRef.current !== null && token !== tokenRef.current) {
          // Token actually changed (re-login with new token)
          console.log('[NotificationSocketIO] Token changed, will reconnect WebSocket');
          tokenRef.current = token;
          setCurrentToken(token);
        } else {
          // No change, just update ref silently
          tokenRef.current = token;
        }
      }
    };

    // Check immediately
    checkToken();

    // Listen for storage changes (when token is updated after login)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'authToken' || e.key === 'auth' || e.key === 'user') {
        checkToken();
      }
    };

    // Also listen for custom events (for same-tab updates)
    const handleCustomStorageChange = () => {
      checkToken();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('authTokenChanged', handleCustomStorageChange);

    // Poll for token changes (fallback for same-tab updates) - reduced frequency
    // Only poll every 30 seconds to avoid unnecessary checks
    const interval = setInterval(checkToken, 30000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('authTokenChanged', handleCustomStorageChange);
      clearInterval(interval);
    };
  }, [getAuthToken]);

  // Track if we're already connecting to prevent loops
  const isConnectingRef = useRef(false);
  const socketRef = useRef<Socket | null>(null);

  // Initialize socket connection
  useEffect(() => {
    if (!enabled) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Use currentToken from state (which updates when token changes)
    const token = currentToken || getAuthToken();
    
    if (!token) {
      console.warn('[NotificationSocketIO] No auth token available - WebSocket will not connect');
      setIsConnecting(false);
      setError(new Error('No authentication token found'));
      callbacksRef.current.onError?.(new Error('No authentication token found'));
      return;
    }

    // If socket exists and is connected with the same token, don't reconnect
    if (socketRef.current && socketRef.current.connected && socketRef.current.auth?.token === token) {
      return;
    }

    // If socket exists but token changed, disconnect first
    if (socketRef.current && socketRef.current.auth?.token !== token) {
      console.log('[NotificationSocketIO] Token changed, reconnecting WebSocket with new token');
      socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    }

    // If already connecting, don't start another connection
    if (isConnectingRef.current && socketRef.current) {
      return;
    }

    // If socket exists and is connecting/connected, don't create a new one
    if (socketRef.current && (socketRef.current.connecting || socketRef.current.connected)) {
      return;
    }

    isConnectingRef.current = true;
    setIsConnecting(true);
    setError(null);

    console.log('🔌 [NotificationSocketIO] Attempting to connect to WebSocket...');
    console.log('🔑 [NotificationSocketIO] Token found:', token.substring(0, 20) + '...');
    
    const socketUrl = getSocketIOUrl();
    const fullUrl = `${socketUrl}/notifications`;
    console.log('🌐 [NotificationSocketIO] Connecting to:', fullUrl);
    console.log('💡 [NotificationSocketIO] If connection fails, check:');
    console.log('   1. API server is running on', socketUrl);
    console.log('   2. WebSocket gateway is enabled in API');
    console.log('   3. CORS allows connections from', window.location.origin);
    
    const newSocket = io(fullUrl, {
      transports: ['websocket', 'polling'],
      auth: {
        token,
      },
      query: {
        token,
      },
      reconnection: true,
      reconnectionDelay: 3000,
      reconnectionAttempts: 10,
      reconnectionDelayMax: 10000,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('%c✅ [NotificationSocketIO] Connected to WebSocket', 'color: green; font-weight: bold; font-size: 14px;');
      console.log('📡 [NotificationSocketIO] Ready to receive real-time notifications');
      isConnectingRef.current = false;
      setIsConnected(true);
      setIsConnecting(false);
      setError(null);
      callbacksRef.current.onOpen?.();
    });

    newSocket.on('disconnect', (reason) => {
      console.warn('%c⚠️ [NotificationSocketIO] Disconnected:', 'color: orange; font-weight: bold;', reason);
      
      // If disconnected due to authentication error, provide helpful message
      if (reason === 'io server disconnect' || reason === 'transport close') {
        // Check if we have a token - if disconnect happens immediately after connection attempt,
        // it's likely an auth error
        const hasToken = getAuthToken();
        if (hasToken && !isConnectingRef.current) {
          // This might be an auth error - log helpful message
          console.warn('%c⚠️ [NotificationSocketIO] Disconnected by server - possible authentication issue', 'color: orange; font-weight: bold;');
          console.warn('💡 [NotificationSocketIO] If you see "invalid signature" in API logs, your token is invalid.');
          console.warn('%c💡 [NotificationSocketIO] Solution: Log out and log back in to refresh your token.', 'color: yellow; font-weight: bold;');
        }
      }
      
      isConnectingRef.current = false;
      setIsConnected(false);
      setIsConnecting(false);
      callbacksRef.current.onClose?.();
    });

    newSocket.on('connect_error', (err) => {
      const socketUrl = getSocketIOUrl();
      console.error('%c❌ [NotificationSocketIO] Connection error:', 'color: red; font-weight: bold; font-size: 14px;', err.message);
      console.error('💡 [NotificationSocketIO] Attempted to connect to:', `${socketUrl}/notifications`);
      
      // Check if it's an authentication error (invalid token signature)
      // The server disconnects immediately on auth errors, so we won't see a connect_error
      // But we can check the error message for clues
      if (err.message?.includes('invalid') || err.message?.includes('unauthorized') || err.message?.includes('token')) {
        console.error('%c🔒 [NotificationSocketIO] Authentication error detected!', 'color: orange; font-weight: bold; font-size: 14px;');
        console.error('💡 [NotificationSocketIO] Your authentication token is invalid or expired.');
        console.error('💡 [NotificationSocketIO] This usually means:');
        console.error('   1. Token was created with a different JWT_SECRET');
        console.error('   2. Token has expired');
        console.error('   3. Token is corrupted');
        console.error('%c💡 [NotificationSocketIO] Solution: Log out and log back in to get a fresh token.', 'color: yellow; font-weight: bold; font-size: 14px;');
      } else {
        console.error('💡 [NotificationSocketIO] Possible causes:');
        console.error(`   1. API server not running on ${socketUrl}`);
        console.error('   2. Invalid authentication token');
        console.error('   3. CORS/network issues');
        console.error('   4. WebSocket gateway not configured in API');
        console.error('   5. Firewall blocking WebSocket connections');
        console.error('💡 [NotificationSocketIO] To fix:');
        console.error(`   - Check if API server is running: curl ${socketUrl}/api/docs`);
        console.error('   - Check API server logs for WebSocket gateway errors');
      }
      
      isConnectingRef.current = false;
      setIsConnecting(false);
      const error = new Error(err.message || 'WebSocket connection failed');
      setError(error);
      callbacksRef.current.onError?.(error);
    });

    newSocket.on('message', (message: any) => {
      console.log('%c📨 [NotificationSocketIO] Received message:', 'color: blue; font-weight: bold;', message.type, message.data);
      try {
        switch (message.type) {
          case 'notification':
            if (message.data?.notification) {
              console.log('%c🔔 [NotificationSocketIO] Processing notification:', 'color: green; font-weight: bold; font-size: 14px;', message.data.notification);
              callbacksRef.current.onNotification?.(message.data.notification);
            }
            if (message.data?.count !== undefined) {
              console.log('📊 [NotificationSocketIO] Unread count update:', message.data.count);
              callbacksRef.current.onUnreadCountUpdate?.(message.data.count);
            }
            break;

          case 'notification_read':
            if (message.data?.notificationId) {
              callbacksRef.current.onNotificationRead?.(message.data.notificationId);
            }
            if (message.data?.count !== undefined) {
              callbacksRef.current.onUnreadCountUpdate?.(message.data.count);
            }
            break;

          case 'notification_deleted':
            if (message.data?.notificationId) {
              callbacksRef.current.onNotificationDeleted?.(message.data.notificationId);
            }
            if (message.data?.count !== undefined) {
              callbacksRef.current.onUnreadCountUpdate?.(message.data.count);
            }
            break;

          case 'unread_count_update':
            if (message.data?.count !== undefined) {
              console.log('📊 [NotificationSocketIO] Unread count update:', message.data.count);
              callbacksRef.current.onUnreadCountUpdate?.(message.data.count);
            }
            break;

          case 'pong':
            // Server responded to ping
            break;

          default:
            console.warn('[NotificationSocketIO] Unknown message type:', message.type);
        }
      } catch (err) {
        console.error('[NotificationSocketIO] Error handling message:', err);
      }
    });

    // Handle ping/pong
    const pingInterval = setInterval(() => {
      if (newSocket.connected) {
        newSocket.emit('ping', {});
      }
    }, 30000);

    return () => {
      clearInterval(pingInterval);
      isConnectingRef.current = false;
      if (newSocket) {
        newSocket.off('connect');
        newSocket.off('disconnect');
        newSocket.off('connect_error');
        newSocket.off('message');
        newSocket.disconnect();
      }
      if (socketRef.current === newSocket) {
        socketRef.current = null;
      }
      setSocket(null);
      setIsConnected(false);
      setIsConnecting(false);
    };
  }, [enabled, currentToken, getAuthToken]);

  const markAsRead = useCallback(
    (notificationId: string) => {
      if (socket && socket.connected) {
        socket.emit('mark_read', { notificationId });
      } else {
        // Fallback to API
        api.markNotificationAsRead(notificationId).catch((err) => {
          console.error('Error marking notification as read:', err);
        });
      }
    },
    [socket],
  );

  const markAllAsRead = useCallback(() => {
    if (socket && socket.connected) {
      socket.emit('mark_all_read', {});
    } else {
      // Fallback to API
      api.markAllNotificationsAsRead().catch((err) => {
        console.error('Error marking all notifications as read:', err);
      });
    }
  }, [socket]);

  const reconnect = useCallback(() => {
    if (socket) {
      socket.connect();
    }
  }, [socket]);

  const disconnect = useCallback(() => {
    if (socket) {
      socket.disconnect();
    }
  }, [socket]);

  return {
    socket,
    isConnected,
    isConnecting,
    error,
    reconnect,
    disconnect,
    markAsRead,
    markAllAsRead,
  };
}

