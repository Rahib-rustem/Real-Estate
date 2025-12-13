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
import { ListingStatus, PermissionKey, ProfileData } from '@apartments/shared';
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

  async getModerationQueue(status?: ListingStatus): Promise<Listing[]> {
    try {
      const where: any = {};
      if (status) {
        where.status = status;
      } else {
        where.status = ListingStatus.PENDING;
      }

      const listings = await this.listingsRepository.find({
        where,
        relations: ['address', 'media', 'owner'],
        order: { createdAt: 'ASC' },
      });

      return listings;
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

  async getAllPublicUsers(): Promise<Customer[]> {
    return this.customersRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async createAdminUser(data: {
    mobileNumber: string;
    password: string;
    profileData?: ProfileData;
  }): Promise<AdminUser> {
    // Check if admin user already exists
    const existing = await this.adminUsersRepository.findOne({
      where: { mobileNumber: data.mobileNumber },
    });

    if (existing) {
      throw new BadRequestException('Admin user with this mobile number already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    const adminUser = this.adminUsersRepository.create({
      mobileNumber: data.mobileNumber,
      passwordHash,
      profileData: data.profileData,
      isActive: true,
    });

    return this.adminUsersRepository.save(adminUser);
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
}
