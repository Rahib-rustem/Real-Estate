import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, CustomerNotificationCategory } from '@apartments/database';
import { CustomerNotificationService } from './customer-notification.service';

@ApiTags('notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CustomerNotificationController {
  constructor(
    private readonly notificationService: CustomerNotificationService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get my notifications' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'category', required: false, enum: CustomerNotificationCategory })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  async getMyNotifications(
    @CurrentUser() user: Customer,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('category') category?: CustomerNotificationCategory,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.notificationService.getCustomerNotifications(user.id, {
      unreadOnly: unreadOnly === 'true',
      category,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async getUnreadCount(@CurrentUser() user: Customer) {
    const count = await this.notificationService.getUnreadCount(user.id);
    return { count };
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(
    @CurrentUser() user: Customer,
    @Param('id') id: string,
  ) {
    const notification = await this.notificationService.markAsRead(id, user.id);
    if (!notification) {
      return { success: false, message: 'Notification not found' };
    }
    return { success: true, notification };
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@CurrentUser() user: Customer) {
    const count = await this.notificationService.markAllAsRead(user.id);
    return { success: true, markedCount: count };
  }
}
