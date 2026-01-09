import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Between } from 'typeorm';
import {
  Listing,
  AuditLog,
  Admin,
  Role,
  Permission,
  Customer,
  AdminUser,
  ListingValidationEntity,
  TransactionEntity,
  UserActivityLog,
  Promotion,
  Refund,
} from '@apartments/database';
import { ListingStatus, PermissionKey, ProfileData, PaginatedResponse, TransactionStatus } from '@apartments/shared';
import * as bcrypt from 'bcrypt';
import { ListingExpirationService } from '../listings/services/listing-expiration.service';
import { NotificationService } from '../notifications/notification.service';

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
    @InjectRepository(ListingValidationEntity)
    private validationRepository: Repository<ListingValidationEntity>,
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(UserActivityLog)
    private userActivityLogRepository: Repository<UserActivityLog>,
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Refund)
    private refundRepository: Repository<Refund>,
    private readonly listingExpirationService: ListingExpirationService,
    private readonly notificationService: NotificationService,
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
    listing.rejectionReason = reason; // Save rejection reason
    const updated = await this.listingsRepository.save(listing);

    // Log audit with full details
    await this.logAction(adminId, 'listing.rejected', 'listing', listingId, {
      reason,
      previousStatus,
      listingTitle: updated.title || 'Başlıqsız elan',
      ownerId: listing.ownerId,
      adminId: adminId,
      actionType: 'manual_rejection',
    });

    // Send notification to user
    try {
      await this.notificationService.sendListingRejectedNotification(updated.id, reason);
    } catch (error) {
      console.error('Error sending rejection notification:', error);
    }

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

      const queryBuilder = this.listingsRepository
        .createQueryBuilder('listing')
        .leftJoinAndSelect('listing.address', 'address')
        .leftJoinAndSelect('listing.media', 'media')
        .leftJoinAndSelect('listing.owner', 'owner');

      // Only filter by status if explicitly provided
      if (status) {
        queryBuilder.andWhere('listing.status = :status', { status });
      }

      // Order by: rejected listings show most recent first, others show oldest first
      if (status === ListingStatus.REJECTED) {
        queryBuilder.orderBy('listing.createdAt', 'DESC');
      } else {
        queryBuilder.orderBy('listing.createdAt', 'ASC');
      }

      const skip = (page - 1) * limit;
      const take = Math.min(limit, 100); // Max 100 per page

      const [listings, total] = await queryBuilder.skip(skip).take(take).getManyAndCount();

      console.log(`✅ Moderation queue: Found ${total} listings with status ${status || 'ALL'}`);
      if (status === ListingStatus.REJECTED) {
        console.log(
          `   Rejected listings details:`,
          listings.map((l) => ({
            id: l.id,
            title: l.title,
            rejectionReason: l.rejectionReason,
            createdAt: l.createdAt,
          })),
        );
      }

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
    try {
      const log = this.auditLogsRepository.create({
        actorId,
        action,
        entityType,
        entityId,
        payload,
        timestamp: new Date(),
      });

      const saved = await this.auditLogsRepository.save(log);
      console.log(`✅ Audit log saved: ${action} on ${entityType} ${entityId} by ${actorId}`);
      return saved;
    } catch (error) {
      console.error('❌ Failed to save audit log:', {
        actorId,
        action,
        entityType,
        entityId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  async getAuditLogs(entityType?: string, entityId?: string, limit = 100): Promise<AuditLog[]> {
    try {
      const queryBuilder = this.auditLogsRepository.createQueryBuilder('auditLog')
        .orderBy('auditLog.timestamp', 'DESC')
        .take(limit);

      if (entityType) {
        queryBuilder.andWhere('auditLog.entityType = :entityType', { entityType });
      }
      if (entityId) {
        queryBuilder.andWhere('auditLog.entityId = :entityId', { entityId });
      }

      const auditLogs = await queryBuilder.getMany();

      console.log(
        `✅ getAuditLogs: Found ${auditLogs.length} audit logs for entityType=${entityType || 'ALL'}, entityId=${entityId || 'ALL'}`,
      );

      // Enrich with parsed payload
      return auditLogs.map((log) => {
        const enriched: any = { ...log };
        if (log.payload) {
          try {
            enriched.payload = typeof log.payload === 'string' ? JSON.parse(log.payload) : log.payload;
          } catch (e) {
            console.error('Error parsing audit log payload:', e);
            enriched.payload = log.payload;
          }
        }
        return enriched;
      });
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
  async getStatistics(startDate?: Date, endDate?: Date): Promise<any> {
    try {
      // Build date filter if provided
      const dateWhere = startDate && endDate
        ? { createdAt: Between(startDate, endDate) }
        : {};

      // Listings Statistics
      const totalListings = await this.listingsRepository.count({
        where: dateWhere,
      });
      const pendingListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.PENDING },
      });
      const approvedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.APPROVED },
      });
      const publishedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.PUBLISHED },
      });
      const rejectedListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.REJECTED },
      });
      const draftListings = await this.listingsRepository.count({
        where: { ...dateWhere, status: ListingStatus.DRAFT },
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
      const totalUsers = await this.customersRepository.count({
        where: dateWhere,
      });
      const verifiedUsers = await this.customersRepository.count({
        where: { ...dateWhere, isVerified: true },
      });
      const unverifiedUsers = totalUsers - verifiedUsers;

      // Users by verification status (for chart)
      const usersByVerification = [
        { name: 'Verified', value: verifiedUsers, color: '#10B981' },
        { name: 'Unverified', value: unverifiedUsers, color: '#F59E0B' },
      ];

      // Admin Users Statistics
      const totalAdminUsers = await this.adminUsersRepository.count({
        where: dateWhere,
      });
      const activeAdminUsers = await this.adminUsersRepository.count({
        where: { ...dateWhere, isActive: true },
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

      // Audit Logs Statistics
      const defaultStartDate = startDate || (() => {
        const date = new Date();
        date.setDate(date.getDate() - 30);
        return date;
      })();
      const defaultEndDate = endDate || new Date();

      const recentAuditLogs = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .where('audit.timestamp >= :startDate AND audit.timestamp <= :endDate', {
          startDate: defaultStartDate,
          endDate: defaultEndDate,
        })
        .getCount();

      // Audit logs by action type
      const auditLogsByAction = await this.auditLogsRepository
        .createQueryBuilder('audit')
        .select('audit.action', 'action')
        .addSelect('COUNT(*)', 'count')
        .where('audit.timestamp >= :startDate AND audit.timestamp <= :endDate', {
          startDate: defaultStartDate,
          endDate: defaultEndDate,
        })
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

  // Advanced Statistics with Trends and Comparisons
  async getAdvancedStatistics(startDate: Date, endDate: Date): Promise<any> {
    try {
      // Calculate previous period for comparison
      const periodDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - periodDays - 1);
      const previousEndDate = new Date(startDate);
      previousEndDate.setDate(previousEndDate.getDate() - 1);

      // Generate daily trend data for listings
      const listingsTrends = await this.generateDailyTrends(
        this.listingsRepository,
        'createdAt',
        startDate,
        endDate,
        (qb) => qb.andWhere('listing.status IN (:...statuses)', {
          statuses: [ListingStatus.PUBLISHED, ListingStatus.APPROVED],
        }),
      );

      // Generate daily trend data for users
      const usersTrends = await this.generateDailyTrends(
        this.customersRepository,
        'createdAt',
        startDate,
        endDate,
      );

      // Generate daily trend data for revenue
      const revenueTrends = await this.generateRevenueTrends(startDate, endDate);

      // Calculate comparisons
      const listingsComparison = await this.calculateComparison(
        this.listingsRepository,
        'createdAt',
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
        (qb) => qb.andWhere('listing.status IN (:...statuses)', {
          statuses: [ListingStatus.PUBLISHED, ListingStatus.APPROVED],
        }),
      );

      const usersComparison = await this.calculateComparison(
        this.customersRepository,
        'createdAt',
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
      );

      const financialComparison = await this.calculateFinancialComparison(
        startDate,
        endDate,
        previousStartDate,
        previousEndDate,
      );

      // Get popular listings (by view count)
      const popularListings = await this.listingsRepository
        .createQueryBuilder('listing')
        .select(['listing.id', 'listing.title', 'listing.viewCount'])
        .where('listing.status = :status', { status: ListingStatus.PUBLISHED })
        .andWhere('listing.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .orderBy('listing.viewCount', 'DESC')
        .limit(10)
        .getMany();

      // Calculate clicks from promotions meta
      const listingsWithClicks = await Promise.all(
        popularListings.map(async (listing) => {
          const promotions = await this.promotionRepository.find({
            where: { listingId: listing.id },
          });
          const totalClicks = promotions.reduce((sum, p) => sum + (p.meta?.clicks || 0), 0);
          return {
            id: listing.id,
            title: listing.title,
            views: listing.viewCount || 0,
            clicks: totalClicks,
          };
        }),
      );

      // User engagement metrics
      const activeUsers = await this.userActivityLogRepository
        .createQueryBuilder('activity')
        .select('COUNT(DISTINCT activity.customerId)', 'count')
        .where('activity.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .getRawOne();

      const newUsers = await this.customersRepository.count({
        where: { createdAt: Between(startDate, endDate) },
      });

      const returningUsers = await this.userActivityLogRepository
        .createQueryBuilder('activity')
        .select('activity.customerId', 'customerId')
        .addSelect('COUNT(*)', 'activityCount')
        .where('activity.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .groupBy('activity.customerId')
        .having('COUNT(*) > 1')
        .getRawMany();

      // Payment methods breakdown
      const paymentMethods = await this.transactionRepository
        .createQueryBuilder('transaction')
        .select('transaction.paymentMethod', 'method')
        .addSelect('COUNT(*)', 'count')
        .addSelect('SUM(transaction.amount)', 'amount')
        .where('transaction.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .groupBy('transaction.paymentMethod')
        .getRawMany();

      return {
        listings: {
          trends: listingsTrends,
          comparison: listingsComparison,
          popularListings: listingsWithClicks,
        },
        users: {
          trends: usersTrends,
          comparison: usersComparison,
          engagement: {
            activeUsers: parseInt(activeUsers?.count || '0', 10),
            newUsers,
            returningUsers: returningUsers.length,
          },
        },
        financial: {
          revenue: revenueTrends,
          transactions: await this.generateDailyTrends(
            this.transactionRepository,
            'createdAt',
            startDate,
            endDate,
            (qb) => qb.andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED }),
          ),
          comparison: financialComparison,
          paymentMethods: paymentMethods.map((pm) => ({
            method: pm.method || 'Unknown',
            count: parseInt(pm.count || '0', 10),
            amount: parseFloat(pm.amount || '0'),
          })),
        },
      };
    } catch (error: any) {
      console.error('Error fetching advanced statistics:', error);
      throw new BadRequestException(`Failed to fetch advanced statistics: ${error.message || 'Unknown error'}`);
    }
  }

  // Helper: Generate daily trend data
  private async generateDailyTrends(
    repository: Repository<any>,
    dateField: string,
    startDate: Date,
    endDate: Date,
    additionalFilter?: (qb: any) => void,
  ): Promise<Array<{ date: string; value: number }>> {
    const queryBuilder = repository
      .createQueryBuilder('entity')
      .select(`DATE(entity.${dateField})`, 'date')
      .addSelect('COUNT(*)', 'count')
      .where(`entity.${dateField} >= :startDate`, { startDate })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate })
      .groupBy(`DATE(entity.${dateField})`)
      .orderBy(`DATE(entity.${dateField})`, 'ASC');

    if (additionalFilter) {
      additionalFilter(queryBuilder);
    }

    const results = await queryBuilder.getRawMany();

    // Fill in missing dates with 0
    const trends: Array<{ date: string; value: number }> = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const result = results.find((r) => {
        const resultDate = r.date instanceof Date 
          ? r.date.toISOString().split('T')[0]
          : r.date?.split('T')[0] || r.date;
        return resultDate === dateStr;
      });
      trends.push({
        date: dateStr,
        value: result ? parseInt(result.count, 10) : 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trends;
  }

  // Helper: Generate revenue trends
  private async generateRevenueTrends(
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{ date: string; value: number }>> {
    const results = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('DATE(transaction.createdAt)', 'date')
      .addSelect('SUM(transaction.amount)', 'total')
      .where('transaction.createdAt >= :startDate', { startDate })
      .andWhere('transaction.createdAt <= :endDate', { endDate })
      .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .groupBy('DATE(transaction.createdAt)')
      .orderBy('DATE(transaction.createdAt)', 'ASC')
      .getRawMany();

    // Fill in missing dates with 0
    const trends: Array<{ date: string; value: number }> = [];
    const currentDate = new Date(startDate);
    const end = new Date(endDate);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const result = results.find((r) => {
        const resultDate = r.date instanceof Date 
          ? r.date.toISOString().split('T')[0]
          : r.date?.split('T')[0] || r.date;
        return resultDate === dateStr;
      });
      trends.push({
        date: dateStr,
        value: result ? parseFloat(result.total || '0') : 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return trends;
  }

  // Helper: Calculate comparison between two periods
  private async calculateComparison(
    repository: Repository<any>,
    dateField: string,
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date,
    additionalFilter?: (qb: any) => void,
  ): Promise<{ current: number; previous: number; change: number; changePercent: number }> {
    const currentQuery = repository
      .createQueryBuilder('entity')
      .where(`entity.${dateField} >= :startDate`, { startDate: currentStart })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate: currentEnd });

    const previousQuery = repository
      .createQueryBuilder('entity')
      .where(`entity.${dateField} >= :startDate`, { startDate: previousStart })
      .andWhere(`entity.${dateField} <= :endDate`, { endDate: previousEnd });

    if (additionalFilter) {
      additionalFilter(currentQuery);
      additionalFilter(previousQuery);
    }

    const [current, previous] = await Promise.all([
      currentQuery.getCount(),
      previousQuery.getCount(),
    ]);

    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : (current > 0 ? 100 : 0);

    return {
      current,
      previous,
      change,
      changePercent,
    };
  }

  // Helper: Calculate financial comparison
  private async calculateFinancialComparison(
    currentStart: Date,
    currentEnd: Date,
    previousStart: Date,
    previousEnd: Date,
  ): Promise<{ current: number; previous: number; change: number; changePercent: number }> {
    const [currentResult, previousResult] = await Promise.all([
      this.transactionRepository
        .createQueryBuilder('transaction')
        .select('SUM(transaction.amount)', 'total')
        .where('transaction.createdAt >= :startDate', { startDate: currentStart })
        .andWhere('transaction.createdAt <= :endDate', { endDate: currentEnd })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
      this.transactionRepository
        .createQueryBuilder('transaction')
        .select('SUM(transaction.amount)', 'total')
        .where('transaction.createdAt >= :startDate', { startDate: previousStart })
        .andWhere('transaction.createdAt <= :endDate', { endDate: previousEnd })
        .andWhere('transaction.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
    ]);

    const current = parseFloat(currentResult?.total || '0');
    const previous = parseFloat(previousResult?.total || '0');
    const change = current - previous;
    const changePercent = previous > 0 ? (change / previous) * 100 : (current > 0 ? 100 : 0);

    return {
      current,
      previous,
      change,
      changePercent,
    };
  }

  // Export Statistics
  async exportStatistics(format: 'csv' | 'pdf', startDate?: Date, endDate?: Date): Promise<Buffer> {
    try {
      const statistics = await this.getStatistics(startDate, endDate);

      if (format === 'csv') {
        return this.exportToCSV(statistics);
      } else if (format === 'pdf') {
        // PDF export would require a library like pdfkit or puppeteer
        // For now, return CSV as placeholder
        return this.exportToCSV(statistics);
      }

      throw new BadRequestException('Unsupported export format');
    } catch (error: any) {
      console.error('Error exporting statistics:', error);
      throw new BadRequestException(`Failed to export statistics: ${error.message || 'Unknown error'}`);
    }
  }

  // Helper: Export to CSV
  private exportToCSV(statistics: any): Buffer {
    const rows: string[] = [];
    
    // Header
    rows.push('Category,Subcategory,Value');
    
    // Listings
    rows.push(`Listings,Total,${statistics.listings.total}`);
    rows.push(`Listings,Pending,${statistics.listings.pending}`);
    rows.push(`Listings,Approved,${statistics.listings.approved}`);
    rows.push(`Listings,Published,${statistics.listings.published}`);
    rows.push(`Listings,Rejected,${statistics.listings.rejected}`);
    rows.push(`Listings,Draft,${statistics.listings.draft}`);
    
    // Agencies
    rows.push(`Agencies,Total,${statistics.agencies.total}`);
    
    // Users
    rows.push(`Users,Total,${statistics.users.total}`);
    rows.push(`Users,Verified,${statistics.users.verified}`);
    rows.push(`Users,Unverified,${statistics.users.unverified}`);
    
    // Admin Users
    rows.push(`Admin Users,Total,${statistics.adminUsers.total}`);
    rows.push(`Admin Users,Active,${statistics.adminUsers.active}`);
    rows.push(`Admin Users,Inactive,${statistics.adminUsers.inactive}`);
    
    // Roles
    rows.push(`Roles,Total,${statistics.roles.total}`);
    rows.push(`Roles,With Permissions,${statistics.roles.withPermissions}`);
    
    // Audit Logs
    rows.push(`Audit Logs,Last 30 Days,${statistics.auditLogs.recent30Days}`);

    const csvContent = rows.join('\n');
    return Buffer.from(csvContent, 'utf-8');
  }

  // Enhanced Moderation Queue with Validation Results
  async getModerationQueueEnhanced(
    status?: ListingStatus,
    page: number = 1,
    limit: number = 20,
    flaggedOnly: boolean = false,
  ): Promise<any> {
    try {
      const queryBuilder = this.listingsRepository
        .createQueryBuilder('listing')
        .leftJoinAndSelect('listing.address', 'address')
        .leftJoinAndSelect('listing.media', 'media')
        .leftJoinAndSelect('listing.owner', 'owner');

      // Filter by status if provided
      if (status) {
        queryBuilder.andWhere('listing.status = :status', { status });
      }

      // Filter for flagged listings only if requested
      if (flaggedOnly) {
        queryBuilder.andWhere('listing.flaggedForReview = :flagged', { flagged: true });
      }

      // Order: flagged listings first, then by creation date (most recent first for rejected)
      queryBuilder.orderBy('listing.flaggedForReview', 'DESC');
      if (status === ListingStatus.REJECTED) {
        // For rejected listings, show most recent first
        queryBuilder.addOrderBy('listing.createdAt', 'DESC');
      } else {
        queryBuilder.addOrderBy('listing.createdAt', 'ASC');
      }

      const skip = (page - 1) * limit;
      const take = Math.min(limit, 100);

      const [listings, total] = await queryBuilder.skip(skip).take(take).getManyAndCount();

      // For each listing, get validation results and expiration info
      const enhancedListings = await Promise.all(
        listings.map(async (listing) => {
          const validations = await this.validationRepository.find({
            where: { listingId: listing.id },
            order: { validatedAt: 'DESC' },
          });

          return {
            ...listing,
            validationHistory: validations,
            expiresAt: listing.expiresAt,
            daysUntilExpiration: listing.expiresAt
              ? Math.ceil((listing.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null,
          };
        }),
      );

      return {
        data: enhancedListings,
        total,
        page,
        limit: take,
        totalPages: Math.ceil(total / take),
      };
    } catch (error: any) {
      console.error('Error in getModerationQueueEnhanced:', error);
      throw new BadRequestException(
        `Failed to fetch moderation queue: ${error.message || 'Unknown error'}`,
      );
    }
  }

  // Moderation Statistics
  async getModerationStats(): Promise<any> {
    try {
      const totalPending = await this.listingsRepository.count({
        where: { status: ListingStatus.PENDING },
      });

      const totalRejected = await this.listingsRepository.count({
        where: { status: ListingStatus.REJECTED },
      });

      const autoRejected = await this.listingsRepository.count({
        where: { status: ListingStatus.REJECTED, autoValidated: true },
      });

      const autoRejectionRate = totalRejected > 0 ? (autoRejected / totalRejected) * 100 : 0;

      // Get average validation score
      const validationStats = await this.listingsRepository
        .createQueryBuilder('listing')
        .select('AVG(listing.validationScore)', 'avgScore')
        .where('listing.validationScore IS NOT NULL')
        .getRawOne();

      const avgValidationScore = validationStats?.avgScore
        ? parseFloat(validationStats.avgScore)
        : 0;

      const flaggedCount = await this.listingsRepository.count({
        where: { flaggedForReview: true },
      });

      return {
        totalPending,
        totalRejected,
        autoRejected,
        autoRejectionRate: Math.round(autoRejectionRate * 100) / 100,
        avgValidationScore: Math.round(avgValidationScore * 100) / 100,
        flaggedCount,
      };
    } catch (error: any) {
      console.error('Error in getModerationStats:', error);
      throw new BadRequestException(
        `Failed to fetch moderation stats: ${error.message || 'Unknown error'}`,
      );
    }
  }

  // Common Rejection Reasons
  async getCommonRejectionReasons(limit: number = 10): Promise<any[]> {
    try {
      const rejections = await this.listingsRepository
        .createQueryBuilder('listing')
        .select('listing.rejectionReason', 'reason')
        .addSelect('COUNT(*)', 'count')
        .where('listing.status = :status', { status: ListingStatus.REJECTED })
        .andWhere('listing.rejectionReason IS NOT NULL')
        .groupBy('listing.rejectionReason')
        .orderBy('count', 'DESC')
        .limit(limit)
        .getRawMany();

      return rejections.map((r) => ({
        reason: r.reason,
        count: parseInt(r.count, 10),
      }));
    } catch (error: any) {
      console.error('Error in getCommonRejectionReasons:', error);
      throw new BadRequestException(
        `Failed to fetch rejection reasons: ${error.message || 'Unknown error'}`,
      );
    }
  }

  // User Tier Statistics
  async getUserTierStats(): Promise<any> {
    try {
      // Query user_tiers table directly
      const tierStats = await this.adminsRepository.manager.query(`
        SELECT
          tier,
          COUNT(*) as user_count,
          SUM(total_listings_created) as total_listings,
          AVG(active_listings_count) as avg_active_listings
        FROM user_tiers
        GROUP BY tier
        ORDER BY
          CASE tier
            WHEN 'NEW' THEN 1
            WHEN 'VERIFIED' THEN 2
            WHEN 'PREMIUM' THEN 3
            WHEN 'AGENT' THEN 4
          END
      `);

      return tierStats.map((stat: any) => ({
        tier: stat.tier,
        userCount: parseInt(stat.user_count, 10),
        totalListings: parseInt(stat.total_listings || '0', 10),
        avgActiveListings: parseFloat(stat.avg_active_listings || '0'),
      }));
    } catch (error: any) {
      console.error('Error in getUserTierStats:', error);
      throw new BadRequestException(
        `Failed to fetch user tier stats: ${error.message || 'Unknown error'}`,
      );
    }
  }

  // Revenue Statistics
  async getRevenueStats(startDate: Date, endDate: Date): Promise<any> {
    try {
      const transactions = await this.transactionRepository
        .createQueryBuilder('transaction')
        .where('transaction.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate })
        .andWhere('transaction.status = :status', { status: 'completed' })
        .getMany();

      const totalRevenue = transactions.reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);

      // Group by promotion type
      const byType = transactions.reduce((acc: any, t) => {
        const type = t.type || 'other';
        if (!acc[type]) {
          acc[type] = { count: 0, revenue: 0 };
        }
        acc[type].count += 1;
        acc[type].revenue += parseFloat(t.amount.toString());
        return acc;
      }, {});

      // Group by date
      const byDate = transactions.reduce((acc: any, t) => {
        const date = t.createdAt.toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = { count: 0, revenue: 0 };
        }
        acc[date].count += 1;
        acc[date].revenue += parseFloat(t.amount.toString());
        return acc;
      }, {});

      return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalTransactions: transactions.length,
        byType: Object.entries(byType).map(([type, data]: [string, any]) => ({
          type,
          count: data.count,
          revenue: Math.round(data.revenue * 100) / 100,
        })),
        byDate: Object.entries(byDate)
          .map(([date, data]: [string, any]) => ({
            date,
            count: data.count,
            revenue: Math.round(data.revenue * 100) / 100,
          }))
          .sort((a, b) => a.date.localeCompare(b.date)),
      };
    } catch (error: any) {
      console.error('Error in getRevenueStats:', error);
      throw new BadRequestException(
        `Failed to fetch revenue stats: ${error.message || 'Unknown error'}`,
      );
    }
  }

  async upgradeUserTier(userId: string, newTier: string, adminId: string): Promise<any> {
    try {
      // Validate tier
      const validTiers = ['new', 'verified', 'premium', 'agent'];
      if (!validTiers.includes(newTier.toLowerCase())) {
        throw new BadRequestException('Invalid tier value');
      }

      // Find and update the customer
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (!customer) {
        throw new NotFoundException('User not found');
      }

      customer.tier = newTier;
      await this.customersRepository.save(customer);

      // Log the action
      await this.logAction(
        adminId,
        'user.tier_upgraded',
        'user',
        userId,
        {
          newTier,
          previousTier: customer.tier,
        },
      );

      return {
        success: true,
        message: `User tier upgraded to ${newTier}`,
      };
    } catch (error: any) {
      console.error('Error upgrading user tier:', error);
      throw new BadRequestException(
        error.message || 'Failed to upgrade user tier',
      );
    }
  }
}
