import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, IsNull, Not } from 'typeorm';
import {
  Agency,
  ResidentialComplex,
  UserPackage,
  EntityStatus,
  PackageType,
  UserPackageStatus,
  AuditModule,
  AuditAction,
  ActorType,
} from '@apartments/database';
import { AuditLogService } from '../../audit/audit-log.service';

export interface TrialEntity {
  id: string;
  name: string;
  type: 'agency' | 'residential_complex';
  trialStartAt: Date | null;
  trialEndAt: Date | null;
  trialListingQuota: number | null;
  trialIsActive: boolean;
  trialStatus: 'not_started' | 'active' | 'expired' | 'converted';
  daysRemaining: number | null;
  usedListings: number;
  hasActivePackage: boolean;
  entityStatus: EntityStatus;
  createdAt: Date;
}

export interface TrialStats {
  totalTrials: number;
  activeTrials: number;
  expiredTrials: number;
  convertedTrials: number;
  notStartedTrials: number;
  conversionRate: number;
  avgTrialDuration: number;
  expiringIn3Days: number;
}

@Injectable()
export class TrialsAdminService {
  constructor(
    @InjectRepository(Agency)
    private agencyRepository: Repository<Agency>,
    @InjectRepository(ResidentialComplex)
    private complexRepository: Repository<ResidentialComplex>,
    @InjectRepository(UserPackage)
    private userPackageRepository: Repository<UserPackage>,
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Get all trials with status
   */
  async getAllTrials(filters?: {
    type?: 'agency' | 'residential_complex';
    status?: 'not_started' | 'active' | 'expired' | 'converted';
    page?: number;
    limit?: number;
  }): Promise<{ data: TrialEntity[]; total: number; page: number; limit: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const now = new Date();

    const trials: TrialEntity[] = [];

    // Get agencies with trial info
    if (!filters?.type || filters.type === 'agency') {
      const agencies = await this.agencyRepository.find({
        where: { trialListingQuota: Not(IsNull()) },
        order: { createdAt: 'DESC' },
      });

      for (const agency of agencies) {
        const hasPackage = await this.hasActivePackage(null, agency.id);
        const trialStatus = this.calculateTrialStatus(agency, hasPackage, now);
        const daysRemaining = this.calculateDaysRemaining(agency.trialEndAt, now);

        trials.push({
          id: agency.id,
          name: agency.name,
          type: 'agency',
          trialStartAt: agency.trialStartAt,
          trialEndAt: agency.trialEndAt,
          trialListingQuota: agency.trialListingQuota,
          trialIsActive: agency.trialIsActive,
          trialStatus,
          daysRemaining,
          usedListings: agency.trialListingUsed ?? 0,
          hasActivePackage: hasPackage,
          entityStatus: agency.entityStatus,
          createdAt: agency.createdAt,
        });
      }
    }

    // Get residential complexes with trial info
    if (!filters?.type || filters.type === 'residential_complex') {
      const complexes = await this.complexRepository.find({
        where: { trialListingQuota: Not(IsNull()) },
        order: { createdAt: 'DESC' },
      });

      for (const complex of complexes) {
        const hasPackage = await this.hasActivePackage(complex.ownerId, null, complex.id);
        const trialStatus = this.calculateTrialStatus(complex, hasPackage, now);
        const daysRemaining = this.calculateDaysRemaining(complex.trialEndAt, now);

        trials.push({
          id: complex.id,
          name: complex.name,
          type: 'residential_complex',
          trialStartAt: complex.trialStartAt,
          trialEndAt: complex.trialEndAt,
          trialListingQuota: complex.trialListingQuota,
          trialIsActive: complex.trialIsActive,
          trialStatus,
          daysRemaining,
          usedListings: complex.trialListingUsed ?? 0,
          hasActivePackage: hasPackage,
          entityStatus: complex.entityStatus,
          createdAt: complex.createdAt,
        });
      }
    }

    // Filter by status
    let filteredTrials = trials;
    if (filters?.status) {
      filteredTrials = trials.filter((t) => t.trialStatus === filters.status);
    }

    // Sort by trial end date (expiring soon first)
    filteredTrials.sort((a, b) => {
      if (a.trialStatus === 'active' && b.trialStatus !== 'active') return -1;
      if (b.trialStatus === 'active' && a.trialStatus !== 'active') return 1;
      if (a.daysRemaining !== null && b.daysRemaining !== null) {
        return a.daysRemaining - b.daysRemaining;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Paginate
    const total = filteredTrials.length;
    const offset = (page - 1) * limit;
    const paginatedTrials = filteredTrials.slice(offset, offset + limit);

    return {
      data: paginatedTrials,
      total,
      page,
      limit,
    };
  }

  /**
   * Get trial statistics using DB-level aggregation (scalable for large datasets)
   */
  async getTrialStats(): Promise<TrialStats> {
    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    // Gather raw trial data from both entity types in parallel
    const [agencies, complexes] = await Promise.all([
      this.agencyRepository.find({
        where: { trialListingQuota: Not(IsNull()) },
        select: ['id', 'trialStartAt', 'trialEndAt', 'trialIsActive', 'trialListingQuota'],
      }),
      this.complexRepository.find({
        where: { trialListingQuota: Not(IsNull()) },
        select: ['id', 'ownerId', 'trialStartAt', 'trialEndAt', 'trialIsActive', 'trialListingQuota'],
      }),
    ]);

    // Check active packages in bulk to avoid N+1
    const agencyIds = agencies.map((a) => a.id);
    const complexEntries = complexes.map((c) => ({ ownerId: c.ownerId, id: c.id }));

    const activeAgencyPackages = agencyIds.length
      ? await this.userPackageRepository
          .createQueryBuilder('up')
          .select('up.entityId', 'entityId')
          .where('up.entityType = :type', { type: PackageType.AGENCY })
          .andWhere('up.entityId IN (:...ids)', { ids: agencyIds })
          .andWhere('up.status = :status', { status: UserPackageStatus.ACTIVE })
          .andWhere('up.endDate > :now', { now })
          .getRawMany()
      : [];
    const agencyWithPackage = new Set((activeAgencyPackages as { entityId: string }[]).map((r) => r.entityId));

    const complexIds = complexes.map((c) => c.id);
    const activeComplexPackages = complexIds.length
      ? await this.userPackageRepository
          .createQueryBuilder('up')
          .select('up.entityId', 'entityId')
          .where('up.entityType = :type', { type: PackageType.RESIDENTIAL_COMPLEX })
          .andWhere('up.entityId IN (:...ids)', { ids: complexIds })
          .andWhere('up.status = :status', { status: UserPackageStatus.ACTIVE })
          .andWhere('up.endDate > :now', { now })
          .getRawMany()
      : [];
    const complexWithPackage = new Set((activeComplexPackages as { entityId: string }[]).map((r) => r.entityId));

    // Compute stats in-memory from the slim data
    let activeTrials = 0;
    let expiredTrials = 0;
    let convertedTrials = 0;
    let notStartedTrials = 0;
    let expiringIn3Days = 0;
    let durationSum = 0;
    let durationCount = 0;

    const classify = (
      entity: { trialStartAt?: Date | null; trialEndAt?: Date | null; trialIsActive?: boolean },
      hasPackage: boolean,
    ) => {
      const status = this.calculateTrialStatus(entity, hasPackage, now);
      if (status === 'active') {
        activeTrials++;
        const days = this.calculateDaysRemaining(entity.trialEndAt, now);
        if (days !== null && days <= 3) expiringIn3Days++;
      } else if (status === 'expired') {
        expiredTrials++;
      } else if (status === 'converted') {
        convertedTrials++;
      } else {
        notStartedTrials++;
      }

      if (entity.trialStartAt && entity.trialEndAt && (status === 'expired' || status === 'converted')) {
        const start = new Date(entity.trialStartAt).getTime();
        const end = new Date(entity.trialEndAt).getTime();
        durationSum += (end - start) / (1000 * 60 * 60 * 24);
        durationCount++;
      }
    };

    for (const a of agencies) classify(a, agencyWithPackage.has(a.id));
    for (const c of complexes) classify(c, complexWithPackage.has(c.id));

    const totalTrials = agencies.length + complexes.length;
    const conversionBase = convertedTrials + expiredTrials;
    const conversionRate = conversionBase > 0 ? (convertedTrials / conversionBase) * 100 : 0;
    const avgDuration = durationCount > 0 ? durationSum / durationCount : 0;

    return {
      totalTrials,
      activeTrials,
      expiredTrials,
      convertedTrials,
      notStartedTrials,
      conversionRate: Number(conversionRate.toFixed(2)),
      avgTrialDuration: Number(avgDuration.toFixed(1)),
      expiringIn3Days,
    };
  }

  /**
   * Extend trial period
   */
  async extendTrial(
    entityId: string,
    entityType: 'agency' | 'residential_complex',
    additionalDays: number,
    adminUserId: string,
    reason: string,
  ) {
    if (additionalDays < 1 || additionalDays > 30) {
      throw new BadRequestException('Additional days must be between 1 and 30');
    }

    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Reason is required (minimum 3 characters)');
    }

    let entity: Agency | ResidentialComplex;
    let oldEndDate: Date | null;

    if (entityType === 'agency') {
      entity = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!entity) throw new NotFoundException('Agency not found');
      if (entity.entityStatus === EntityStatus.DRAFT) {
        throw new BadRequestException('Cannot extend trial for a DRAFT entity. Publish the brand page first.');
      }
      oldEndDate = entity.trialEndAt;

      const newEndDate = entity.trialEndAt
        ? new Date(entity.trialEndAt.getTime() + additionalDays * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + additionalDays * 24 * 60 * 60 * 1000);

      entity.trialEndAt = newEndDate;
      entity.trialIsActive = true;
      await this.agencyRepository.save(entity);
    } else {
      entity = await this.complexRepository.findOne({ where: { id: entityId } });
      if (!entity) throw new NotFoundException('Residential complex not found');
      if (entity.entityStatus === EntityStatus.DRAFT) {
        throw new BadRequestException('Cannot extend trial for a DRAFT entity. Publish the brand page first.');
      }
      oldEndDate = entity.trialEndAt;

      const newEndDate = entity.trialEndAt
        ? new Date(entity.trialEndAt.getTime() + additionalDays * 24 * 60 * 60 * 1000)
        : new Date(Date.now() + additionalDays * 24 * 60 * 60 * 1000);

      entity.trialEndAt = newEndDate;
      entity.trialIsActive = true;
      await this.complexRepository.save(entity);
    }

    // Log audit
    await this.auditLogService.log({
      module: AuditModule.OTHER,
      action: AuditAction.UPDATED,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      entityType: entityType,
      entityId: entityId,
      changes: {
        before: { trialEndAt: oldEndDate?.toISOString() },
        after: { trialEndAt: entity.trialEndAt?.toISOString() },
        fields: ['trialEndAt'],
      },
      metadata: { entityName: entity.name, additionalDays, reason },
    });

    return entity;
  }

  /**
   * Add trial quota
   */
  async addTrialQuota(
    entityId: string,
    entityType: 'agency' | 'residential_complex',
    additionalQuota: number,
    adminUserId: string,
    reason: string,
  ) {
    if (additionalQuota < 1 || additionalQuota > 50) {
      throw new BadRequestException('Additional quota must be between 1 and 50');
    }

    let entity: Agency | ResidentialComplex;
    let oldQuota: number | null;

    if (entityType === 'agency') {
      entity = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!entity) throw new NotFoundException('Agency not found');
      oldQuota = entity.trialListingQuota;
      entity.trialListingQuota = (entity.trialListingQuota || 0) + additionalQuota;
      await this.agencyRepository.save(entity);
    } else {
      entity = await this.complexRepository.findOne({ where: { id: entityId } });
      if (!entity) throw new NotFoundException('Residential complex not found');
      oldQuota = entity.trialListingQuota;
      entity.trialListingQuota = (entity.trialListingQuota || 0) + additionalQuota;
      await this.complexRepository.save(entity);
    }

    // Log audit
    await this.auditLogService.log({
      module: AuditModule.OTHER,
      action: AuditAction.UPDATED,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      entityType: entityType,
      entityId: entityId,
      changes: {
        before: { trialListingQuota: oldQuota },
        after: { trialListingQuota: entity.trialListingQuota },
        fields: ['trialListingQuota'],
      },
      metadata: { entityName: entity.name, additionalQuota, reason },
    });

    return entity;
  }

  /**
   * Manually start trial
   */
  async startTrial(
    entityId: string,
    entityType: 'agency' | 'residential_complex',
    durationDays: number,
    listingQuota: number,
    adminUserId: string,
  ) {
    const now = new Date();
    const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    let entity: Agency | ResidentialComplex;

    if (entityType === 'agency') {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) throw new NotFoundException('Agency not found');

      agency.trialStartAt = now;
      agency.trialEndAt = endDate;
      agency.trialListingQuota = listingQuota;
      agency.trialIsActive = true;
      await this.agencyRepository.save(agency);
      entity = agency;
    } else {
      const complex = await this.complexRepository.findOne({ where: { id: entityId } });
      if (!complex) throw new NotFoundException('Residential complex not found');

      complex.trialStartAt = now;
      complex.trialEndAt = endDate;
      complex.trialListingQuota = listingQuota;
      complex.trialIsActive = true;
      await this.complexRepository.save(complex);
      entity = complex;
    }

    // Log audit
    await this.auditLogService.log({
      module: AuditModule.OTHER,
      action: AuditAction.CREATED,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      entityType,
      entityId,
      changes: {
        before: {},
        after: { trialStartAt: now.toISOString(), trialEndAt: endDate.toISOString(), trialListingQuota: listingQuota },
        fields: ['trialStartAt', 'trialEndAt', 'trialListingQuota', 'trialIsActive'],
      },
      metadata: { entityName: entity.name, durationDays, listingQuota },
    });

    return entity;
  }

