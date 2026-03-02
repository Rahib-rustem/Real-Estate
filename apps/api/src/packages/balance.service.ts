import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import {
  ServiceBalance,
  ListingBalance,
  IndividualAgentListingBalance,
  PackageType,
  BalanceAdjustment,
  BalanceType,
  AdjustmentType,
} from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

@Injectable()
export class BalanceService {
  constructor(
    @InjectRepository(ServiceBalance)
    private readonly serviceBalanceRepository: Repository<ServiceBalance>,
    @InjectRepository(ListingBalance)
    private readonly listingBalanceRepository: Repository<ListingBalance>,
    @InjectRepository(IndividualAgentListingBalance)
    private readonly individualAgentListingBalanceRepository: Repository<IndividualAgentListingBalance>,
    @InjectRepository(BalanceAdjustment)
    private readonly balanceAdjustmentRepository: Repository<BalanceAdjustment>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Create a balance adjustment record for audit trail
   */
  private async createAdjustmentRecord(
    manager: EntityManager,
    params: {
      userId: string;
      entityType?: string;
      entityId?: string;
      balanceType: BalanceType;
      adjustmentType: AdjustmentType;
      amount: number;
      balanceBefore: number;
      balanceAfter: number;
      reason?: string;
      referenceType?: string;
      referenceId?: string;
    },
  ): Promise<BalanceAdjustment> {
    const adjustment = manager.create(BalanceAdjustment, {
      userId: params.userId,
      entityType: params.entityType,
      entityId: params.entityId,
      balanceType: params.balanceType,
      adjustmentType: params.adjustmentType,
      amount: Math.abs(params.amount),
      balanceBefore: params.balanceBefore,
      balanceAfter: params.balanceAfter,
      reason: params.reason,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
    });
    return manager.save(adjustment);
  }

  private async getAgencyTrialQuotaInfo(agencyId: string): Promise<{
    active: boolean;
    expired: boolean;
    quota: number;
    used: number;
    remaining: number;
    endAt?: Date;
  } | null> {
    const rows = await this.listingBalanceRepository.manager.query(
      `SELECT trial_start_at, trial_end_at, trial_listing_quota, trial_listing_used, trial_is_active FROM agencies WHERE id = $1`,
      [agencyId],
    );
    const row = rows?.[0];
    if (!row || !row.trial_start_at || !row.trial_end_at || !row.trial_is_active) {
      return null;
    }

    const endAt = new Date(row.trial_end_at);
    const now = new Date();
    const expired = endAt.getTime() < now.getTime();
    if (expired) {
      return {
        active: false,
        expired: true,
        quota: Number(row.trial_listing_quota || 0),
        used: 0,
        remaining: 0,
        endAt,
      };
    }

    const used = Number(row.trial_listing_used ?? 0);
    const quota = Number(row.trial_listing_quota || 0);
    const remaining = Math.max(0, quota - used);
    return {
      active: true,
      expired: false,
      quota,
      used,
      remaining,
      endAt,
    };
  }

  /**
   * Initialize service balance for a user/entity
   * Uses pessimistic locking to prevent race conditions during concurrent package activations
   */
  async initializeServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    initialBalance: number,
  ): Promise<ServiceBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock existing row if present to prevent concurrent initialization
      const existing = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      if (existing) {
        // Add to existing balance
        const balanceBefore = Number(existing.balance);
        existing.balance = balanceBefore + initialBalance;
        existing.lastUpdated = new Date();
        await manager.save(existing);

        await this.createAdjustmentRecord(manager, {
          userId,
          entityType,
          entityId,
          balanceType: BalanceType.SERVICE,
          adjustmentType: AdjustmentType.PACKAGE_GRANT,
          amount: initialBalance,
          balanceBefore,
          balanceAfter: Number(existing.balance),
          reason: 'Package activation - service balance initialized',
        });

        return existing;
      }

      // Create new balance
      const balance = manager.create(ServiceBalance, {
        userId,
        entityType,
        entityId,
        balance: initialBalance,
        lastUpdated: new Date(),
      });

