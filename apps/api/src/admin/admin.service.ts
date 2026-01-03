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
  ListingValidationEntity,
  TransactionEntity,
} from '@apartments/database';
import { ListingStatus, PermissionKey, ProfileData, PaginatedResponse } from '@apartments/shared';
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
