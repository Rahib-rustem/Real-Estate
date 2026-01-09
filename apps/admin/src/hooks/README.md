# WebSocket Hooks Documentation

## Overview

This directory contains professional WebSocket hooks for real-time communication in the admin panel.

## Hooks

### `useWebSocket`

A generic, production-ready WebSocket hook with automatic reconnection, error handling, and connection management.

**Features:**
- Automatic reconnection with exponential backoff
- Connection state management
- Error handling
- Message sending/receiving
- Cleanup on unmount
- Configurable options

**Usage:**
```typescript
const { socket, isConnected, isConnecting, error, send, reconnect, disconnect } = useWebSocket({
  url: 'wss://example.com/ws',
  enabled: true,
  reconnectInterval: 3000,
  maxReconnectAttempts: 10,
  onMessage: (message) => {
    console.log('Received:', message);
  },
  onError: (error) => {
    console.error('WebSocket error:', error);
  },
  onOpen: () => {
    console.log('Connected');
  },
  onClose: () => {
    console.log('Disconnected');
  },
});
```

### `useNotificationWebSocket`

A specialized hook for notification system using WebSocket.

**Features:**
- Automatic ping/pong for connection keepalive
- Notification-specific message handling
- Mark as read/deleted functionality
- Unread count synchronization
- Error handling and reconnection

**Usage:**
```typescript
const {
  isConnected,
  isConnecting,
  error,
  reconnect,
  disconnect,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} = useNotificationWebSocket({
  enabled: true,
  onNotification: (notification) => {
    // Handle new notification
  },
  onNotificationRead: (notificationId) => {
    // Handle notification read
  },
  onNotificationDeleted: (notificationId) => {
    // Handle notification deleted
  },
  onUnreadCountUpdate: (count) => {
    // Handle unread count update
  },
  onError: (error) => {
    // Handle error
  },
});
```

## WebSocket Message Format

### Notification Message
```typescript
{
  type: 'notification',
  data: {
    notification: {
      id: string;
      type: 'info' | 'success' | 'warning' | 'error';
      category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
      title: string;
      message: string;
      read: boolean;
      createdAt: string;
      link?: string;
      metadata?: Record<string, any>;
    },
    count?: number; // Unread count
  },
  timestamp: string;
}
```

### Notification Read Message
```typescript
{
  type: 'notification_read',
  data: {
    notificationId: string; // 'all' for mark all as read
    count?: number; // Updated unread count
  },
  timestamp: string;
}
```

### Notification Deleted Message
```typescript
{
  type: 'notification_deleted',
  data: {
    notificationId: string;
    count?: number; // Updated unread count
  },
  timestamp: string;
}
```

### Ping/Pong Messages
```typescript
// Client sends:
{ type: 'ping', data: {} }

// Server responds:
{ type: 'pong', data: {} }
```

## Backend Requirements

The backend should implement a WebSocket server at `/api/notifications/ws` that:

1. **Authentication:** Validates JWT token from connection headers or query params
2. **Message Handling:** Handles ping/pong, notification_read, notification_deleted messages
3. **Broadcasting:** Sends notifications to connected clients in real-time
4. **State Sync:** Sends current unread count on connection
5. **Error Handling:** Sends error messages for invalid requests

### Example NestJS WebSocket Gateway

```typescript
@WebSocketGateway({
  namespace: '/notifications',
  cors: { origin: '*' },
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  async handleConnection(client: Socket) {
    // Authenticate client
    const token = client.handshake.auth.token || client.handshake.query.token;
    // Validate token and get user
    // Store client with user ID
  }

  async handleDisconnect(client: Socket) {
    // Remove client from active connections
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket) {
    return { type: 'pong', data: {} };
  }

  @SubscribeMessage('notification_read')
  async handleNotificationRead(client: Socket, payload: { notificationId: string }) {
    // Mark notification as read
    // Broadcast updated count to client
  }

  // Method to send notification to specific user
  sendNotificationToUser(userId: string, notification: Notification) {
    // Find client for user and emit
    this.server.to(`user:${userId}`).emit('message', {
      type: 'notification',
      data: { notification },
    });
  }
}
```

## Connection States

- **Connecting:** WebSocket is establishing connection
- **Connected:** WebSocket is open and ready
- **Disconnected:** WebSocket is closed (normal or error)
- **Reconnecting:** Attempting to reconnect after disconnection

## Error Handling

The hooks handle various error scenarios:
- Connection failures
- Message parsing errors
- Network timeouts
- Server errors
- Authentication failures

Errors are exposed through the `error` state and `onError` callbacks.

## Best Practices

1. **Always check connection state** before sending messages
2. **Handle reconnection** gracefully in UI
3. **Show connection status** to users
4. **Implement fallback** to polling if WebSocket fails
5. **Clean up** on component unmount
6. **Use ping/pong** to keep connection alive
7. **Handle authentication** properly
8. **Log errors** for debugging

## Testing

To test WebSocket functionality:

1. Start backend WebSocket server
2. Open browser DevTools → Network → WS
3. Check WebSocket connection status
4. Send test notifications from backend
5. Verify real-time updates in UI