      const saved = await manager.save(balance);

      await this.createAdjustmentRecord(manager, {
        userId,
        entityType,
        entityId,
        balanceType: BalanceType.SERVICE,
        adjustmentType: AdjustmentType.PACKAGE_GRANT,
        amount: initialBalance,
        balanceBefore: 0,
        balanceAfter: initialBalance,
        reason: 'Package activation - service balance initialized',
      });

      return saved;
    });
  }

  /**
   * Get service balance for a user/entity
   */
  async getServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<ServiceBalance | null> {
    return this.serviceBalanceRepository.findOne({
      where: { userId, entityType, entityId },
    });
  }

  /**
   * Get or create service balance (returns 0 if doesn't exist)
   */
  async getOrCreateServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<ServiceBalance> {
    let balance = await this.getServiceBalance(userId, entityType, entityId);

    if (!balance) {
      balance = this.serviceBalanceRepository.create({
        userId,
        entityType,
        entityId,
        balance: 0,
        lastUpdated: new Date(),
      });
      balance = await this.serviceBalanceRepository.save(balance);
    }

    return balance;
  }

  /**
   * Deduct from service balance with pessimistic locking
   * Prevents race conditions when multiple requests try to deduct simultaneously
   * Logs to BalanceAdjustment for audit trail
   */
  async deductServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
    options?: {
      adjustmentType?: AdjustmentType;
      reason?: string;
      referenceType?: string;
      referenceId?: string;
    },
  ): Promise<ServiceBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the row for update to prevent race conditions
      const balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        throw new BadRequestException(
          `No balance found for user ${userId}, entity ${entityType}:${entityId}`,
        );
      }

      const balanceBefore = Number(balance.balance);

      if (balanceBefore < amount) {
        const available = balanceBefore.toFixed(2);
        const required = Number(amount).toFixed(2);
        throw new BadRequestException({
          message: `Insufficient balance. Available: ${available} AZN, Required: ${required} AZN`,
          messageAz: `Balans kifayət deyil. Mövcud: ${available} AZN, Tələb olunan: ${required} AZN`,
          messageRu: `Недостаточно средств. Доступно: ${available} AZN, Требуется: ${required} AZN`,
        });
      }

      balance.balance = balanceBefore - amount;
      balance.lastUpdated = new Date();

      await manager.save(balance);

      // Create audit trail record
      await this.createAdjustmentRecord(manager, {
        userId,
        entityType,
        entityId,
        balanceType: BalanceType.SERVICE,
        adjustmentType: options?.adjustmentType || AdjustmentType.DEBIT,
        amount,
        balanceBefore,
        balanceAfter: Number(balance.balance),
        reason: options?.reason,
        referenceType: options?.referenceType,
        referenceId: options?.referenceId,
      });

      return balance;
    });
  }

  /**
   * Add to service balance with pessimistic locking
   * Prevents race conditions when multiple requests try to add simultaneously
   * Logs to BalanceAdjustment for audit trail
   */
  async addServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
    options?: {
      adjustmentType?: AdjustmentType;
      reason?: string;
      referenceType?: string;
      referenceId?: string;
    },
  ): Promise<ServiceBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the row for update to prevent race conditions
      let balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      const balanceBefore = balance ? Number(balance.balance) : 0;

      if (!balance) {
        // Create new balance if doesn't exist
        balance = manager.create(ServiceBalance, {
          userId,
          entityType,
          entityId,
          balance: amount,
          lastUpdated: new Date(),
        });
      } else {
        balance.balance = Number(balance.balance) + amount;
        balance.lastUpdated = new Date();
      }

      await manager.save(balance);

      // Create audit trail record
      await this.createAdjustmentRecord(manager, {
        userId,
        entityType,
        entityId,
        balanceType: BalanceType.SERVICE,
        adjustmentType: options?.adjustmentType || AdjustmentType.CREDIT,
        amount,
        balanceBefore,
        balanceAfter: Number(balance.balance),
        reason: options?.reason,
        referenceType: options?.referenceType,
        referenceId: options?.referenceId,
      });

      return balance;
    });
  }

  /**
   * Initialize listing balance for an agency
   * Uses pessimistic locking to prevent race conditions during concurrent package activations
   */
  async initializeListingBalance(agencyId: string, initialQuota: number): Promise<ListingBalance> {
    return this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (existing) {
        existing.quota = existing.quota + initialQuota;
        existing.lastUpdated = new Date();
        return manager.save(existing);
      }

      const balance = manager.create(ListingBalance, {
        agencyId,
        quota: initialQuota,
        used: 0,
        lastUpdated: new Date(),
      });

      return manager.save(balance);
    });
  }

  /**
   * Get listing balance for an agency
   */
  async getListingBalance(agencyId: string): Promise<ListingBalance | null> {
    return this.listingBalanceRepository.findOne({
      where: { agencyId },
    });
  }

  /**
   * Get or create listing balance (returns 0 quota if doesn't exist)
   */
  async getOrCreateListingBalance(agencyId: string): Promise<ListingBalance> {
    let balance = await this.getListingBalance(agencyId);

    if (!balance) {
      balance = this.listingBalanceRepository.create({
        agencyId,
        quota: 0,
        used: 0,
        lastUpdated: new Date(),
      });
      balance = await this.listingBalanceRepository.save(balance);
    }

    return balance;
  }

  /**
   * Add to listing balance with pessimistic locking
   * Prevents race conditions when multiple requests try to add simultaneously
   */
  async addListingBalance(agencyId: string, amount: number): Promise<ListingBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the row for update to prevent race conditions
      let balance = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        // Create new balance if doesn't exist
        balance = manager.create(ListingBalance, {
          agencyId,
          quota: amount,
          used: 0,
          lastUpdated: new Date(),
        });
      } else {
        balance.quota = balance.quota + amount;
        balance.lastUpdated = new Date();
      }

      return manager.save(balance);
    });
  }

  /**
   * Use listing quota (deduct from quota) with pessimistic locking
   * Prevents race conditions when multiple listings are created simultaneously
   */
  async useListingQuota(
    agencyId: string,
    options?: {
      userId?: string;
      reason?: string;
      referenceType?: string;
      referenceId?: string;
    },
  ): Promise<ListingBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the row for update to prevent race conditions
      const balance = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        throw new BadRequestException(
          'You have no listing quota. Please top up your balance or purchase a package to create listings.',
        );
      }

      if (balance.used >= balance.quota) {
        throw new BadRequestException(
          'Your listing quota is used up. Please top up your balance to create more listings.',
        );
      }

      const usedBefore = balance.used;
      balance.used = balance.used + 1;
      balance.lastUpdated = new Date();

      await manager.save(balance);

      // Create audit trail record if userId is provided
      if (options?.userId) {
        await this.createAdjustmentRecord(manager, {
          userId: options.userId,
          entityType: 'agency',
          entityId: agencyId,
          balanceType: BalanceType.LISTING,
          adjustmentType: AdjustmentType.DEBIT,
          amount: 1,
          balanceBefore: balance.quota - usedBefore,
          balanceAfter: balance.quota - balance.used,
          reason: options?.reason || 'Listing published',
          referenceType: options?.referenceType,
          referenceId: options?.referenceId,
        });
      }

      return balance;
    });
  }

  /**
   * Release one listing quota (undo useListingQuota) when a listing is rejected after payment
   */
  async releaseListingQuota(
    agencyId: string,
    options?: { userId?: string; reason?: string; referenceId?: string },
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });
      if (balance && balance.used > 0) {
        const usedBefore = balance.used;
        balance.used = balance.used - 1;
        balance.lastUpdated = new Date();
        await manager.save(balance);

        await this.createAdjustmentRecord(manager, {
          userId: options?.userId || 'system',
          entityType: 'agency',
          entityId: agencyId,
          balanceType: BalanceType.LISTING,
          adjustmentType: AdjustmentType.REFUND,
          amount: 1,
          balanceBefore: balance.quota - usedBefore,
          balanceAfter: balance.quota - balance.used,
          reason: options?.reason || 'Listing rejected - quota released',
          referenceType: 'listing',
          referenceId: options?.referenceId,
        });
      }
    });
  }

  /**
   * Check if agency has available listing quota.
   * Returns true only if package quota is available.
   */
  async hasListingQuota(agencyId: string): Promise<boolean> {
    const balance = await this.getListingBalance(agencyId);
    if (!balance) return false;
    if (balance.quota === 0) return false;
    return balance.used < balance.quota;
  }

  /**
   * Get remaining listing quota
   */
  async getRemainingListingQuota(agencyId: string): Promise<number> {
    const balance = await this.getListingBalance(agencyId);
    if (!balance || balance.quota === 0) {
      const trial = await this.getAgencyTrialQuotaInfo(agencyId);
      return trial?.active ? trial.remaining : 0;
    }
    return Math.max(0, balance.quota - balance.used);
  }

  /**
   * Get listing quota status with warning level for agencies
   * Returns quota info plus warning level:
   * - 'normal': <70% used
   * - 'warning': 70-89% used
   * - 'critical': 90-99% used
   * - 'exhausted': 100% used
   */
  async getListingQuotaStatus(agencyId: string): Promise<{
    quota: number;
    used: number;
    remaining: number;
    percentUsed: number;
    warningLevel: 'normal' | 'warning' | 'critical' | 'exhausted' | 'unlimited';
    message?: string;
    messageAz?: string;
  }> {
    const balance = await this.getListingBalance(agencyId);

    // No balance record or quota == 0 means no active package quota
    if (!balance || balance.quota === 0) {
      const trial = await this.getAgencyTrialQuotaInfo(agencyId);
      if (trial?.active) {
        const percentUsed = trial.quota > 0 ? Math.round((trial.used / trial.quota) * 100) : 0;
        let warningLevel: 'normal' | 'warning' | 'critical' | 'exhausted' = 'normal';
        if (percentUsed >= 100) warningLevel = 'exhausted';
        else if (percentUsed >= 90) warningLevel = 'critical';
        else if (percentUsed >= 70) warningLevel = 'warning';
        return {
          quota: trial.quota,
          used: trial.used,
          remaining: trial.remaining,
          percentUsed,
          warningLevel,
          message: 'Trial listing quota',
          messageAz: 'Sınaq elan limiti',
        };
      }
      return {
        quota: 0,
        used: 0,
        remaining: 0,
        percentUsed: 0,
        warningLevel: 'exhausted',
        message: 'No active listing quota. Package required.',
        messageAz: 'Aktiv elan limiti yoxdur. Paket tələb olunur.',
      };
    }

    const remaining = Math.max(0, balance.quota - balance.used);
    const percentUsed = Math.round((balance.used / balance.quota) * 100);

    let warningLevel: 'normal' | 'warning' | 'critical' | 'exhausted' = 'normal';
    let message: string | undefined;
    let messageAz: string | undefined;

    if (percentUsed >= 100) {
      warningLevel = 'exhausted';
      message =
        'Your listing quota is exhausted. Please upgrade your package or purchase a top-up.';
      messageAz = 'Elan limitiniz bitdi. Paketinizi yeniləyin və ya əlavə limit alın.';
    } else if (percentUsed >= 90) {
      warningLevel = 'critical';
      message = `Only ${remaining} listings remaining (${percentUsed}% used). Consider upgrading soon.`;
      messageAz = `Yalnız ${remaining} elan qaldı (${percentUsed}% istifadə olunub). Tezliklə yeniləməyi düşünün.`;
    } else if (percentUsed >= 70) {
      warningLevel = 'warning';
      message = `${remaining} listings remaining (${percentUsed}% used).`;
      messageAz = `${remaining} elan qaldı (${percentUsed}% istifadə olunub).`;
    }

    return {
      quota: balance.quota,
      used: balance.used,
      remaining,
      percentUsed,
      warningLevel,
      message,
      messageAz,
    };
  }

  /**
   * Get individual agent (Fərdi agent) listing balance for a user
   */
  async getIndividualAgentListingBalance(
    userId: string,
  ): Promise<IndividualAgentListingBalance | null> {
    return this.individualAgentListingBalanceRepository.findOne({
      where: { userId },
    });
  }

  /**
   * Get or create individual agent listing balance (returns 0 quota if doesn't exist)
   */
  async getOrCreateIndividualAgentListingBalance(
    userId: string,
  ): Promise<IndividualAgentListingBalance> {
    let balance = await this.getIndividualAgentListingBalance(userId);
    if (!balance) {
      balance = this.individualAgentListingBalanceRepository.create({
        userId,
        quota: 0,
        used: 0,
        lastUpdated: new Date(),
      });
      balance = await this.individualAgentListingBalanceRepository.save(balance);
    }
    return balance;
  }

  /**
   * Initialize individual agent listing balance (add quota; used when package activates)
   * Uses pessimistic locking to prevent race conditions during concurrent package activations
   */
  async initializeIndividualAgentListingBalance(
    userId: string,
    quota: number,
  ): Promise<IndividualAgentListingBalance> {
    return this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(IndividualAgentListingBalance, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (existing) {
        existing.quota = existing.quota + quota;
        existing.lastUpdated = new Date();
        return manager.save(existing);
      }

      const balance = manager.create(IndividualAgentListingBalance, {
        userId,
        quota,
        used: 0,
        lastUpdated: new Date(),
      });

      return manager.save(balance);
    });
  }

  /**
   * Use individual agent listing quota (deduct one) with pessimistic locking
   */
  async useIndividualAgentListingQuota(
    userId: string,
    options?: { reason?: string; referenceType?: string; referenceId?: string },
  ): Promise<IndividualAgentListingBalance> {
    return this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(IndividualAgentListingBalance, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!balance) {
        throw new BadRequestException(
          'Fərdi agent elan limitiniz yoxdur. Paket alın və ya balansınızdan ödəyin.',
        );
      }
      if (balance.used >= balance.quota) {
        throw new BadRequestException(
          'Fərdi agent elan limitiniz bitib. Paket yeniləyin və ya balansınızdan ödəyin.',
        );
      }
      balance.used = balance.used + 1;
      balance.lastUpdated = new Date();
      return manager.save(balance);
    });
  }

  /**
   * Release one individual agent listing quota when a listing is rejected after payment
   */
  async releaseIndividualAgentListingQuota(
    userId: string,
    options?: { reason?: string; referenceId?: string },
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(IndividualAgentListingBalance, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });
      if (balance && balance.used > 0) {
        const usedBefore = balance.used;
        balance.used = balance.used - 1;
        balance.lastUpdated = new Date();
        await manager.save(balance);

        await this.createAdjustmentRecord(manager, {
          userId,
          balanceType: BalanceType.LISTING,
          adjustmentType: AdjustmentType.REFUND,
          amount: 1,
          balanceBefore: balance.quota - usedBefore,
          balanceAfter: balance.quota - balance.used,
          reason: options?.reason || 'Listing rejected - individual agent quota released',
          referenceType: 'listing',
          referenceId: options?.referenceId,
        });
      }
    });
  }

  /**
   * Check if user has individual agent listing quota available
   */
  async hasIndividualAgentListingQuota(userId: string): Promise<boolean> {
    const balance = await this.getIndividualAgentListingBalance(userId);
    if (!balance || balance.quota === 0) return false;
    return balance.used < balance.quota;
  }

  /**
   * Get remaining individual agent listing quota
   */
  async getRemainingIndividualAgentListingQuota(userId: string): Promise<number> {
    const balance = await this.getIndividualAgentListingBalance(userId);
    if (!balance || balance.quota === 0) return 0;
    return Math.max(0, balance.quota - balance.used);
  }

  /**
   * Top up service balance directly (deducting from personal account)
   * Returns the updated balance
   */
  async topUpServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
  ): Promise<ServiceBalance> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (amount > 10000) {
      throw new BadRequestException('Maximum top-up amount is 10,000 AZN');
    }

    // Add to service balance (personal account deduction handled atomically in controller)
    return this.addServiceBalance(userId, entityType, entityId, amount);
  }

  /**
   * Atomically deduct from personal account and credit service balance in a single transaction.
   * Prevents money loss if one operation fails.
   */
  async topUpServiceBalanceAtomic(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
    personalAccountDeduct: (
      manager: EntityManager,
      userId: string,
      amount: number,
      description: string,
      relatedEntityType?: string,
      relatedEntityId?: string,
    ) => Promise<unknown>,
  ): Promise<ServiceBalance> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (amount > 10000) {
      throw new BadRequestException('Maximum top-up amount is 10,000 AZN');
    }

    return this.dataSource.transaction(async (manager) => {
      // Step 1: Deduct from personal account (with pessimistic lock inside)
      await personalAccountDeduct(
        manager,
        userId,
        amount,
        `Xidmət balansının artırılması - ${amount} AZN`,
        entityType,
        entityId,
      );

      // Step 2: Credit service balance (within same transaction)
      let balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      const balanceBefore = balance ? Number(balance.balance) : 0;

      if (!balance) {
        balance = manager.create(ServiceBalance, {
          userId,
          entityType,
          entityId,
          balance: amount,
          lastUpdated: new Date(),
        });
      } else {
        balance.balance = Number(balance.balance) + amount;
        balance.lastUpdated = new Date();
      }

      await manager.save(balance);

      // Create audit trail
      await this.createAdjustmentRecord(manager, {
        userId,
        entityType,
        entityId,
        balanceType: BalanceType.SERVICE,
        adjustmentType: AdjustmentType.CREDIT,
        amount,
        balanceBefore,
        balanceAfter: Number(balance.balance),
        reason: 'Service balance top-up from personal account',
      });

      return balance;
    });
  }

  /**
   * Reset service balance (when package expires)
   * Uses pessimistic locking to prevent race conditions with concurrent deductions
   */
  async resetServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

      if (balance && Number(balance.balance) > 0) {
        const balanceBefore = Number(balance.balance);
        balance.balance = 0;
        balance.lastUpdated = new Date();
        await manager.save(balance);

        await this.createAdjustmentRecord(manager, {
          userId,
          entityType,
          entityId,
          balanceType: BalanceType.SERVICE,
          adjustmentType: AdjustmentType.EXPIRY,
          amount: balanceBefore,
          balanceBefore,
          balanceAfter: 0,
          reason: 'Package expired - service balance reset',
        });
      }
    });
  }

  /**
   * Reset listing balance (when package expires)
   * Uses pessimistic locking to prevent race conditions with concurrent quota usage
   */
  async resetListingBalance(agencyId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });

      if (balance && (balance.quota > 0 || balance.used > 0)) {
        const quotaBefore = balance.quota;
        balance.quota = 0;
        balance.used = 0;
        balance.lastUpdated = new Date();
        await manager.save(balance);

        await this.createAdjustmentRecord(manager, {
          userId: 'system',
          entityType: 'agency',
          entityId: agencyId,
          balanceType: BalanceType.LISTING,
          adjustmentType: AdjustmentType.EXPIRY,
          amount: quotaBefore,
          balanceBefore: quotaBefore,
          balanceAfter: 0,
          reason: 'Package expired - listing balance reset',
        });
      }
    });
  }

  /**
   * Reset individual agent listing balance (when package expires)
   * Uses pessimistic locking to prevent race conditions
   */
  async resetIndividualAgentListingBalance(userId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const balance = await manager.findOne(IndividualAgentListingBalance, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (balance && (balance.quota > 0 || balance.used > 0)) {
        const quotaBefore = balance.quota;
        balance.quota = 0;
        balance.used = 0;
        balance.lastUpdated = new Date();
        await manager.save(balance);

        await this.createAdjustmentRecord(manager, {
          userId,
          balanceType: BalanceType.LISTING,
          adjustmentType: AdjustmentType.EXPIRY,
          amount: quotaBefore,
          balanceBefore: quotaBefore,
          balanceAfter: 0,
          reason: 'Package expired - individual agent listing balance reset',
        });
      }
    });
  }
}
