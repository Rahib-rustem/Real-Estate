import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, AuditLog, Admin, Role, Permission, User } from '@apartments/database';
import { ListingStatus, PermissionKey, ProfileData } from '@apartments/shared';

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
    @InjectRepository(User)
    private usersRepository: Repository<User>,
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
    const where: any = {};
    if (status) {
      where.status = status;
    } else {
      where.status = ListingStatus.PENDING;
    }

    return this.listingsRepository.find({
      where,
      relations: ['address', 'media', 'owner'],
      order: { createdAt: 'ASC' },
    });
  }

  async checkPermission(userId: string, permissionKey: PermissionKey): Promise<boolean> {
    const admin = await this.adminsRepository.findOne({
      where: { userId },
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

  async getAuditLogs(
    entityType?: string,
    entityId?: string,
    limit = 100,
  ): Promise<AuditLog[]> {
    const where: any = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;

    return this.auditLogsRepository.find({
      where,
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }

  // User Management Methods
  async getAllUsers(): Promise<User[]> {
    return this.usersRepository.find({
      relations: ['adminRoles', 'adminRoles.role'],
      order: { createdAt: 'DESC' },
    });
  }

  async createUser(data: {
    mobileNumber: string;
    profileData?: ProfileData;
    isVerified?: boolean;
  }): Promise<User> {
    // Check if user already exists
    const existing = await this.usersRepository.findOne({
      where: { mobileNumber: data.mobileNumber },
    });

    if (existing) {
      throw new BadRequestException('User with this mobile number already exists');
    }

    const user = this.usersRepository.create({
      mobileNumber: data.mobileNumber,
      profileData: data.profileData,
      isVerified: data.isVerified ?? false,
    });

    return this.usersRepository.save(user);
  }

  async assignRoleToUser(userId: string, roleId: string, adminId: string): Promise<Admin> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const role = await this.rolesRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Check if user already has an admin role
    const existingAdmin = await this.adminsRepository.findOne({
      where: { userId },
    });

    if (existingAdmin) {
      // Update existing admin role
      const previousRoleId = existingAdmin.roleId;
      existingAdmin.roleId = roleId;
      await this.adminsRepository.save(existingAdmin);

      // Log audit
      await this.logAction(adminId, 'user.role.updated', 'admin', existingAdmin.id, {
        userId,
        roleId,
        previousRoleId,
      });

      return existingAdmin;
    } else {
      // Create new admin role
      const admin = this.adminsRepository.create({
        userId,
        roleId,
      });

      const saved = await this.adminsRepository.save(admin);

      // Log audit
      await this.logAction(adminId, 'user.role.assigned', 'admin', saved.id, {
        userId,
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
      where: { userId },
    });
    return !!admin;
  }
}

