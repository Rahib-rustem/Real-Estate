import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  ServiceBalance,
  ListingBalance,
  BalanceAdjustment,
  BalanceType,
  AdjustmentType,
  Customer,
  Agency,
  PackageType,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
} from '@apartments/database';
import { AuditLogService } from '../../audit/audit-log.service';

@Injectable()
export class BalanceAdminService {
  constructor(
    @InjectRepository(ServiceBalance)
    private readonly serviceBalanceRepository: Repository<ServiceBalance>,
    @InjectRepository(ListingBalance)
    private readonly listingBalanceRepository: Repository<ListingBalance>,
    @InjectRepository(BalanceAdjustment)
    private readonly balanceAdjustmentRepository: Repository<BalanceAdjustment>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Agency)
    private readonly agencyRepository: Repository<Agency>,
    private readonly dataSource: DataSource,
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Get all service balances with pagination
   */
  async getServiceBalances(filters: {
    userId?: string;
    entityType?: string;
    entityId?: string;
    page: number;
    limit: number;
  }) {
    const { userId, entityType, entityId, page, limit } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.serviceBalanceRepository
      .createQueryBuilder('balance')
      .leftJoinAndSelect('balance.user', 'user');

    if (userId) {
      queryBuilder.andWhere('balance.userId = :userId', { userId });
    }
    if (entityType) {
      queryBuilder.andWhere('balance.entityType = :entityType', { entityType });
    }
    if (entityId) {
      queryBuilder.andWhere('balance.entityId = :entityId', { entityId });
    }

    queryBuilder.orderBy('balance.lastUpdated', 'DESC').skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data: data.map((b) => ({
        id: b.id,
        userId: b.userId,
        entityType: b.entityType,
        entityId: b.entityId,
        balance: Number(b.balance),
        lastUpdated: b.lastUpdated,
        user: b.user
          ? {
              id: b.user.id,
              mobileNumber: b.user.mobileNumber,
              firstName: b.user.profileData?.firstName,
              lastName: b.user.profileData?.lastName,
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get all listing balances with pagination
   */
  async getListingBalances(filters: {
    agencyId?: string;
    page: number;
    limit: number;
  }) {
    const { agencyId, page, limit } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.listingBalanceRepository
      .createQueryBuilder('balance')
      .leftJoinAndSelect('balance.agency', 'agency');

    if (agencyId) {
      queryBuilder.andWhere('balance.agencyId = :agencyId', { agencyId });
    }

    queryBuilder.orderBy('balance.lastUpdated', 'DESC').skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data: data.map((b) => ({
        id: b.id,
        agencyId: b.agencyId,
        quota: b.quota,
        used: b.used,
        remaining: Math.max(0, b.quota - b.used),
        lastUpdated: b.lastUpdated,
        agency: b.agency
          ? {
              id: b.agency.id,
              name: b.agency.name,
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Adjust service balance (credit or debit)
   */
  async adjustServiceBalance(
    userId: string,
    entityType: string,
    entityId: string,
    amount: number,
    reason: string,
    adminId: string,
  ) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Reason is required (min 3 characters)');
    }

    const pkgType = entityType as PackageType;

    return this.dataSource.transaction(async (manager) => {
      // Get or create balance
      let balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType: pkgType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      const balanceBefore = balance ? Number(balance.balance) : 0;

      if (!balance) {
        if (amount < 0) {
          throw new BadRequestException('Cannot deduct from non-existent balance');
        }
        balance = manager.create(ServiceBalance, {
          userId,
          entityType: pkgType,
          entityId,
          balance: amount,
          lastUpdated: new Date(),
        });
      } else {
        const newBalance = Number(balance.balance) + amount;
        if (newBalance < 0) {
          throw new BadRequestException(
            `Cannot deduct ${Math.abs(amount)} AZN. Current balance is ${balance.balance} AZN`,
          );
        }
        balance.balance = newBalance;
        balance.lastUpdated = new Date();
      }

      await manager.save(balance);

      // Create adjustment record
      const adjustment = manager.create(BalanceAdjustment, {
        userId,
        entityType,
        entityId,
        balanceType: BalanceType.SERVICE,
        adjustmentType: amount >= 0 ? AdjustmentType.ADMIN_GRANT : AdjustmentType.ADMIN_DEDUCT,
        amount: Math.abs(amount),
        balanceBefore,
        balanceAfter: Number(balance.balance),
        reason,
        adminId,
      });

      await manager.save(adjustment);

      // Audit log
      await this.auditLogService.log({
        module: AuditModuleEnum.USERS,
        actorType: ActorType.ADMIN,
        actorId: adminId,
        action: AuditAction.UPDATED,
        actionDescription: `Service balance ${amount >= 0 ? 'credited' : 'debited'} by ${Math.abs(amount)} AZN`,
        entityType: 'service_balance',
        entityId: balance.id,
        entityName: `Service balance for user ${userId}`,
        changes: {
          before: { balance: balanceBefore },
          after: { balance: Number(balance.balance) },
          fields: ['balance'],
        },
        metadata: { reason, amount },
      });

      return {
        success: true,
        balance: Number(balance.balance),
        adjustment: {
          id: adjustment.id,
          amount: adjustment.amount,
          type: adjustment.adjustmentType,
          balanceBefore,
          balanceAfter: Number(balance.balance),
        },
      };
    });
  }

  /**
   * Adjust listing balance (add or remove quota)
   */
  async adjustListingBalance(
    agencyId: string,
    amount: number,
    reason: string,
    adminId: string,
  ) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Reason is required (min 3 characters)');
    }

    // Verify agency exists
    const agency = await this.agencyRepository.findOne({ where: { id: agencyId } });
    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    return this.dataSource.transaction(async (manager) => {
      // Get or create balance
      let balance = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });

      const quotaBefore = balance ? balance.quota : 0;

      if (!balance) {
        if (amount < 0) {
          throw new BadRequestException('Cannot deduct from non-existent balance');
        }
        balance = manager.create(ListingBalance, {
          agencyId,
          quota: amount,
          used: 0,
          lastUpdated: new Date(),
        });
      } else {
        const newQuota = balance.quota + amount;
        if (newQuota < 0) {
          throw new BadRequestException(
            `Cannot deduct ${Math.abs(amount)} quota. Current quota is ${balance.quota}`,
          );
        }
        balance.quota = newQuota;
        balance.lastUpdated = new Date();
      }

      await manager.save(balance);

      // Create adjustment record
      const adjustment = manager.create(BalanceAdjustment, {
        userId: agency.ownerId || agencyId, // Use agency owner or agency ID
        entityType: 'agency',
        entityId: agencyId,
        balanceType: BalanceType.LISTING,
        adjustmentType: amount >= 0 ? AdjustmentType.ADMIN_GRANT : AdjustmentType.ADMIN_DEDUCT,
        amount: Math.abs(amount),
        balanceBefore: quotaBefore,
        balanceAfter: balance.quota,
        reason,
        adminId,
      });

      await manager.save(adjustment);

      // Audit log
      await this.auditLogService.log({
        module: AuditModuleEnum.AGENCIES,
        actorType: ActorType.ADMIN,
        actorId: adminId,
        action: AuditAction.UPDATED,
        actionDescription: `Listing quota ${amount >= 0 ? 'added' : 'removed'} by ${Math.abs(amount)}`,
        entityType: 'listing_balance',
        entityId: balance.id,
        entityName: `Listing balance for agency ${agency.name}`,
        changes: {
          before: { quota: quotaBefore },
          after: { quota: balance.quota },
          fields: ['quota'],
        },
        metadata: { reason, amount, agencyName: agency.name },
      });

      return {
        success: true,
        quota: balance.quota,
        used: balance.used,
        remaining: Math.max(0, balance.quota - balance.used),
        adjustment: {
          id: adjustment.id,
          amount: adjustment.amount,
          type: adjustment.adjustmentType,
          quotaBefore,
          quotaAfter: balance.quota,
        },
      };
    });
  }

  /**
   * Get balance adjustment history
   */
  async getBalanceAdjustments(filters: {
    userId?: string;
    balanceType?: 'service' | 'listing';
    page: number;
    limit: number;
  }) {
    const { userId, balanceType, page, limit } = filters;
    const skip = (page - 1) * limit;

    const queryBuilder = this.balanceAdjustmentRepository
      .createQueryBuilder('adjustment')
      .leftJoinAndSelect('adjustment.user', 'user')
      .leftJoinAndSelect('adjustment.admin', 'admin');

    if (userId) {
      queryBuilder.andWhere('adjustment.userId = :userId', { userId });
    }
    if (balanceType) {
      queryBuilder.andWhere('adjustment.balanceType = :balanceType', { balanceType });
    }

    queryBuilder.orderBy('adjustment.createdAt', 'DESC').skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data: data.map((a) => ({
        id: a.id,
        userId: a.userId,
        entityType: a.entityType,
        entityId: a.entityId,
        balanceType: a.balanceType,
        adjustmentType: a.adjustmentType,
        amount: Number(a.amount),
        balanceBefore: Number(a.balanceBefore),
        balanceAfter: Number(a.balanceAfter),
        reason: a.reason,
        createdAt: a.createdAt,
        user: a.user
          ? {
              id: a.user.id,
              firstName: a.user.profileData?.firstName,
              lastName: a.user.profileData?.lastName,
            }
          : null,
        admin: a.admin
          ? {
              id: a.admin.id,
              name: a.admin.profileData?.firstName || a.admin.mobileNumber,
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get balance statistics
   */
  async getBalanceStats() {
    // Service balance stats
    const serviceStats = await this.serviceBalanceRepository
      .createQueryBuilder('balance')
      .select('SUM(balance.balance)', 'totalServiceBalance')
      .addSelect('COUNT(*)', 'totalServiceAccounts')
      .getRawOne();

    // Listing balance stats
    const listingStats = await this.listingBalanceRepository
      .createQueryBuilder('balance')
      .select('SUM(balance.quota)', 'totalListingQuota')
      .addSelect('SUM(balance.used)', 'totalListingUsed')
      .addSelect('COUNT(*)', 'totalListingAccounts')
      .getRawOne();

    // Recent adjustments count
    const recentAdjustments = await this.balanceAdjustmentRepository
      .createQueryBuilder('adjustment')
      .where('adjustment.createdAt > :date', {
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
      })
      .getCount();

    return {
      service: {
        totalBalance: Number(serviceStats?.totalServiceBalance || 0),
        totalAccounts: Number(serviceStats?.totalServiceAccounts || 0),
      },
      listing: {
        totalQuota: Number(listingStats?.totalListingQuota || 0),
        totalUsed: Number(listingStats?.totalListingUsed || 0),
        totalRemaining:
          Number(listingStats?.totalListingQuota || 0) -
          Number(listingStats?.totalListingUsed || 0),
        totalAccounts: Number(listingStats?.totalListingAccounts || 0),
      },
      recentAdjustments,
    };
  }
}
