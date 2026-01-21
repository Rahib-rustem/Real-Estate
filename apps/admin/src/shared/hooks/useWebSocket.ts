import { useEffect, useRef, useState, useCallback } from 'react';

export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp?: string;
}

export interface UseWebSocketOptions {
  url: string;
  enabled?: boolean;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  onMessage?: (message: WebSocketMessage) => void;
  onError?: (error: Event) => void;
  onOpen?: () => void;
  onClose?: () => void;
  protocols?: string[];
}

export interface UseWebSocketReturn {
  socket: WebSocket | null;
  isConnected: boolean;
  isConnecting: boolean;
  error: Error | null;
  send: (message: WebSocketMessage) => void;
  reconnect: () => void;
  disconnect: () => void;
}

export function useWebSocket({
  url,
  enabled = true,
  reconnectInterval = 3000,
  maxReconnectAttempts = 10,
  onMessage,
  onError,
  onOpen,
  onClose,
  protocols,
}: UseWebSocketOptions): UseWebSocketReturn {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const shouldReconnectRef = useRef(true);
  const urlRef = useRef(url);
  const optionsRef = useRef({ onMessage, onError, onOpen, onClose, protocols });

  // Update refs when options change
  useEffect(() => {
    urlRef.current = url;
    optionsRef.current = { onMessage, onError, onOpen, onClose, protocols };
  }, [url, onMessage, onError, onOpen, onClose, protocols]);

  const connect = useCallback(() => {
    if (!enabled || socket?.readyState === WebSocket.OPEN) {
      return;
    }

    if (socket?.readyState === WebSocket.CONNECTING) {
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const ws = new WebSocket(urlRef.current, optionsRef.current.protocols);

      ws.onopen = () => {
        console.log('[WebSocket] Connected');
        setIsConnected(true);
        setIsConnecting(false);
        reconnectAttemptsRef.current = 0;
        setError(null);
        optionsRef.current.onOpen?.();
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          console.log('[WebSocket] Message received:', message);
          optionsRef.current.onMessage?.(message);
        } catch (err) {
          console.error('[WebSocket] Error parsing message:', err);
          setError(new Error('Failed to parse WebSocket message'));
        }
      };

      ws.onerror = (event) => {
        // Only log error, don't set error state if backend is not available
        // This prevents showing errors when WebSocket server is not implemented yet
        console.debug('[WebSocket] Connection error (backend may not be available):', event);
        setIsConnecting(false);
        // Only call onError if explicitly provided, otherwise silently fail
        if (optionsRef.current.onError) {
          optionsRef.current.onError(event);
        }
      };

      ws.onclose = (event) => {
        // Don't log normal closures or connection refused (backend not available)
        if (event.code !== 1000 && event.code !== 1006) {
          console.log('[WebSocket] Closed:', event.code, event.reason);
        }
        setIsConnected(false);
        setIsConnecting(false);
        setSocket(null);
        optionsRef.current.onClose?.();

        // Only attempt to reconnect if not a normal closure, not connection refused, and reconnection is enabled
        if (
          shouldReconnectRef.current &&
          enabled &&
          event.code !== 1000 && // Not a normal closure
          event.code !== 1006 && // Not connection refused (backend not available)
          reconnectAttemptsRef.current < maxReconnectAttempts
        ) {
          reconnectAttemptsRef.current += 1;
          const delay = reconnectInterval * reconnectAttemptsRef.current;
          console.debug(
            `[WebSocket] Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current}/${maxReconnectAttempts})`
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            if (shouldReconnectRef.current) {
              connect();
            }
          }, delay);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts && event.code !== 1006) {
          // Only set error if it's not a connection refused (backend not available)
          setError(new Error('Max reconnection attempts reached'));
        }
      };

      setSocket(ws);
    } catch (err) {
      console.error('[WebSocket] Connection error:', err);
      setError(err instanceof Error ? err : new Error('Failed to create WebSocket connection'));
      setIsConnecting(false);
    }
  }, [enabled, socket, reconnectInterval, maxReconnectAttempts]);

  const send = useCallback(
    (message: WebSocketMessage) => {
      if (socket?.readyState === WebSocket.OPEN) {
        try {
          const messageWithTimestamp = {
            ...message,
            timestamp: new Date().toISOString(),
          };
          socket.send(JSON.stringify(messageWithTimestamp));
          console.log('[WebSocket] Message sent:', messageWithTimestamp);
        } catch (err) {
          console.error('[WebSocket] Error sending message:', err);
          setError(err instanceof Error ? err : new Error('Failed to send WebSocket message'));
        }
      } else {
        console.warn('[WebSocket] Cannot send message: socket not connected');
        setError(new Error('WebSocket is not connected'));
      }
    },
    [socket]
  );

  const reconnect = useCallback(() => {
    shouldReconnectRef.current = true;
    reconnectAttemptsRef.current = 0;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (socket) {
      socket.close();
    }
    connect();
  }, [socket, connect]);

  const disconnect = useCallback(() => {
    shouldReconnectRef.current = false;
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (socket) {
      socket.close(1000, 'Client disconnect');
    }
    setSocket(null);
    setIsConnected(false);
    setIsConnecting(false);
  }, [socket]);

  useEffect(() => {
    if (enabled) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [enabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socket) {
        socket.close();
      }
    };
  }, []);

  return {
    socket,
    isConnected,
    isConnecting,
    error,
    send,
    reconnect,
    disconnect,
  };
}

