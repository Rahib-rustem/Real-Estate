import { Controller, Get, Put, Delete, Param, Query, UseGuards, Body, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { AdminUser } from '@apartments/database';
import { AdminNotificationService } from '../../notifications/admin-notification.service';
import { NotificationCategory } from '@apartments/database';

import { getErrorMessage } from '../../common/types/errors.types';
@ApiTags('admin')
@Controller('admin/notifications')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class NotificationsAdminController {
  constructor(private readonly notificationService: AdminNotificationService) {}

  @Get()
  @ApiOperation({ summary: 'Get admin notifications' })
  async getNotifications(
    @CurrentUser() user: AdminUser,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('read') read?: string,
    @Query('category') category?: NotificationCategory,
    @Query('type') type?: string,
    @Query('metadataSource') metadataSource?: string,
  ) {
    try {
      const result = await this.notificationService.getNotifications(user.id, {
        limit: limit ? parseInt(limit, 10) : 50, // Default to 50 if not specified
        offset: offset ? parseInt(offset, 10) : 0,
        read: read === 'true' ? true : read === 'false' ? false : undefined,
        category,
        type,
        metadataSource,
      });

      console.log(
        `📬 Fetched ${result.notifications.length} notifications for admin ${user.id} (total: ${result.total})`,
      );

      return {
        notifications: result.notifications.map((n) => ({
          id: n.id,
          type: n.type,
          category: n.category,
          title: n.title,
          message: n.message,
          read: n.read,
          createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : n.createdAt,
          link: n.link,
          metadata: n.metadata,
        })),
        total: result.total,
      };
    } catch (error: unknown) {
      console.error('Error getting notifications:', error);
      throw error;
    }
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async getUnreadCount(
    @CurrentUser() user: AdminUser,
    @Query('categories') categories?: string,
  ) {
    const categoryList = categories
      ? categories.split(',').map(c => c.trim()).filter(Boolean)
      : undefined;
    const count = await this.notificationService.getUnreadCount(user.id, categoryList);
    return { count };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single notification by ID' })
  async getNotification(@CurrentUser() user: AdminUser, @Param('id') id: string) {
    const notification = await this.notificationService.getNotificationById(id, user.id);
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }
    return {
      id: notification.id,
      type: notification.type,
      category: notification.category,
      title: notification.title,
      message: notification.message,
      read: notification.read,
      createdAt:
        notification.createdAt instanceof Date
          ? notification.createdAt.toISOString()
          : notification.createdAt,
      readAt:
        notification.readAt instanceof Date
          ? notification.readAt.toISOString()
          : notification.readAt,
      link: notification.link,
      metadata: notification.metadata,
    };
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@CurrentUser() user: AdminUser, @Param('id') id: string) {
    const notification = await this.notificationService.markAsRead(id, user.id);
    return {
      id: notification.id,
      read: notification.read,
      readAt: notification.readAt,
    };
  }

  @Put('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@CurrentUser() user: AdminUser) {
    const count = await this.notificationService.markAllAsRead(user.id);
    return { count };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  async deleteNotification(@CurrentUser() user: AdminUser, @Param('id') id: string) {
    await this.notificationService.deleteNotification(id, user.id);
    return { success: true };
  }
}
