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
        const usedListings = await this.getAgencyUsedListings(agency.id);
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
          usedListings,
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
        const usedListings = await this.getComplexUsedListings(complex.id);
        const trialStatus = this.calculateTrialStatus(complex, hasPackage, new Date());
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
          usedListings,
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
   * Get trial statistics
   */
  async getTrialStats(): Promise<TrialStats> {
    const now = new Date();
    const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const { data: allTrials } = await this.getAllTrials({ limit: 1000 });

    const activeTrials = allTrials.filter((t) => t.trialStatus === 'active').length;
    const expiredTrials = allTrials.filter((t) => t.trialStatus === 'expired').length;
    const convertedTrials = allTrials.filter((t) => t.trialStatus === 'converted').length;
    const notStartedTrials = allTrials.filter((t) => t.trialStatus === 'not_started').length;

    const expiringIn3Days = allTrials.filter(
      (t) => t.trialStatus === 'active' && t.daysRemaining !== null && t.daysRemaining <= 3,
    ).length;

    // Conversion rate = converted / (converted + expired)
    const conversionBase = convertedTrials + expiredTrials;
    const conversionRate = conversionBase > 0 ? (convertedTrials / conversionBase) * 100 : 0;

    // Average trial duration (for completed trials)
    const completedTrials = allTrials.filter(
      (t) => t.trialStartAt && t.trialEndAt && (t.trialStatus === 'expired' || t.trialStatus === 'converted'),
    );
    const avgDuration =
      completedTrials.length > 0
        ? completedTrials.reduce((sum, t) => {
            const start = new Date(t.trialStartAt!).getTime();
            const end = new Date(t.trialEndAt!).getTime();
            return sum + (end - start) / (1000 * 60 * 60 * 24);
          }, 0) / completedTrials.length
        : 0;

    return {
      totalTrials: allTrials.length,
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
      module: 'TRIALS' as any,
      action: 'UPDATE' as any,
      actorType: 'ADMIN' as any,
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
      module: 'TRIALS' as any,
      action: 'UPDATE' as any,
      actorType: 'ADMIN' as any,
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

    if (entityType === 'agency') {
      const agency = await this.agencyRepository.findOne({ where: { id: entityId } });
      if (!agency) throw new NotFoundException('Agency not found');

      agency.trialStartAt = now;
      agency.trialEndAt = endDate;
      agency.trialListingQuota = listingQuota;
      agency.trialIsActive = true;
      await this.agencyRepository.save(agency);

      return agency;
    } else {
      const complex = await this.complexRepository.findOne({ where: { id: entityId } });
      if (!complex) throw new NotFoundException('Residential complex not found');

      complex.trialStartAt = now;
      complex.trialEndAt = endDate;
      complex.trialListingQuota = listingQuota;
      complex.trialIsActive = true;
      await this.complexRepository.save(complex);

      return complex;
    }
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

  private async getAgencyUsedListings(agencyId: string): Promise<number> {
    // This would need access to listings repository
    // For now, return 0 - will be enhanced when integrated with listings
    return 0;
  }

  private async getComplexUsedListings(complexId: string): Promise<number> {
    return 0;
  }
}
