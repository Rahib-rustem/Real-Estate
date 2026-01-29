import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ServiceBalance, ListingBalance, PackageType } from '@apartments/database';

@Injectable()
export class BalanceService {
  constructor(
    @InjectRepository(ServiceBalance)
    private readonly serviceBalanceRepository: Repository<ServiceBalance>,
    @InjectRepository(ListingBalance)
    private readonly listingBalanceRepository: Repository<ListingBalance>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Initialize service balance for a user/entity
   */
  async initializeServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    initialBalance: number,
  ): Promise<ServiceBalance> {
    // Check if balance already exists
    const existing = await this.serviceBalanceRepository.findOne({
      where: { userId, entityType, entityId },
    });

    if (existing) {
      // Add to existing balance
      existing.balance = Number(existing.balance) + initialBalance;
      existing.lastUpdated = new Date();
      return this.serviceBalanceRepository.save(existing);
    }

    // Create new balance
    const balance = this.serviceBalanceRepository.create({
      userId,
      entityType,
      entityId,
      balance: initialBalance,
      lastUpdated: new Date(),
    });

    return this.serviceBalanceRepository.save(balance);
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
   */
  async deductServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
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

      if (Number(balance.balance) < amount) {
        throw new BadRequestException(
          `Insufficient balance. Available: ${balance.balance} AZN, Required: ${amount} AZN`,
        );
      }

      balance.balance = Number(balance.balance) - amount;
      balance.lastUpdated = new Date();

      return manager.save(balance);
    });
  }

  /**
   * Add to service balance with pessimistic locking
   * Prevents race conditions when multiple requests try to add simultaneously
   */
  async addServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
    amount: number,
  ): Promise<ServiceBalance> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the row for update to prevent race conditions
      let balance = await manager.findOne(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });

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

      return manager.save(balance);
    });
  }

  /**
   * Initialize listing balance for an agency
   */
  async initializeListingBalance(
    agencyId: string,
    initialQuota: number,
  ): Promise<ListingBalance> {
    // Check if balance already exists
    const existing = await this.listingBalanceRepository.findOne({
      where: { agencyId },
    });

    if (existing) {
      // Add to existing quota
      existing.quota = existing.quota + initialQuota;
      existing.lastUpdated = new Date();
      return this.listingBalanceRepository.save(existing);
    }

    // Create new balance
    const balance = this.listingBalanceRepository.create({
      agencyId,
      quota: initialQuota,
      used: 0,
      lastUpdated: new Date(),
    });

    return this.listingBalanceRepository.save(balance);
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
   * Use listing quota (deduct from quota) with pessimistic locking
   * Prevents race conditions when multiple listings are created simultaneously
   */
  async useListingQuota(agencyId: string): Promise<ListingBalance> {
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

      balance.used = balance.used + 1;
      balance.lastUpdated = new Date();

      return manager.save(balance);
    });
  }

  /**
   * Check if agency has available listing quota.
   * Returns true (unlimited) if no listing balance record exists (no package purchased).
   * Only enforces quota if a balance record exists with quota > 0.
   */
  async hasListingQuota(agencyId: string): Promise<boolean> {
    const balance = await this.getListingBalance(agencyId);
    if (!balance) return true; // No package = no quota limit (unlimited)
    if (balance.quota === 0) return true; // Quota of 0 means not enforced
    return balance.used < balance.quota;
  }

  /**
   * Get remaining listing quota
   */
  async getRemainingListingQuota(agencyId: string): Promise<number> {
    const balance = await this.getListingBalance(agencyId);
    if (!balance) return 0;
    return Math.max(0, balance.quota - balance.used);
  }

  /**
   * Reset service balance (when package expires)
   */
  async resetServiceBalance(
    userId: string,
    entityType: PackageType,
    entityId: string,
  ): Promise<void> {
    const balance = await this.getServiceBalance(userId, entityType, entityId);
    if (balance) {
      balance.balance = 0;
      balance.lastUpdated = new Date();
      await this.serviceBalanceRepository.save(balance);
    }
  }

  /**
   * Reset listing balance (when package expires)
   */
  async resetListingBalance(agencyId: string): Promise<void> {
    const balance = await this.getListingBalance(agencyId);
    if (balance) {
      balance.quota = 0;
      balance.used = 0;
      balance.lastUpdated = new Date();
      await this.listingBalanceRepository.save(balance);
    }
  }
}