  // Helper methods
  private calculateTrialStatus(
    entity: { trialStartAt?: Date | null; trialEndAt?: Date | null; trialIsActive?: boolean },
    hasActivePackage: boolean,
    now: Date,
  ): 'not_started' | 'active' | 'expired' | 'converted' {
    if (hasActivePackage) {
      return 'converted';
    }

    if (!entity.trialStartAt) {
      return 'not_started';
    }

    if (entity.trialEndAt && new Date(entity.trialEndAt) < now) {
      return 'expired';
    }

    if (entity.trialIsActive && entity.trialEndAt && new Date(entity.trialEndAt) > now) {
      return 'active';
    }

    return 'not_started';
  }

  private calculateDaysRemaining(endAt: Date | null | undefined, now: Date): number | null {
    if (!endAt) return null;
    const end = new Date(endAt);
    const diff = end.getTime() - now.getTime();
    if (diff < 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  private async hasActivePackage(userId?: string | null, agencyId?: string | null, complexId?: string | null): Promise<boolean> {
    const now = new Date();

    if (agencyId) {
      const activePackage = await this.userPackageRepository.findOne({
        where: {
          entityType: PackageType.AGENCY,
          entityId: agencyId,
          status: UserPackageStatus.ACTIVE,
          endDate: MoreThan(now),
        },
      });
      return !!activePackage;
    }

    if (complexId && userId) {
      const activePackage = await this.userPackageRepository.findOne({
        where: {
          userId,
          entityType: PackageType.RESIDENTIAL_COMPLEX,
          entityId: complexId,
          status: UserPackageStatus.ACTIVE,
          endDate: MoreThan(now),
        },
      });
      return !!activePackage;
    }

    return false;
  }

}
