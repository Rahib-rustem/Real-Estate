import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response } from 'express';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { PermissionGuard, RequirePermission } from './guards/permission.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Customer, AdminUser } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';
import {
  UpdatePublicUserDto,
  CreateAdminUserWithRoleDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  CreatePermissionDto,
  CreatePermissionsBatchDto,
  CreateRoleDto,
  BulkDeleteIdsDto,
} from './dto/admin.dto';
import { ListingValidationService } from '../listings/services/listing-validation.service';
import { ListingsCacheService } from '../listings/services/listings-cache.service';

@ApiTags('admin')
@Controller('admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly validationService: ListingValidationService,
    private readonly listingsCacheService: ListingsCacheService,
  ) {}

  @Get('me/is-admin')
  @ApiOperation({ summary: 'Check if current user is admin' })
  async checkIsAdmin(@CurrentUser() user: Customer | AdminUser): Promise<{ isAdmin: boolean }> {
    const isAdmin = await this.adminService.isUserAdmin(user.id);
    return { isAdmin };
  }

  @Get('me/is-super-admin')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Check if current user is super admin' })
  async checkIsSuperAdmin(
    @CurrentUser() user: Customer | AdminUser,
  ): Promise<{ isSuperAdmin: boolean }> {
    const isSuperAdmin = await this.adminService.isUserSuperAdmin(user.id);
    return { isSuperAdmin };
  }

  @Get('me/permissions')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get current admin user with role and permissions' })
  async getMyAdminUserWithRole(@CurrentUser() user: Customer | AdminUser) {
    return this.adminService.getAdminUserWithRole(user.id);
  }

  @Get('moderation-queue/pending-count')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('moderation_queue.read')
  @ApiOperation({ summary: 'Get pending listings count (lightweight)' })
  async getPendingListingsCount() {
    return { count: await this.adminService.getPendingListingsCount() };
  }

  @Get('moderation-queue')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('moderation_queue.read')
  @ApiOperation({ summary: 'Get moderation queue with validation results' })
  async getModerationQueue(
    @Query('status') status?: ListingStatus,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('flaggedOnly') flaggedOnly?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) || 1 : 1;
    const limitNum = limit ? Math.min(parseInt(limit, 10) || 20, 100) : 20;
    const showFlaggedOnly = flaggedOnly === 'true';
    return this.adminService.getModerationQueueEnhanced(status, pageNum, limitNum, showFlaggedOnly);
  }

  @Get('moderation-stats')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get moderation statistics' })
  async getModerationStats() {
    return this.adminService.getModerationStats();
  }

  @Get('rejection-reasons')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get most common rejection reasons' })
  async getRejectionReasons(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) || 10 : 10;
    return this.adminService.getCommonRejectionReasons(limitNum);
  }

  @Get('listings/:id/validation-history')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get validation history for a listing' })
  async getValidationHistory(@Param('id') id: string) {
    return this.validationService.getValidationHistory(id);
  }

  @Get('user-tier-stats')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get user tier distribution' })
  async getUserTierStats() {
    return this.adminService.getUserTierStats();
  }

  @Get('revenue-stats')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('audit_logs.read')
  @ApiOperation({ summary: 'Get revenue statistics' })
  async getRevenueStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();
    return this.adminService.getRevenueStats(start, end);
  }

  @Post('users/:userId/upgrade-tier')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Upgrade or downgrade user tier' })
  async upgradeUserTier(
    @Param('userId') userId: string,
    @Body('tier') tier: string,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.adminService.upgradeUserTier(userId, tier, admin.id);
  }

  @Post('users/:userId/trust')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.update')
  @ApiOperation({
    summary: 'Trust user for auto-moderation (bina.az style) - listings will be auto-approved',
  })
  async trustUser(@Param('userId') userId: string, @CurrentUser() admin: Customer | AdminUser) {
    return this.adminService.setUserTrustStatus(userId, true, admin.id);
  }

  @Post('users/:userId/untrust')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.update')
  @ApiOperation({ summary: 'Remove user trust - listings will require manual approval' })
  async untrustUser(@Param('userId') userId: string, @CurrentUser() admin: Customer | AdminUser) {
    return this.adminService.setUserTrustStatus(userId, false, admin.id);
  }

  @Get('users/:userId/trust-status')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Get user trust status for auto-moderation' })
  async getUserTrustStatus(@Param('userId') userId: string) {
    return this.adminService.getUserTrustStatus(userId);
  }

  @Post('listings/:id/approve')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('moderation_queue.update')
  @ApiOperation({ summary: 'Approve a listing' })
  async approveListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body('comment') comment?: string,
  ) {
    const result = await this.adminService.approveListing(id, user.id, comment);
    await this.listingsCacheService.invalidate();
    return result;
  }

  @Post('listings/:id/reject')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('moderation_queue.update')
  @ApiOperation({ summary: 'Reject a listing' })
  async rejectListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body('reason') reason: string,
  ) {
    const result = await this.adminService.rejectListing(id, user.id, reason);
    await this.listingsCacheService.invalidate();
    return result;
  }

  @Post('listings/bulk-delete')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('listings.delete')
  @ApiOperation({ summary: 'Bulk delete listings' })
  async bulkDeleteListings(
    @CurrentUser() user: Customer | AdminUser,
    @Body() body: BulkDeleteIdsDto,
  ) {
    const result = await this.adminService.bulkDeleteListings(body.ids, user.id);
    await this.listingsCacheService.invalidate();
    return result;
  }

  @Get('audit-logs')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('audit_logs.read')
  @ApiOperation({ summary: 'Get audit logs' })
  async getAuditLogs(
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) || 500 : 500;
    const pageNum = page ? parseInt(page, 10) || 1 : 1;
    const offset = (pageNum - 1) * limitNum;
    return this.adminService.getAuditLogs(entityType, entityId, limitNum, offset);
  }

  @Get('public-users')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.read')
  @ApiOperation({ summary: 'Get all public users (customers)' })
  async getAllPublicUsers(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) || 1 : 1;
    const limitNum = limit ? Math.min(parseInt(limit, 10) || 20, 100) : 20;
    return this.adminService.getAllPublicUsers(pageNum, limitNum, search);
  }

  @Put('public-users/:userId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.update')
  @ApiOperation({ summary: 'Update a public user (customer)' })
  async updatePublicUser(
    @Param('userId') userId: string,
    @Body() updateData: UpdatePublicUserDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    // If trust status is being changed, use the dedicated method
    if (updateData.isTrustedForAutoModeration !== undefined) {
      await this.adminService.setUserTrustStatus(
        userId,
        updateData.isTrustedForAutoModeration,
        admin.id,
      );
    }
    return this.adminService.updatePublicUser(userId, updateData, admin.id);
  }

  @Post('public-users/bulk-delete')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.delete')
  @ApiOperation({ summary: 'Bulk delete public users (customers)' })
  async bulkDeleteUsers(@CurrentUser() user: Customer | AdminUser, @Body() body: BulkDeleteIdsDto) {
    return this.adminService.bulkDeleteUsers(body.ids, user.id);
  }

  @Delete('public-users/:userId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('users.delete')
  @ApiOperation({ summary: 'Delete a public user (customer)' })
  async deletePublicUser(
    @Param('userId') userId: string,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    await this.adminService.deletePublicUser(userId, admin.id);
    return { message: 'User deleted successfully' };
  }

  // Admin User Management Endpoints - Order matters! More specific routes first
  @Get('admin-users')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Get all admin users with roles and permissions' })
  async getAllAdminUsersWithRoles() {
    return this.adminService.getAllAdminUsersWithRoles();
  }

  @Post('admin-users/with-role')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Create admin user and assign role' })
  async createAdminUserWithRole(
    @Body() data: CreateAdminUserWithRoleDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const adminUser = await this.adminService.createAdminUserWithRole(
      {
        mobileNumber: data.mobileNumber,
        password: data.password,
        profileData: data.profileData,
      },
      data.roleId,
    );

    // Log audit
    await this.adminService.logAction(admin.id, 'admin_user.created', 'admin_user', adminUser.id, {
      mobileNumber: adminUser.mobileNumber,
      roleId: data.roleId,
    });

    return adminUser;
  }

  @Post('admin-users')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Create a new admin user' })
  async createAdminUser(
    @Body() data: CreateAdminUserDto,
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
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Assign or remove role from an admin user (empty roleId removes role)' })
  async assignRoleToAdminUser(
    @Param('adminUserId') adminUserId: string,
    @Body('roleId') roleId: string | null,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.adminService.assignRoleToAdminUser(adminUserId, roleId, admin.id);
  }

  @Put('admin-users/:adminUserId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Update an admin user' })
  async updateAdminUser(
    @Param('adminUserId') adminUserId: string,
    @Body() data: UpdateAdminUserDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    const updated = await this.adminService.updateAdminUser(adminUserId, data);

    // Log audit
    await this.adminService.logAction(admin.id, 'admin_user.updated', 'admin_user', updated.id, {
      adminUserId,
    });

    return updated;
  }

  @Delete('admin-users/:adminUserId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Delete an admin user' })
  async deleteAdminUser(
    @Param('adminUserId') adminUserId: string,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    // Log audit before deletion
    await this.adminService.logAction(admin.id, 'admin_user.deleted', 'admin_user', adminUserId, {
      adminUserId,
    });

    await this.adminService.deleteAdminUser(adminUserId);
    return { message: 'Admin user deleted successfully' };
  }

  @Get('admin-users/:adminUserId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('admin_users.manage')
  @ApiOperation({ summary: 'Get admin user with role and permissions' })
  async getAdminUserWithRole(@Param('adminUserId') adminUserId: string) {
    return this.adminService.getAdminUserWithRole(adminUserId);
  }

  @Get('roles')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Get all roles' })
  async getAllRoles(@Query('sortFirstByName') sortFirstByName?: string) {
    return this.adminService.getAllRoles(sortFirstByName);
  }

  @Get('permissions')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Get all permissions' })
  async getAllPermissions() {
    return this.adminService.getAllPermissions();
  }

  @Post('permissions')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Create a new permission or get existing one' })
  async createPermission(
    @CurrentUser() admin: Customer | AdminUser,
    @Body() data: CreatePermissionDto,
  ) {
    return this.adminService.createOrGetPermission(
      data.key,
      data.description ?? undefined,
      admin.id,
    );
  }

  @Post('permissions/batch')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Create multiple permissions by keys' })
  async createPermissions(
    @CurrentUser() admin: Customer | AdminUser,
    @Body() data: CreatePermissionsBatchDto,
  ) {
    return this.adminService.createOrGetPermissions(data.keys, admin.id);
  }

  // Role Management Endpoints
  @Post('roles')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Create a new role with permissions' })
  async createRole(@CurrentUser() admin: Customer | AdminUser, @Body() data: CreateRoleDto) {
    return this.adminService.createRole(data.name, data.description, data.permissionIds, admin.id);
  }

  @Put('roles/:roleId/permissions')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Update role permissions' })
  async updateRolePermissions(
    @CurrentUser() admin: Customer | AdminUser,
    @Param('roleId') roleId: string,
    @Body('permissionIds') permissionIds: string[],
  ) {
    return this.adminService.updateRolePermissions(roleId, permissionIds, admin.id);
  }

  @Get('roles/:roleId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Get role with permissions' })
  async getRoleWithPermissions(@Param('roleId') roleId: string) {
    return this.adminService.getRoleWithPermissions(roleId);
  }

  @Delete('roles/:roleId')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('roles.manage')
  @ApiOperation({ summary: 'Delete a role' })
  async deleteRole(@Param('roleId') roleId: string, @CurrentUser() admin: Customer | AdminUser) {
    await this.adminService.deleteRole(roleId, admin.id);
    return { message: 'Role deleted successfully' };
  }

  @Get('statistics')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('statistics.read')
  @ApiOperation({ summary: 'Get statistics for all modules' })
  async getStatistics(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.adminService.getStatistics(start, end);
  }

  @Get('statistics/advanced')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('statistics.read')
  @ApiOperation({ summary: 'Get advanced statistics with trends and comparisons' })
  async getAdvancedStatistics(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required');
    }
    return this.adminService.getAdvancedStatistics(new Date(startDate), new Date(endDate));
  }

  @Get('statistics/export')
  @UseGuards(AdminGuard, PermissionGuard)
  @RequirePermission('statistics.read')
  @ApiOperation({ summary: 'Export statistics as CSV or PDF' })
  async exportStatistics(
    @Query('format') format: 'csv' | 'pdf',
    @Query('startDate') startDate: string | undefined,
    @Query('endDate') endDate: string | undefined,
    @Res() res: Response,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const buffer = await this.adminService.exportStatistics(format, start, end);

    const filename = `statistics-${startDate || 'all'}-${endDate || 'all'}.${format}`;
    res.setHeader('Content-Type', format === 'csv' ? 'text/csv' : 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }
}
