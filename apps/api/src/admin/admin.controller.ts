import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '@apartments/database';
import { ListingStatus, ProfileData } from '@apartments/shared';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('me/is-admin')
  @ApiOperation({ summary: 'Check if current user is admin' })
  async checkIsAdmin(@CurrentUser() user: User): Promise<{ isAdmin: boolean }> {
    const isAdmin = await this.adminService.isUserAdmin(user.id);
    return { isAdmin };
  }

  @Get('moderation-queue')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get moderation queue' })
  async getModerationQueue(@Query('status') status?: ListingStatus) {
    return this.adminService.getModerationQueue(status);
  }

  @Post('listings/:id/approve')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Approve a listing' })
  async approveListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('comment') comment?: string,
  ) {
    return this.adminService.approveListing(id, user.id, comment);
  }

  @Post('listings/:id/reject')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Reject a listing' })
  async rejectListing(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body('reason') reason: string,
  ) {
    return this.adminService.rejectListing(id, user.id, reason);
  }

  @Get('audit-logs')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get audit logs' })
  async getAuditLogs(
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getAuditLogs(entityType, entityId, limit);
  }

  // User Management Endpoints
  @Get('users')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get all users' })
  async getAllUsers() {
    return this.adminService.getAllUsers();
  }

  @Post('users')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Create a new user' })
  async createUser(
    @Body() data: { mobileNumber: string; profileData?: ProfileData; isVerified?: boolean },
    @CurrentUser() admin: User,
  ) {
    const user = await this.adminService.createUser(data);
    
    // Log audit
    await this.adminService.logAction(admin.id, 'user.created', 'user', user.id, {
      mobileNumber: user.mobileNumber,
    });

    return user;
  }

  @Post('users/:userId/assign-role')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Assign role to a user' })
  async assignRoleToUser(
    @Param('userId') userId: string,
    @Body('roleId') roleId: string,
    @CurrentUser() admin: User,
  ) {
    return this.adminService.assignRoleToUser(userId, roleId, admin.id);
  }

  @Get('roles')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get all roles' })
  async getAllRoles() {
    return this.adminService.getAllRoles();
  }

  @Get('permissions')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get all permissions' })
  async getAllPermissions() {
    return this.adminService.getAllPermissions();
  }
}

