import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  Listing,
  AuditLog,
  Admin,
  Role,
  Permission,
  Customer,
  AdminUser,
} from '@apartments/database';
import { ListingStatus, PermissionKey, ProfileData, PaginatedResponse } from '@apartments/shared';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(AuditLog)
    private auditLogsRepository: Repository<AuditLog>,
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    @InjectRepository(Permission)
    private permissionsRepository: Repository<Permission>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AdminUser)
    private adminUsersRepository: Repository<AdminUser>,
  ) {}

  async approveListing(listingId: string, adminId: string, comment?: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({ where: { id: listingId } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const previousStatus = listing.status;

    // Approve and immediately publish so it appears on public site
    listing.status = ListingStatus.PUBLISHED;
    listing.publishedAt = new Date();
    const updated = await this.listingsRepository.save(listing);

    // Log audit
    await this.logAction(adminId, 'listing.approved', 'listing', listingId, {
      comment,
      previousStatus,
    });

    return updated;
  }

  async rejectListing(listingId: string, adminId: string, reason: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({ where: { id: listingId } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    const previousStatus = listing.status;

    listing.status = ListingStatus.REJECTED;
    const updated = await this.listingsRepository.save(listing);

    // Log audit
    await this.logAction(adminId, 'listing.rejected', 'listing', listingId, {
      reason,
      previousStatus,
    });

    return updated;
  }

  async bulkDeleteListings(listingIds: string[], adminId: string): Promise<{ deleted: number }> {
    if (!listingIds || listingIds.length === 0) {
      throw new BadRequestException('No listing IDs provided');
    }

    const listings = await this.listingsRepository.find({
      where: { id: In(listingIds) },
    });

    if (listings.length === 0) {
      throw new NotFoundException('No listings found');
    }

    // Delete listings
    await this.listingsRepository.delete({ id: In(listingIds) });

    // Log audit for each deleted listing
    for (const listing of listings) {
      await this.logAction(adminId, 'listing.bulk_deleted', 'listing', listing.id, {
        title: listing.title,
        status: listing.status,
      });
    }

    return { deleted: listings.length };
  }

  async getModerationQueue(
    status?: ListingStatus,
    page: number = 1,
    limit: number = 20,
  ): Promise<PaginatedResponse<Listing>> {
    try {
      const where: any = {};
      // Only filter by status if explicitly provided
      // If status is undefined (when "all" is selected), return ALL listings
      if (status) {
        where.status = status;
      }
      // No else clause - when status is undefined, where is empty, so all listings are returned

      const skip = (page - 1) * limit;
      const take = Math.min(limit, 100); // Max 100 per page

      const [listings, total] = await this.listingsRepository.findAndCount({
        where,
        relations: ['address', 'media', 'owner'],
        order: { createdAt: 'ASC' },
        skip,
        take,
      });

      return {
        data: listings,
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      };
    } catch (error: any) {
      console.error('Error in getModerationQueue:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        code: error.code,
        detail: error.detail,
      });
      // Re-throw with more context
      throw new BadRequestException(
        `Failed to fetch moderation queue: ${error.message || 'Unknown error'}`,
      );
    }
  }

  async checkPermission(userId: string, permissionKey: PermissionKey): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
      relations: ['role', 'role.permissions'],
    });

    if (!admin) {
      return false;
    }

    const permission = await this.permissionsRepository.findOne({
      where: { key: permissionKey },
    });

    if (!permission) {
      return false;
    }

    return admin.role.permissions?.some((p) => p.id === permission.id) || false;
  }

  async logAction(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    payload?: Record<string, any>,
  ): Promise<AuditLog> {
    const log = this.auditLogsRepository.create({
      actorId,
      action,
      entityType,
      entityId,
      payload,
      timestamp: new Date(),
    });

    return this.auditLogsRepository.save(log);
  }

  async getAuditLogs(entityType?: string, entityId?: string, limit = 100): Promise<AuditLog[]> {
    try {
      const where: any = {};
      if (entityType) where.entityType = entityType;
      if (entityId) where.entityId = entityId;

      const auditLogs = await this.auditLogsRepository.find({
        where,
        order: { timestamp: 'DESC' },
        take: limit,
      });

      return auditLogs;
    } catch (error: any) {
      console.error('Error in getAuditLogs:', error);
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        code: error.code,
        detail: error.detail,
      });
      throw new BadRequestException(
        `Failed to fetch audit logs: ${error.message || 'Unknown error'}`,
      );
    }
  }

  // Admin User Management Methods (separate from public users)
  async getAllAdminUsers(): Promise<AdminUser[]> {
    return this.adminUsersRepository.find({
      relations: ['adminRoles', 'adminRoles.role'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllPublicUsers(page: number = 1, limit: number = 20, search?: string): Promise<PaginatedResponse<Customer>> {
    const skip = (page - 1) * limit;
    
    const queryBuilder = this.customersRepository.createQueryBuilder('customer');
    
    if (search) {
      queryBuilder.where(
        '(customer.mobileNumber ILIKE :search OR customer.profileData::text ILIKE :search)',
        { search: `%${search}%` }
      );
    }
    
    const [data, total] = await queryBuilder
      .orderBy('customer.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();
    
    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updatePublicUser(
    userId: string,
    updateData: { profileData?: ProfileData; userType?: 'owner' | 'agent'; isVerified?: boolean },
  ): Promise<Customer> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    // Update profile data if provided
    if (updateData.profileData) {
      customer.profileData = { ...customer.profileData, ...updateData.profileData };
    }

    // Update user type if provided
    if (updateData.userType !== undefined) {
      customer.userType = updateData.userType;
    }

    // Update verification status if provided
    if (updateData.isVerified !== undefined) {
      customer.isVerified = updateData.isVerified;
    }

    return this.customersRepository.save(customer);
  }

  async deletePublicUser(userId: string): Promise<void> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer) {
      throw new NotFoundException('User not found');
    }

    try {
      // Delete the user using delete() method which is more reliable than remove()
      // This will cascade delete listings, agency memberships, and join requests
      // due to ON DELETE CASCADE constraints in the database
      const result = await this.customersRepository.delete(userId);
      
      // Verify deletion was successful
      if (result.affected === 0) {
        throw new BadRequestException('Failed to delete user. No rows were affected.');
      }
      
      // Double-check: verify the user no longer exists
      const deletedCustomer = await this.customersRepository.findOne({ where: { id: userId } });
      if (deletedCustomer) {
        console.error('User still exists after deletion attempt:', userId);
        throw new BadRequestException('Failed to delete user. User still exists after deletion attempt.');
      }
      
      console.log(`Successfully deleted user: ${userId} (${customer.mobileNumber})`);
    } catch (error: any) {
      // If it's already a known exception, re-throw it
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      
      // Log the error for debugging
      console.error('Error deleting public user:', error);
      console.error('User ID:', userId);
      console.error('Error details:', error.message, error.stack);
      
      // Re-throw with a more user-friendly message
      throw new BadRequestException(
        `Failed to delete user: ${error.message || 'Unknown error occurred'}`,
      );
    }
  }

  async bulkDeleteUsers(userIds: string[], adminId: string): Promise<{ deleted: number }> {
    if (!userIds || userIds.length === 0) {
      throw new BadRequestException('No user IDs provided');
    }

    const users = await this.customersRepository.find({
      where: { id: In(userIds) },
    });

    if (users.length === 0) {
      throw new NotFoundException('No users found');
    }

    // Delete users
    await this.customersRepository.delete({ id: In(userIds) });

    // Log audit for each deleted user
    for (const user of users) {
      await this.logAction(adminId, 'user.bulk_deleted', 'user', user.id, {
        mobileNumber: user.mobileNumber,
        userType: user.userType,
      });
    }

    return { deleted: users.length };
  }

  async createAdminUser(data: {
    mobileNumber: string;
    password: string;
    profileData?: ProfileData;
  }): Promise<AdminUser> {
    // Normalize mobile number - remove all non-digits
    const normalizedMobile = data.mobileNumber.replace(/\D/g, '');

    // Check if admin user already exists
    const existing = await this.adminUsersRepository.findOne({
      where: { mobileNumber: normalizedMobile },
    });

    if (existing) {
      throw new BadRequestException('Admin user with this mobile number already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    const adminUser = this.adminUsersRepository.create({
      mobileNumber: normalizedMobile,
      passwordHash,
      profileData: data.profileData,
      isActive: true,
    });

    return this.adminUsersRepository.save(adminUser);
  }

  async updateAdminUser(
    adminUserId: string,
    data: {
      profileData?: ProfileData;
      password?: string;
      isActive?: boolean;
    },
  ): Promise<AdminUser> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    // Check if trying to update super admin
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role'],
    });
    if (admin && admin.role?.name === 'super_admin') {
      throw new BadRequestException('Cannot modify super admin user');
    }

    if (data.profileData) {
      adminUser.profileData = { ...adminUser.profileData, ...data.profileData };
    }

    if (data.password) {
      adminUser.passwordHash = await bcrypt.hash(data.password, 10);
    }

    if (data.isActive !== undefined) {
      adminUser.isActive = data.isActive;
    }

    return await this.adminUsersRepository.save(adminUser);
  }

  async deleteAdminUser(adminUserId: string): Promise<void> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    // Check if trying to delete super admin
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role'],
    });
    if (admin && admin.role?.name === 'super_admin') {
      throw new BadRequestException('Cannot delete super admin user');
    }

    // Delete admin role assignments first
    await this.adminsRepository.delete({ adminUserId });

    // Delete admin user
    await this.adminUsersRepository.remove(adminUser);
  }

  async assignRoleToAdminUser(
    adminUserId: string,
    roleId: string,
    adminId: string,
  ): Promise<Admin> {
    const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminUserId } });
    if (!adminUser) {
      throw new NotFoundException('Admin user not found');
    }

    const role = await this.rolesRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Prevent assigning super_admin role
    if (role.name === 'super_admin') {
      throw new BadRequestException('Cannot assign super_admin role. Super admin can only be the first registered user.');
    }

    // Check if admin user already has an admin role
    const existingAdmin = await this.adminsRepository.findOne({
      where: { adminUserId },
    });

    if (existingAdmin) {
      // Update existing admin role
      const previousRoleId = existingAdmin.roleId;
      existingAdmin.roleId = roleId;
      await this.adminsRepository.save(existingAdmin);

      // Log audit
      await this.logAction(adminId, 'admin_user.role.updated', 'admin', existingAdmin.id, {
        adminUserId,
        roleId,
        previousRoleId,
      });

      return existingAdmin;
    } else {
      // Create new admin role
      const admin = this.adminsRepository.create({
        adminUserId,
        roleId,
      });

      const saved = await this.adminsRepository.save(admin);

      // Log audit
      await this.logAction(adminId, 'admin_user.role.assigned', 'admin', saved.id, {
        adminUserId,
        roleId,
      });

      return saved;
    }
  }

  async getAllRoles(): Promise<Role[]> {
    return this.rolesRepository.find({
      relations: ['permissions'],
      order: { name: 'ASC' },
    });
  }

  async getAllPermissions(): Promise<Permission[]> {
    return this.permissionsRepository.find({
      order: { key: 'ASC' },
    });
  }

  async isUserAdmin(userId: string): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
    });
    return !!admin;
  }

  async isUserSuperAdmin(userId: string): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: userId },
      relations: ['role'],
    });

    if (!admin || !admin.role) {
      return false;
    }

    return admin.role.name === 'super_admin';
  }

  // Role Management Methods
  async createRole(name: string, description: string, permissionIds: string[]): Promise<Role> {
    // Check if role already exists
    const existing = await this.rolesRepository.findOne({ where: { name } });
    if (existing) {
      throw new BadRequestException(`Role with name "${name}" already exists`);
    }

    // Verify all permissions exist
    const permissions = await this.permissionsRepository.find({
      where: { id: In(permissionIds) },
    });
    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Create role
    const role = this.rolesRepository.create({
      name,
      description,
      permissions,
    });

    return this.rolesRepository.save(role);
  }

  async updateRolePermissions(roleId: string, permissionIds: string[]): Promise<Role> {
    const role = await this.rolesRepository.findOne({
      where: { id: roleId },
      relations: ['permissions'],
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Prevent modifying super_admin role
    if (role.name === 'super_admin') {
      throw new BadRequestException('Cannot modify super_admin role permissions');
    }

    // Verify all permissions exist
    const permissions = await this.permissionsRepository.find({
      where: { id: In(permissionIds) },
    });
    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Update permissions
    role.permissions = permissions;
    return this.rolesRepository.save(role);
  }

  async getRoleWithPermissions(roleId: string): Promise<Role | null> {
    return this.rolesRepository.findOne({
      where: { id: roleId },
      relations: ['permissions'],
    });
  }

  // Admin User Management Methods
  async getAdminUserWithRole(adminUserId: string): Promise<any> {
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId },
      relations: ['role', 'role.permissions', 'adminUser'],
    });

    if (!admin) {
      return null;
    }

    return {
      id: admin.adminUser.id,
      mobileNumber: admin.adminUser.mobileNumber,
      profileData: admin.adminUser.profileData,
      isActive: admin.adminUser.isActive,
      role: {
        id: admin.role.id,
        name: admin.role.name,
        description: admin.role.description,
        permissions: admin.role.permissions || [],
      },
      createdAt: admin.adminUser.createdAt,
      updatedAt: admin.adminUser.updatedAt,
    };
  }

  async getAllAdminUsersWithRoles(): Promise<any[]> {
    const admins = await this.adminsRepository.find({
      relations: ['role', 'role.permissions', 'adminUser'],
    });

    return admins.map((admin) => ({
      id: admin.adminUser.id,
      mobileNumber: admin.adminUser.mobileNumber,
      profileData: admin.adminUser.profileData,
      isActive: admin.adminUser.isActive,
      role: {
        id: admin.role.id,
        name: admin.role.name,
        description: admin.role.description,
        permissions: admin.role.permissions || [],
      },
      createdAt: admin.adminUser.createdAt,
      updatedAt: admin.adminUser.updatedAt,
    }));
  }

  async createAdminUserWithRole(
    data: {
      mobileNumber: string;
      password: string;
      profileData?: ProfileData;
    },
    roleId: string,
  ): Promise<AdminUser> {
    // Create admin user
    const adminUser = await this.createAdminUser(data);

    // Assign role
    await this.assignRoleToAdminUser(adminUser.id, roleId, adminUser.id);

    return adminUser;
  }

  // Statistics Methods
  async getStatistics(): Promise<any> {
    try {
      // Listings Statistics
      const totalListings = await this.listingsRepository.count();
      const pendingListings = await this.listingsRepository.count({
        where: { status: ListingStatus.PENDING },
      });
      const approvedListings = await this.listingsRepository.count({
        where: { status: ListingStatus.APPROVED },
      });
      const publishedListings = await this.listingsRepository.count({
        where: { status: ListingStatus.PUBLISHED },
      });
      const rejectedListings = await this.listingsRepository.count({
        where: { status: ListingStatus.REJECTED },
      });
      const draftListings = await this.listingsRepository.count({
        where: { status: ListingStatus.DRAFT },
      });

      // Listings by status (for chart)
      const listingsByStatus = [
        { name: 'Pending', value: pendingListings, color: '#F59E0B' },
        { name: 'Approved', value: approvedListings, color: '#10B981' },
        { name: 'Published', value: publishedListings, color: '#3B82F6' },
        { name: 'Rejected', value: rejectedListings, color: '#EF4444' },
        { name: 'Draft', value: draftListings, color: '#6B7280' },
      ];

      // Agencies Statistics
      const totalAgencies = await this.adminsRepository.manager.query(
        `SELECT COUNT(*) as count FROM agencies WHERE is_active = true`,
      );
      const agenciesCount = parseInt(totalAgencies[0]?.count || '0', 10);

      // Users Statistics (Public Customers)
      const totalUsers = await this.customersRepository.count();
      const verifiedUsers = await this.customersRepository.count({
        where: { isVerified: true },
      });
      const unverifiedUsers = totalUsers - verifiedUsers;

      // Users by verification status (for chart)
      const usersByVerification = [
        { name: 'Verified', value: verifiedUsers, color: '#10B981' },
        { name: 'Unverified', value: unverifiedUsers, color: '#F59E0B' },
      ];

      // Admin Users Statistics
      const totalAdminUsers = await this.adminUsersRepository.count();
      const activeAdminUsers = await this.adminUsersRepository.count({
        where: { isActive: true },
      });
      const inactiveAdminUsers = totalAdminUsers - activeAdminUsers;

      // Admin users by status (for chart)
      const adminUsersByStatus = [
        { name: 'Active', value: activeAdminUsers, color: '#10B981' },
        { name: 'Inactive', value: inactiveAdminUsers, color: '#6B7280' },
      ];

      // Roles Statistics
      const totalRoles = await this.rolesRepository.count();
      const rolesWithPermissions = await this.rolesRepository
        .createQueryBuilder('role')
        .leftJoin('role.permissions', 'permission')
        .groupBy('role.id')
        .having('COUNT(permission.id) > 0')
        .getCount();

      // Audit Logs Statistics (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const recentAuditLogs = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .where('audit.timestamp >= :date', { date: thirtyDaysAgo })
        .getCount();

      // Audit logs by action type (last 30 days)
      const auditLogsByAction = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .select('audit.action', 'action')
        .addSelect('COUNT(*)', 'count')
        .where('audit.timestamp >= :date', { date: thirtyDaysAgo })
        .groupBy('audit.action')
        .orderBy('count', 'DESC')
        .limit(10)
        .getRawMany();

      const auditLogsByActionChart = auditLogsByAction.map((item) => ({
        name: item.action || 'Unknown',
        value: parseInt(item.count, 10),
      }));

      return {
        listings: {
          total: totalListings,
          pending: pendingListings,
          approved: approvedListings,
          published: publishedListings,
          rejected: rejectedListings,
          draft: draftListings,
          byStatus: listingsByStatus,
        },
        agencies: {
          total: agenciesCount,
        },
        users: {
          total: totalUsers,
          verified: verifiedUsers,
          unverified: unverifiedUsers,
          byVerification: usersByVerification,
        },
        adminUsers: {
          total: totalAdminUsers,
          active: activeAdminUsers,
          inactive: inactiveAdminUsers,
          byStatus: adminUsersByStatus,
        },
        roles: {
          total: totalRoles,
          withPermissions: rolesWithPermissions,
        },
        auditLogs: {
          recent30Days: recentAuditLogs,
          byAction: auditLogsByActionChart,
        },
      };
    } catch (error: any) {
      console.error('Error fetching statistics:', error);
      throw new BadRequestException(`Failed to fetch statistics: ${error.message || 'Unknown error'}`);
    }
  }
}
