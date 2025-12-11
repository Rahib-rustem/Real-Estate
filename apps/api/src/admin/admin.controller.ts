import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, AdminUser } from '@apartments/database';
import { ListingStatus, ProfileData } from '@apartments/shared';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('me/is-admin')
  @ApiOperation({ summary: 'Check if current user is admin' })
  async checkIsAdmin(@CurrentUser() user: Customer | AdminUser): Promise<{ isAdmin: boolean }> {
    const isAdmin = await this.adminService.isUserAdmin(user.id);
    return { isAdmin };
  }

  @Get('me/is-super-admin')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Check if current user is super admin' })
  async checkIsSuperAdmin(@CurrentUser() user: Customer | AdminUser): Promise<{ isSuperAdmin: boolean }> {
    const isSuperAdmin = await this.adminService.isUserSuperAdmin(user.id);
    return { isSuperAdmin };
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
    @CurrentUser() user: Customer | AdminUser,
    @Body('comment') comment?: string,
  ) {
    return this.adminService.approveListing(id, user.id, comment);
  }

  @Post('listings/:id/reject')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Reject a listing' })
  async rejectListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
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
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) || 100 : 100;
    return this.adminService.getAuditLogs(entityType, entityId, limitNum);
  }

  // Admin User Management Endpoints (separate from public users)
  @Get('admin-users')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get all admin users' })
  async getAllAdminUsers() {
    return this.adminService.getAllAdminUsers();
  }

  @Get('public-users')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get all public users (customers)' })
  async getAllPublicUsers() {
    return this.adminService.getAllPublicUsers();
  }

  @Post('admin-users')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Create a new admin user' })
  async createAdminUser(
    @Body() data: { mobileNumber: string; password: string; profileData?: ProfileData },
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const adminUser = await this.adminService.createAdminUser(data);

    // Log audit
    await this.adminService.logAction(admin.id, 'admin_user.created', 'admin_user', adminUser.id, {
      mobileNumber: adminUser.mobileNumber,
    });

    return adminUser;
  }

  @Post('admin-users/:adminUserId/assign-role')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Assign role to an admin user' })
  async assignRoleToAdminUser(
    @Param('adminUserId') adminUserId: string,
    @Body('roleId') roleId: string,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.adminService.assignRoleToAdminUser(adminUserId, roleId, admin.id);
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
