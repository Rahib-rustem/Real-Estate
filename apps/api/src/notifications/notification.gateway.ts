import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminNotificationService } from './admin-notification.service';
import { AdminNotification } from '@apartments/database';

import { getErrorMessage } from '../common/types/errors.types';
interface AuthenticatedSocket extends Socket {
  userId?: string;
  isAdmin?: boolean;
}

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
      : process.env.NODE_ENV === 'production'
        ? [] // Production: No defaults - must be explicitly configured
        : process.env.CORS_ORIGIN_DEV
          ? process.env.CORS_ORIGIN_DEV.split(',').map((origin) => origin.trim())
          : [
              // Development defaults (fallback only if CORS_ORIGIN_DEV not set)
              `${process.env.ADMIN_URL || 'http://localhost:9000'}`,
              `${process.env.ADMIN_URL_PROD || process.env.ADMIN_URL || 'http://localhost:9001'}`,
              `${process.env.PUBLIC_URL || 'http://localhost:9004'}`,
              `${process.env.PUBLIC_URL_PROD || process.env.PUBLIC_URL || 'http://localhost:9005'}`,
            ],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationGateway.name);
  private readonly connectedClients = new Map<string, AuthenticatedSocket>(); // userId -> socket

  constructor(
    private readonly jwtService: JwtService,
    private readonly notificationService: AdminNotificationService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    let userId: string | null = null;
    let connectionEstablished = false; // Track if connection was successfully established

    try {
      this.logger.log(`🔌 [NotificationGateway] New connection attempt from client ${client.id}`);

      // Extract token from handshake
      const token =
        client.handshake.auth?.token ||
        client.handshake.query?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        this.logger.warn(`❌ [NotificationGateway] Client ${client.id} connected without token`);
        client.disconnect();
        return;
      }

      this.logger.debug(`🔑 [NotificationGateway] Token found for client ${client.id}`);

      // Verify JWT token
      let payload: { sub?: string; id?: string; userId?: string };
      try {
        payload = this.jwtService.verify(token as string);
        this.logger.debug(
          `✅ [NotificationGateway] Token verified successfully for client ${client.id}`,
        );
      } catch (error: unknown) {
        this.logger.error(
          `❌ [NotificationGateway] Invalid token for client ${client.id}:`,
          getErrorMessage(error),
        );
        this.logger.error(`❌ [NotificationGateway] Token error type: ${(error as Error).name}`);
        this.logger.error(
          `❌ [NotificationGateway] Token preview: ${(token as string).substring(0, 50)}...`,
        );

        // Provide helpful error message based on error type
        if ((error as Error).name === 'JsonWebTokenError') {
          if (getErrorMessage(error)?.includes('signature')) {
            this.logger.error(
              `🔒 [NotificationGateway] Token signature invalid - JWT_SECRET mismatch or token corrupted`,
            );
            this.logger.error(
              `💡 [NotificationGateway] Check if JWT_SECRET matches between token creation and verification`,
            );
          } else if (getErrorMessage(error)?.includes('malformed')) {
            this.logger.error(`🔒 [NotificationGateway] Token is malformed - check token format`);
          }
        } else if ((error as Error).name === 'TokenExpiredError') {
          this.logger.error(`🔒 [NotificationGateway] Token has expired - user needs to re-login`);
        }

        // Only disconnect on auth errors
        client.disconnect();
        return;
      }

      // Get user ID from payload
      userId = payload.sub || payload.id || payload.userId;
      if (!userId) {
        this.logger.warn(`❌ [NotificationGateway] Client ${client.id} token missing user ID`);
        // This is an auth error, disconnect
        client.disconnect();
        return;
      }

      // Store client with user ID
      client.userId = userId;
      client.isAdmin = true;
      this.connectedClients.set(userId, client);

      // Join user-specific room
      client.join(`admin:${userId}`);

      this.logger.log(
        `✅ [NotificationGateway] Admin user ${userId} connected (socket: ${client.id})`,
      );
      this.logger.log(
        `📊 [NotificationGateway] Total connected admins: ${this.connectedClients.size}`,
      );

      // Mark connection as established - NEVER disconnect after this point
      connectionEstablished = true;
      this.logger.log(
        `🔒 [NotificationGateway] Connection protection enabled for ${client.id} - will NOT disconnect on errors`,
      );

      // Connection is now established (userId is set) - any errors after this should NOT disconnect

      // Send initial unread count (with error handling)
      // Use setTimeout to ensure connection is fully established before sending data
      // Wrap in try-catch to prevent unhandled promise rejections
      // Capture userId in closure to ensure it's available
      const capturedUserId = userId;
      const capturedConnectionEstablished = connectionEstablished;
      setTimeout(() => {
        (async () => {
          try {
            if (!client.connected) {
              this.logger.debug(
                `⚠️ [NotificationGateway] Client ${client.id} disconnected before unread count fetch`,
              );
              return;
            }

            if (!capturedUserId) {
              this.logger.warn(
                `⚠️ [NotificationGateway] userId is null in unread count setTimeout`,
              );
              return;
            }

            // CRITICAL: Never throw errors that could cause disconnect - connection is established
            try {
              const unreadCount = await this.notificationService.getUnreadCount(capturedUserId);
              this.logger.debug(
                `📊 [NotificationGateway] Unread count for ${capturedUserId}: ${unreadCount}`,
              );

              // Check if client is still connected before emitting
              if (client.connected) {
                client.emit('message', {
                  type: 'unread_count_update',
                  data: { count: unreadCount },
                  timestamp: new Date().toISOString(),
                });
              }
            } catch (serviceError: unknown) {
              // Service error - don't let it propagate, just log and send fallback
              this.logger.error(
                `❌ [NotificationGateway] Service error getting unread count for ${capturedUserId}:`,
                getErrorMessage(serviceError),
              );
              this.logger.error(
                `❌ [NotificationGateway] Service error stack:`,
                serviceError instanceof Error ? serviceError.stack : undefined,
              );
              // Don't disconnect - just send 0 as fallback
              if (client.connected) {
                try {
                  client.emit('message', {
                    type: 'unread_count_update',
                    data: { count: 0 },
                    timestamp: new Date().toISOString(),
                  });
                } catch (emitError: unknown) {
                  this.logger.error(
                    `❌ [NotificationGateway] Error emitting fallback unread count:`,
                    getErrorMessage(emitError),
                  );
                }
              }
            }
          } catch (error: unknown) {
            // Outer catch - should never happen, but be safe
            this.logger.error(
              `❌ [NotificationGateway] Outer error in unread count setTimeout:`,
              getErrorMessage(error),
            );
            this.logger.error(
              `❌ [NotificationGateway] Connection established: ${capturedConnectionEstablished}`,
            );
            // NEVER disconnect - connection is established
            if (client.connected && capturedConnectionEstablished) {
              this.logger.warn(
                `🔒 [NotificationGateway] PROTECTED: Not disconnecting ${client.id} due to error in unread count`,
              );
            }
          }
        })().catch((error: unknown) => {
          // Catch any unhandled promise rejections
          this.logger.error(
            `❌ [NotificationGateway] Unhandled error in unread count setTimeout:`,
            error,
          );
          this.logger.error(
            `❌ [NotificationGateway] Connection established: ${capturedConnectionEstablished}`,
          );
          // NEVER disconnect - connection is established
          if (client.connected && capturedConnectionEstablished) {
            this.logger.warn(
              `🔒 [NotificationGateway] PROTECTED: Not disconnecting ${client.id} due to unhandled error`,
            );
          }
        });
      }, 100); // Small delay to ensure connection is stable

      // Send recent notifications (with error handling)
      // Capture userId and connectionEstablished in closure
      const capturedUserId2 = userId;
      const capturedConnectionEstablished2 = connectionEstablished;
      setTimeout(() => {
        (async () => {
          try {
            if (!client.connected) {
              this.logger.debug(
                `⚠️ [NotificationGateway] Client ${client.id} disconnected before notifications fetch`,
              );
              return;
            }

            // Ensure userId is available (closure)
            if (!capturedUserId2) {
              this.logger.warn(
                `⚠️ [NotificationGateway] userId is null in notifications setTimeout`,
              );
              return;
            }

            // CRITICAL: Never throw errors that could cause disconnect - connection is established
            try {
              const { notifications } = await this.notificationService.getNotifications(
                capturedUserId2,
                {
                  limit: 20,
                  read: false,
                },
              );

              this.logger.debug(
                `📬 [NotificationGateway] Sending ${notifications.length} notifications to ${capturedUserId2}`,
              );

              // Check if client is still connected before emitting
              if (client.connected) {
                notifications.forEach((notification) => {
                  try {
                    client.emit('message', {
                      type: 'notification',
                      data: {
                        notification: this.formatNotification(notification),
                        count: notifications.length,
                      },
                      timestamp: new Date().toISOString(),
                    });
                  } catch (emitError: unknown) {
                    this.logger.error(
                      `❌ [NotificationGateway] Error emitting notification:`,
                      getErrorMessage(emitError),
                    );
                  }
                });
              }
            } catch (serviceError: unknown) {
              // Service error - don't let it propagate, just log
              this.logger.error(
                `❌ [NotificationGateway] Service error getting notifications for ${capturedUserId2}:`,
                getErrorMessage(serviceError),
              );
              this.logger.error(
                `❌ [NotificationGateway] Service error stack:`,
                serviceError instanceof Error ? serviceError.stack : undefined,
              );
              // Don't disconnect - just log the error
            }
          } catch (error: unknown) {
            // Outer catch - should never happen, but be safe
            this.logger.error(
              `❌ [NotificationGateway] Outer error in notifications setTimeout:`,
              getErrorMessage(error),
            );
            this.logger.error(
              `❌ [NotificationGateway] Connection established: ${capturedConnectionEstablished2}`,
            );
            // NEVER disconnect - connection is established
            if (client.connected && capturedConnectionEstablished2) {
              this.logger.warn(
                `🔒 [NotificationGateway] PROTECTED: Not disconnecting ${client.id} due to error in notifications`,
              );
            }
          }
        })().catch((error: unknown) => {
          // Catch any unhandled promise rejections
          this.logger.error(
            `❌ [NotificationGateway] Unhandled error in notifications setTimeout:`,
            error,
          );
          this.logger.error(
            `❌ [NotificationGateway] Connection established: ${capturedConnectionEstablished2}`,
          );
          // NEVER disconnect - connection is established
          if (client.connected && capturedConnectionEstablished2) {
            this.logger.warn(
              `🔒 [NotificationGateway] PROTECTED: Not disconnecting ${client.id} due to unhandled error`,
            );
          }
        });
      }, 200); // Slightly longer delay for notifications
    } catch (error: unknown) {
      this.logger.error(
        `❌ [NotificationGateway] Error handling connection for ${client.id}:`,
        error,
      );
      this.logger.error(`❌ [NotificationGateway] Error message:`, getErrorMessage(error));
      this.logger.error(`❌ [NotificationGateway] Error name:`, (error as Error).name);
      this.logger.error(
        `❌ [NotificationGateway] Error stack:`,
        error instanceof Error ? error.stack : undefined,
      );
      this.logger.error(`❌ [NotificationGateway] User ID: ${userId || 'unknown'}`);

      // CRITICAL: If connection was already established, NEVER disconnect
      // Only disconnect if it's an auth error BEFORE connection is established
      if (connectionEstablished || userId) {
        // Connection was established - keep it alive no matter what
        this.logger.warn(
          `⚠️ [NotificationGateway] Error after connection established for ${userId || 'unknown'}, keeping connection alive: ${getErrorMessage(error)}`,
        );
        this.logger.warn(
          `⚠️ [NotificationGateway] Error type: ${(error as Error).name || 'Unknown'}`,
        );
        this.logger.warn(
          `⚠️ [NotificationGateway] Connection established: ${connectionEstablished}, userId: ${userId}`,
        );

        // Send a fallback unread count to keep connection alive
        if (client.connected) {
          try {
            client.emit('message', {
              type: 'unread_count_update',
              data: { count: 0 },
              timestamp: new Date().toISOString(),
            });
            this.logger.debug(
              `✅ [NotificationGateway] Sent fallback unread count to ${client.id}`,
            );
          } catch (emitError: unknown) {
            this.logger.error(
              `❌ [NotificationGateway] Error emitting fallback message:`,
              getErrorMessage(emitError),
            );
          }
        }
        // DO NOT DISCONNECT - connection is established
        this.logger.warn(
          `🔒 [NotificationGateway] PROTECTED: Not disconnecting ${client.id} because connection was established`,
        );
        return;
      }

      // Only disconnect if it's a critical auth error AND connection wasn't established
      const isAuthError =
        getErrorMessage(error)?.includes('token') ||
        getErrorMessage(error)?.includes('unauthorized') ||
        getErrorMessage(error)?.includes('jwt') ||
        getErrorMessage(error)?.includes('invalid') ||
        (error as Error).name === 'JsonWebTokenError' ||
        (error as Error).name === 'TokenExpiredError';

      if (isAuthError) {
        this.logger.warn(
          `🔒 [NotificationGateway] Disconnecting ${client.id} due to auth error: ${getErrorMessage(error)}`,
        );
        if (client.connected) {
          client.disconnect();
        }
      } else {
        // For other errors before connection, also disconnect (shouldn't happen, but be safe)
        this.logger.warn(
          `⚠️ [NotificationGateway] Error before connection established, disconnecting: ${getErrorMessage(error)}`,
        );
        if (client.connected) {
          client.disconnect();
        }
      }
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.connectedClients.delete(client.userId);
      this.logger.log(
        `⚠️ [NotificationGateway] Admin user ${client.userId} disconnected (socket: ${client.id})`,
      );
      this.logger.log(
        `📊 [NotificationGateway] Remaining connected admins: ${this.connectedClients.size}`,
      );
    } else {
      this.logger.warn(`⚠️ [NotificationGateway] Unknown client disconnected: ${client.id}`);
    }
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: AuthenticatedSocket) {
    return {
      type: 'pong',
      data: {},
      timestamp: new Date().toISOString(),
    };
  }

  @SubscribeMessage('mark_read')
  async handleMarkAsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { notificationId: string },
  ) {
    if (!client.userId) {
      return {
        type: 'error',
        data: { message: 'Unauthorized' },
        timestamp: new Date().toISOString(),
      };
    }

    try {
      if (payload.notificationId === 'all') {
        const count = await this.notificationService.markAllAsRead(client.userId);
        const unreadCount = await this.notificationService.getUnreadCount(client.userId);

        // Notify client
        client.emit('message', {
          type: 'notification_read',
          data: {
            notificationId: 'all',
            count: unreadCount,
          },
          timestamp: new Date().toISOString(),
        });

        return {
          type: 'notification_read',
          data: {
            notificationId: 'all',
            count: unreadCount,
          },
          timestamp: new Date().toISOString(),
        };
      } else {
        await this.notificationService.markAsRead(payload.notificationId, client.userId);
        const unreadCount = await this.notificationService.getUnreadCount(client.userId);

        // Notify client
        client.emit('message', {
          type: 'notification_read',
          data: {
            notificationId: payload.notificationId,
            count: unreadCount,
          },
          timestamp: new Date().toISOString(),
        });

        return {
          type: 'notification_read',
          data: {
            notificationId: payload.notificationId,
            count: unreadCount,
          },
          timestamp: new Date().toISOString(),
        };
      }
    } catch (error: unknown) {
      this.logger.error(`Error marking notification as read:`, error);
      return {
        type: 'error',
        data: { message: getErrorMessage(error) },
        timestamp: new Date().toISOString(),
      };
    }
  }

  @SubscribeMessage('mark_all_read')
  async handleMarkAllAsRead(@ConnectedSocket() client: AuthenticatedSocket) {
    return this.handleMarkAsRead(client, { notificationId: 'all' });
  }

  /**
   * Send notification to specific admin user
   */
  async sendNotificationToUser(
    userId: string | null,
    notification: AdminNotification,
  ): Promise<void> {
    const formatted = this.formatNotification(notification);

    if (userId) {
      // Send to specific user
      const client = this.connectedClients.get(userId);
      if (client) {
        const unreadCount = await this.notificationService.getUnreadCount(userId);
        client.emit('message', {
          type: 'notification',
          data: {
            notification: formatted,
            count: unreadCount,
          },
          timestamp: new Date().toISOString(),
        });
      }
    } else {
      // Broadcast to all connected admins
      const unreadCounts = new Map<string, number>();
      const connectedCount = this.connectedClients.size;

      this.logger.log(`📡 Broadcasting notification to ${connectedCount} connected admin(s)`);

      if (connectedCount === 0) {
        this.logger.warn('⚠️ No connected admins to broadcast notification to');
      }

      for (const [uid, client] of this.connectedClients.entries()) {
        try {
          const count = await this.notificationService.getUnreadCount(uid);
          unreadCounts.set(uid, count);

          this.logger.debug(`📤 Sending notification to admin ${uid} (unread: ${count})`);

          client.emit('message', {
            type: 'notification',
            data: {
              notification: formatted,
              count,
            },
            timestamp: new Date().toISOString(),
          });

          this.logger.debug(`✅ Notification sent to admin ${uid}`);
        } catch (error) {
          this.logger.error(`❌ Error sending notification to user ${uid}:`, error);
        }
      }
    }
  }

  /**
   * Broadcast notification to all connected admins
   */
  async broadcastNotification(notification: AdminNotification): Promise<void> {
    await this.sendNotificationToUser(null, notification);
  }

  private formatNotification(notification: AdminNotification) {
    return {
      id: notification.id,
      type: notification.type,
      category: notification.category,
      title: notification.title,
      message: notification.message,
      read: notification.read,
      createdAt: notification.createdAt.toISOString(),
      link: notification.link,
      metadata: notification.metadata,
    };
  }
}
