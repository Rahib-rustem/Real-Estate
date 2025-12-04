import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, AuditLog, Admin, Role, Permission } from '@apartments/database';
import { ListingStatus, PermissionKey } from '@apartments/shared';
import { User } from '@apartments/database';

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
}

