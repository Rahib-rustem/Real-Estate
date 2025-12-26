import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersAdminService } from '../services/users-admin.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import {
  ActivityType,
  SuspensionType,
  SuspensionReason,
  CommunicationType,
  CommunicationStatus,
} from '@apartments/database';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class UsersAdminController {
  constructor(private readonly usersService: UsersAdminService) {}

  // ==================== USER ACTIVITY LOGS ====================

  @Get(':userId/activity-logs')
  @RequirePermission('users.read')
  async getUserActivityLogs(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('activityType') activityType?: ActivityType,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.usersService.getUserActivityLogs(userId, {
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      activityType,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }

  @Post(':userId/activity-logs')
  @RequirePermission('users.update')
  async logUserActivity(
    @Param('userId') userId: string,
    @Body()
    activityData: {
      activityType: ActivityType;
      description?: string;
      ipAddress?: string;
      userAgent?: string;
      metadata?: Record<string, any>;
    },
  ) {
    return this.usersService.logUserActivity({
      customerId: userId,
      ...activityData,
    });
  }

  // ==================== USER STATISTICS ====================

  @Get(':userId/statistics')
  @RequirePermission('users.read')
  async getUserStatistics(@Param('userId') userId: string) {
    return this.usersService.getUserStatistics(userId);
  }

  // ==================== BAN/SUSPEND FUNCTIONALITY ====================

  @Post(':userId/suspend')
  @RequirePermission('users.suspend')
  async suspendUser(
    @Param('userId') userId: string,
    @Request() req,
    @Body()
    suspensionData: {
      suspensionType: SuspensionType;
      reason: SuspensionReason;
      reasonDetails?: string;
      startsAt?: string;
      endsAt?: string;
    },
  ) {
    return this.usersService.suspendUser({
      customerId: userId,
      suspensionType: suspensionData.suspensionType,
      reason: suspensionData.reason,
      reasonDetails: suspensionData.reasonDetails,
      startsAt: suspensionData.startsAt ? new Date(suspensionData.startsAt) : undefined,
      endsAt: suspensionData.endsAt ? new Date(suspensionData.endsAt) : undefined,
      suspendedById: req.user.id,
    });
  }

  @Patch('suspensions/:suspensionId/lift')
  @RequirePermission('users.suspend')
  async liftSuspension(
    @Param('suspensionId') suspensionId: string,
    @Request() req,
    @Body('liftReason') liftReason?: string,
  ) {
    return this.usersService.liftSuspension(suspensionId, req.user.id, liftReason);
  }

  @Get(':userId/suspensions')
  @RequirePermission('users.read')
  async getUserSuspensions(
    @Param('userId') userId: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.usersService.getUserSuspensions(
      userId,
      includeInactive === 'true',
    );
  }

  @Get(':userId/is-suspended')
  @RequirePermission('users.read')
  async isUserSuspended(@Param('userId') userId: string) {
    const isSuspended = await this.usersService.isUserSuspended(userId);
    return { isSuspended };
  }

  // ==================== COMMUNICATION TOOLS ====================

  @Post(':userId/communications')
  @RequirePermission('users.communicate')
  async sendCommunication(
    @Param('userId') userId: string,
    @Request() req,
    @Body()
    communicationData: {
      type: CommunicationType;
      subject?: string;
      message: string;
      templateId?: string;
      metadata?: Record<string, any>;
    },
  ) {
    return this.usersService.sendCommunication({
      customerId: userId,
      ...communicationData,
      sentById: req.user.id,
    });
  }

  @Get(':userId/communications')
  @RequirePermission('users.read')
  async getUserCommunications(
    @Param('userId') userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: CommunicationType,
    @Query('status') status?: CommunicationStatus,
  ) {
    return this.usersService.getUserCommunications(userId, {
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      type,
      status,
    });
  }

  @Get('communications/statistics')
  @RequirePermission('users.read')
  async getCommunicationStatistics() {
    return this.usersService.getCommunicationStatistics();
  }
}
