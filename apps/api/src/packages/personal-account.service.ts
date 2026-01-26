import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  PersonalAccount,
  PersonalAccountTransaction,
  PaymentMethod,
  TransactionType,
  TransactionStatus,
} from '@apartments/database';

@Injectable()
export class PersonalAccountService {
  private readonly logger = new Logger(PersonalAccountService.name);

  constructor(
    @InjectRepository(PersonalAccount)
    private readonly personalAccountRepository: Repository<PersonalAccount>,
    @InjectRepository(PersonalAccountTransaction)
    private readonly transactionRepository: Repository<PersonalAccountTransaction>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Get or create personal account for user
   */
  async getOrCreateAccount(userId: string): Promise<PersonalAccount> {
    try {
      let account = await this.personalAccountRepository.findOne({
        where: { userId },
      });

      if (!account) {
        account = this.personalAccountRepository.create({
          userId,
          balance: 0,
          lastUpdated: new Date(),
        });
        account = await this.personalAccountRepository.save(account);
      }

      return account;
    } catch (err: any) {
      this.logger.error(`Error in getOrCreateAccount: ${err?.message}`, err?.stack);
      
      // Check if it's a table not found error
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        const tableName = err?.message?.match(/relation "([^"]+)"/)?.[1] || 'unknown';
        this.logger.error(`Table '${tableName}' does not exist. Database may need migrations or API server restart.`);
        throw new BadRequestException(
          `Personal account tables do not exist (missing: ${tableName}). Please run database migrations: npm run db:migrate. If migrations already ran, restart the API server.`
        );
      }
      
      throw err;
    }
  }

  /**
   * Get personal account balance
   */
  async getBalance(userId: string): Promise<number> {
    const account = await this.getOrCreateAccount(userId);
    return Number(account.balance);
  }

  /**
   * Top up personal account
   */
  async topUp(
    userId: string,
    amount: number,
    paymentMethod: PaymentMethod,
    paymentRef?: string,
  ): Promise<PersonalAccountTransaction> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (amount > 10000) {
      throw new BadRequestException('Maximum top-up amount is 10,000 AZN');
    }

    // Create transaction
    const transaction = this.transactionRepository.create({
      userId,
      type: TransactionType.TOP_UP,
      amount,
      status: TransactionStatus.PENDING,
      paymentMethod,
      paymentRef,
      description: `Şəxsi hesabın balansının artırılması - ${amount} AZN`,
    });

    const savedTransaction = await this.transactionRepository.save(transaction);

    // If payment is already confirmed (paymentRef provided), complete immediately
    if (paymentRef) {
      await this.completeTransaction(savedTransaction.id);
    }

    return savedTransaction;
  }

  /**
   * Complete a transaction (after payment confirmation) with pessimistic locking
   * Prevents double-completion and race conditions
   */
  async completeTransaction(transactionId: string): Promise<PersonalAccountTransaction> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the transaction row for update to prevent double-completion
      const transaction = await manager.findOne(PersonalAccountTransaction, {
        where: { id: transactionId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!transaction) {
        throw new NotFoundException(`Transaction ${transactionId} not found`);
      }

      if (transaction.status === TransactionStatus.COMPLETED) {
        return transaction; // Already completed (idempotent)
      }

      // Lock the account row for update to prevent race conditions
      const account = await manager.findOne(PersonalAccount, {
        where: { userId: transaction.userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!account) {
        throw new NotFoundException(`Account for user ${transaction.userId} not found`);
      }

      // Update transaction status
      transaction.status = TransactionStatus.COMPLETED;
      transaction.completedAt = new Date();
      await manager.save(transaction);

      // Update account balance based on transaction type
      if (transaction.type === TransactionType.TOP_UP) {
        account.balance = Number(account.balance) + Number(transaction.amount);
      } else if (transaction.type === TransactionType.REFUND) {
        account.balance = Number(account.balance) + Number(transaction.amount);
      } else if (transaction.type === TransactionType.PURCHASE) {
        account.balance = Number(account.balance) - Number(transaction.amount);
      }

      account.lastUpdated = new Date();
      await manager.save(account);

      return transaction;
    });
  }

  /**
   * Deduct from personal account with pessimistic locking
   * Prevents race conditions when multiple deductions happen simultaneously
   */
  async deduct(
    userId: string,
    amount: number,
    description: string,
    relatedEntityType?: string,
    relatedEntityId?: string,
  ): Promise<PersonalAccountTransaction> {
    return this.dataSource.transaction(async (manager) => {
      // Lock the account row for update to prevent race conditions
      const account = await manager.findOne(PersonalAccount, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!account) {
        throw new NotFoundException(`Account for user ${userId} not found`);
      }

      if (Number(account.balance) < amount) {
        throw new BadRequestException(
          `Insufficient balance. Available: ${account.balance} AZN, Required: ${amount} AZN`,
        );
      }

      // Create and save transaction
      const transaction = manager.create(PersonalAccountTransaction, {
        userId,
        type: TransactionType.PURCHASE,
        amount,
        status: TransactionStatus.COMPLETED,
        description,
        relatedEntityType,
        relatedEntityId,
        completedAt: new Date(),
      });
      const savedTransaction = await manager.save(transaction);

      // Update account balance atomically
      account.balance = Number(account.balance) - amount;
      account.lastUpdated = new Date();
      await manager.save(account);

      return savedTransaction;
    });
  }

  /**
   * Get user's transactions
   */
  async getTransactions(
    userId: string,
    type?: TransactionType,
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ transactions: PersonalAccountTransaction[]; total: number }> {
    try {
      const where: any = { userId };
      if (type) {
        where.type = type;
      }

      const [transactions, total] = await this.transactionRepository.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        take: limit,
        skip: offset,
      });

      return { transactions, total };
    } catch (err: any) {
      this.logger.error(`Error in getTransactions: ${err?.message}`, err?.stack);
      
      // Check if it's a table not found error
      if (err?.message?.includes('relation') && err?.message?.includes('does not exist')) {
        throw new BadRequestException(
          'Personal account transactions table does not exist. Please run database migrations: npm run db:migrate'
        );
      }
      
      throw err;
    }
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(transactionId: string): Promise<PersonalAccountTransaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${transactionId} not found`);
    }

    return transaction;
  }

  /**
   * Issue a refund to user's personal account
   * This is an admin operation
   */
  async issueRefund(
    userId: string,
    amount: number,
    reason: string,
    relatedEntityType?: string,
    relatedEntityId?: string,
    adminUserId?: string,
  ): Promise<PersonalAccountTransaction> {
    if (amount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0');
    }

    if (amount > 50000) {
      throw new BadRequestException('Maximum refund amount is 50,000 AZN');
    }

    // Verify user exists
    const account = await this.getOrCreateAccount(userId);

    // Create refund transaction
    const transaction = this.transactionRepository.create({
      userId,
      type: TransactionType.REFUND,
      amount,
      status: TransactionStatus.PENDING,
      description: `Geri ödəmə: ${reason}`,
      relatedEntityType,
      relatedEntityId,
      paymentRef: adminUserId ? `admin:${adminUserId}` : undefined,
    });

    const savedTransaction = await this.transactionRepository.save(transaction);

    // Complete immediately (add to balance)
    await this.completeTransaction(savedTransaction.id);

    this.logger.log(`Refund of ${amount} AZN issued to user ${userId} by admin ${adminUserId || 'system'}`);

    return savedTransaction;
  }

  /**
   * Get all transactions (admin view)
   */
  async getAllTransactions(
    filters: {
      userId?: string;
      type?: TransactionType;
      status?: TransactionStatus;
      startDate?: Date;
      endDate?: Date;
    },
    limit: number = 50,
    offset: number = 0,
  ): Promise<{ transactions: PersonalAccountTransaction[]; total: number }> {
    const qb = this.transactionRepository.createQueryBuilder('t');

    if (filters.userId) {
      qb.andWhere('t.user_id = :userId', { userId: filters.userId });
    }
    if (filters.type) {
      qb.andWhere('t.type = :type', { type: filters.type });
    }
    if (filters.status) {
      qb.andWhere('t.status = :status', { status: filters.status });
    }
    if (filters.startDate) {
      qb.andWhere('t.created_at >= :startDate', { startDate: filters.startDate });
    }
    if (filters.endDate) {
      qb.andWhere('t.created_at <= :endDate', { endDate: filters.endDate });
    }

    qb.orderBy('t.created_at', 'DESC');
    qb.skip(offset);
    qb.take(limit);

    const [transactions, total] = await qb.getManyAndCount();

    return { transactions, total };
  }

  /**
   * Get transaction statistics (admin)
   */
  async getTransactionStats(): Promise<{
    totalTopUps: number;
    totalPurchases: number;
    totalRefunds: number;
    pendingTransactions: number;
  }> {
    const [topUps, purchases, refunds, pending] = await Promise.all([
      this.transactionRepository
        .createQueryBuilder('t')
        .select('COALESCE(SUM(t.amount), 0)', 'total')
        .where('t.type = :type', { type: TransactionType.TOP_UP })
        .andWhere('t.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
      this.transactionRepository
        .createQueryBuilder('t')
        .select('COALESCE(SUM(t.amount), 0)', 'total')
        .where('t.type = :type', { type: TransactionType.PURCHASE })
        .andWhere('t.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
      this.transactionRepository
        .createQueryBuilder('t')
        .select('COALESCE(SUM(t.amount), 0)', 'total')
        .where('t.type = :type', { type: TransactionType.REFUND })
        .andWhere('t.status = :status', { status: TransactionStatus.COMPLETED })
        .getRawOne(),
      this.transactionRepository.count({
        where: { status: TransactionStatus.PENDING },
      }),
    ]);

    return {
      totalTopUps: parseFloat(topUps?.total || '0'),
      totalPurchases: parseFloat(purchases?.total || '0'),
      totalRefunds: parseFloat(refunds?.total || '0'),
      pendingTransactions: pending,
    };
  }
}
