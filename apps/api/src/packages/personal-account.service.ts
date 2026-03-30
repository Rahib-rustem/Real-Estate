import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  PersonalAccount,
  PersonalAccountTransaction,
  PaymentMethod,
  TransactionType,
  TransactionStatus,
  Customer,
} from '@apartments/database';
import { NotificationService } from '../notifications/notification.service';
import { PAYMENT_PROVIDER, PaymentProvider } from '../payments/payment-provider.interface';
import { apiServerOrigin } from '../config/public-urls';
import { getErrorMessage, isErrorLike } from '../common/types';

export interface ReceiptData {
  receiptNumber: string;
  transactionId: string;
  date: string;
  time: string;
  type: string;
  typeAz: string;
  amount: number;
  status: string;
  statusAz: string;
  paymentMethod?: string;
  paymentMethodAz?: string;
  description?: string;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  html?: string;
}

@Injectable()
export class PersonalAccountService {
  private readonly logger = new Logger(PersonalAccountService.name);

  constructor(
    @InjectRepository(PersonalAccount)
    private readonly personalAccountRepository: Repository<PersonalAccount>,
    @InjectRepository(PersonalAccountTransaction)
    private readonly transactionRepository: Repository<PersonalAccountTransaction>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly dataSource: DataSource,
    @Inject(PAYMENT_PROVIDER)
    private readonly paymentGateway: PaymentProvider,
    @Optional()
    @Inject(forwardRef(() => NotificationService))
    private readonly notificationService?: NotificationService,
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
        try {
          account = this.personalAccountRepository.create({
            userId,
            balance: 0,
            lastUpdated: new Date(),
          });
          account = await this.personalAccountRepository.save(account);
        } catch (insertErr: unknown) {
          // Race: another request created the account - fetch it
          const msg = getErrorMessage(insertErr);
          const code =
            typeof insertErr === 'object' && insertErr !== null && 'code' in insertErr
              ? (insertErr as { code: string }).code
              : undefined;
          if (
            code === '23505' ||
            msg.includes('duplicate key') ||
            msg.includes('unique constraint')
          ) {
            account = await this.personalAccountRepository.findOne({ where: { userId } });
            if (!account) throw insertErr;
          } else {
            throw insertErr;
          }
        }
      }

      return account;
    } catch (err: unknown) {
      this.logger.error(
        `Error in getOrCreateAccount: ${getErrorMessage(err)}`,
        isErrorLike(err) ? err.stack : undefined,
      );

      // Check if it's a table not found error
      const msg = getErrorMessage(err);
      if (msg.includes('relation') && msg.includes('does not exist')) {
        const tableName = msg.match(/relation "([^"]+)"/)?.[1] || 'unknown';
        this.logger.error(
          `Table '${tableName}' does not exist. Database may need migrations or API server restart.`,
        );
        throw new BadRequestException(
          `Personal account tables do not exist (missing: ${tableName}). Please run database migrations: npm run db:migrate. If migrations already ran, restart the API server.`,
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
   * Create a payment intent for a top-up (real payment flow).
   * Returns transaction + clientSecret for Stripe, or mock secret in dev.
   */
  async createTopUpIntent(
    userId: string,
    amount: number,
    paymentMethod: PaymentMethod,
  ): Promise<{
    transaction: PersonalAccountTransaction;
    paymentUrl: string;
    orderId: string;
    orderSecret: string;
    paymentProvider: string;
  }> {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    if (amount > 10000) {
      throw new BadRequestException('Maximum top-up amount is 10,000 AZN');
    }

    const transaction = this.transactionRepository.create({
      userId,
      type: TransactionType.TOP_UP,
      amount,
      status: TransactionStatus.PENDING,
      paymentMethod,
      description: `Şəxsi hesabın balansının artırılması - ${amount} AZN`,
    });

    const savedTransaction = await this.transactionRepository.save(transaction);

    try {
      const callbackUrl = `${apiServerOrigin()}/api/v1/personal-account/payment-callback`;
      const order = await this.paymentGateway.createOrder({
        amount,
        description: `Apartments.az balans artırma - ${amount} AZN`,
        redirectUrl: callbackUrl,
        referenceId: savedTransaction.id,
        language: 'AZ',
        metadata: { userId, transactionId: savedTransaction.id },
      });

      await this.transactionRepository.update(savedTransaction.id, {
        paymentRef: order.orderId,
      });

      return {
        transaction: await this.transactionRepository.findOneBy({ id: savedTransaction.id }),
        paymentUrl: order.paymentUrl,
        orderId: order.orderId,
        orderSecret: order.orderSecret,
        paymentProvider: this.paymentGateway.name,
      };
    } catch (error) {
      this.logger.error(
        `Payment order creation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      // Mark transaction as failed
      await this.transactionRepository.update(savedTransaction.id, {
        status: TransactionStatus.FAILED,
      });
      throw new BadRequestException('Ödəniş yaradılarkən xəta baş verdi');
    }
  }

  /**
   * Verify payment status with the gateway and complete transaction if paid.
   * Called after the user is redirected back from the payment page.
   */
  async verifyAndCompletePayment(
    orderId: string,
    orderSecret: string,
  ): Promise<PersonalAccountTransaction> {
    // Find transaction by payment reference
    const transaction = await this.transactionRepository.findOne({
      where: { paymentRef: orderId },
    });

    if (!transaction) {
      throw new NotFoundException(`No transaction found for order ${orderId}`);
    }

    if (transaction.status === TransactionStatus.COMPLETED) {
      return transaction; // Already completed (idempotent)
    }

    // Verify with the payment gateway
    const orderStatus = await this.paymentGateway.getOrderStatus(orderId, orderSecret);

    if (orderStatus.isPaid) {
      return this.completeTransaction(transaction.id);
    }

    if (orderStatus.isFailed) {
      await this.transactionRepository.update(transaction.id, {
        status: TransactionStatus.FAILED,
      });
      throw new BadRequestException(`Ödəniş uğursuz oldu: ${orderStatus.status}`);
    }

    // Still pending
    throw new BadRequestException('Ödəniş hələ tamamlanmayıb');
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

      // Send balance top-up email notification (outside transaction for safety)
      if (transaction.type === TransactionType.TOP_UP && this.notificationService) {
        try {
          const customer = await this.customerRepository.findOne({
            where: { id: transaction.userId },
          });
          if (customer?.profileData?.email) {
            // Use setImmediate to avoid blocking the transaction
            const email = customer.profileData.email;
            const amount = Number(transaction.amount);
            const newBalance = Number(account.balance);
            const txId = transaction.id;
            setImmediate(() => {
              this.notificationService
                ?.sendBalanceTopUpConfirmation(email, amount, newBalance, txId)
                .catch((err: unknown) =>
                  this.logger.warn(`Failed to send top-up email: ${getErrorMessage(err)}`),
                );
            });
          }
        } catch (error: unknown) {
          this.logger.warn(`Failed to fetch customer for top-up email: ${getErrorMessage(error)}`);
        }
      }

      return transaction;
    });
  }

  /**
   * Mark a transaction as failed/cancelled (idempotent).
   */
  async failTransaction(
    transactionId: string,
    status: TransactionStatus = TransactionStatus.FAILED,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const transaction = await manager.findOne(PersonalAccountTransaction, {
        where: { id: transactionId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!transaction) {
        throw new NotFoundException(`Transaction ${transactionId} not found`);
      }

      if (transaction.status === TransactionStatus.COMPLETED) {
        return;
      }

      transaction.status = status;
      await manager.save(transaction);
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
        const available = Number(account.balance).toFixed(2);
        const required = Number(amount).toFixed(2);
        throw new BadRequestException({
          message: `Insufficient balance. Available: ${available} AZN, Required: ${required} AZN`,
          messageAz: `Balans kifayət deyil. Mövcud: ${available} AZN, Tələb olunan: ${required} AZN`,
          messageRu: `Недостаточно средств. Доступно: ${available} AZN, Требуется: ${required} AZN`,
        });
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
   * Refund to personal account (e.g., when a paid listing is later rejected)
   */
  async refund(
    userId: string,
    amount: number,
    description: string,
    relatedEntityType?: string,
    relatedEntityId?: string,
  ): Promise<PersonalAccountTransaction> {
    if (amount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0');
    }
    if (amount > 50000) {
      throw new BadRequestException('Maximum refund amount is 50,000 AZN');
    }

    return this.dataSource.transaction(async (manager) => {
      const account = await manager.findOne(PersonalAccount, {
        where: { userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!account) {
        throw new NotFoundException(`Account for user ${userId} not found`);
      }

      const transaction = manager.create(PersonalAccountTransaction, {
        userId,
        type: TransactionType.REFUND,
        amount,
        status: TransactionStatus.COMPLETED,
        description,
        relatedEntityType,
        relatedEntityId,
        completedAt: new Date(),
      });
      const savedTransaction = await manager.save(transaction);

      account.balance = Number(account.balance) + amount;
      account.lastUpdated = new Date();
      await manager.save(account);

      return savedTransaction;
    });
  }

  /**
   * Deduct from personal account using an external EntityManager (for atomic cross-service transactions).
   * The caller is responsible for wrapping this in a transaction.
   */
  async deductWithManager(
    manager: import('typeorm').EntityManager,
    userId: string,
    amount: number,
    description: string,
    relatedEntityType?: string,
    relatedEntityId?: string,
  ): Promise<PersonalAccountTransaction> {
    const account = await manager.findOne(PersonalAccount, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!account) {
      throw new NotFoundException(`Account for user ${userId} not found`);
    }

    if (Number(account.balance) < amount) {
      const available = Number(account.balance).toFixed(2);
      const required = Number(amount).toFixed(2);
      throw new BadRequestException({
        message: `Insufficient balance. Available: ${available} AZN, Required: ${required} AZN`,
        messageAz: `Balans kifayət deyil. Mövcud: ${available} AZN, Tələb olunan: ${required} AZN`,
        messageRu: `Недостаточно средств. Доступно: ${available} AZN, Требуется: ${required} AZN`,
      });
    }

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

    account.balance = Number(account.balance) - amount;
    account.lastUpdated = new Date();
    await manager.save(account);

    return savedTransaction;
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
      const where: { userId: string; type?: TransactionType } = { userId };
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
    } catch (err: unknown) {
      this.logger.error(
        `Error in getTransactions: ${getErrorMessage(err)}`,
        isErrorLike(err) ? err.stack : undefined,
      );

      // Check if it's a table not found error
      if (
        getErrorMessage(err).includes('relation') &&
        getErrorMessage(err).includes('does not exist')
      ) {
        throw new BadRequestException(
          'Personal account transactions table does not exist. Please run database migrations: npm run db:migrate',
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

    this.logger.log(
      `Refund of ${amount} AZN issued to user ${userId} by admin ${adminUserId || 'system'}`,
    );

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

  /**
   * Generate receipt/invoice for a transaction
   */
  async generateReceipt(transactionId: string, userId: string): Promise<ReceiptData> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId },
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction ${transactionId} not found`);
    }

    // Get user info
    const customer = await this.customerRepository.findOne({
      where: { id: userId },
    });

    const typeAzMap: Record<string, string> = {
      [TransactionType.TOP_UP]: 'Balansın artırılması',
      [TransactionType.PURCHASE]: 'Alış',
      [TransactionType.REFUND]: 'Geri ödəmə',
    };

    const statusAzMap: Record<string, string> = {
      [TransactionStatus.PENDING]: 'Gözləyir',
      [TransactionStatus.COMPLETED]: 'Tamamlandı',
      [TransactionStatus.FAILED]: 'Uğursuz',
      [TransactionStatus.CANCELLED]: 'Ləğv edildi',
    };

    const paymentMethodAzMap: Record<string, string> = {
      [PaymentMethod.BANK_CARD]: 'Bank kartı',
      [PaymentMethod.TERMINAL]: 'Terminal',
      [PaymentMethod.PORTMANAT]: 'Portmanat',
    };

    const date = new Date(transaction.createdAt);
    const receiptNumber = `QBZ-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${transaction.id.slice(-6).toUpperCase()}`;

    const receiptData: ReceiptData = {
      receiptNumber,
      transactionId: transaction.id,
      date: date.toLocaleDateString('az-AZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      time: date.toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      type: transaction.type,
      typeAz: typeAzMap[transaction.type] || transaction.type,
      amount: Number(transaction.amount),
      status: transaction.status,
      statusAz: statusAzMap[transaction.status] || transaction.status,
      paymentMethod: transaction.paymentMethod,
      paymentMethodAz: transaction.paymentMethod
        ? paymentMethodAzMap[transaction.paymentMethod]
        : undefined,
      description: transaction.description,
      userName:
        [customer?.profileData?.firstName, customer?.profileData?.lastName]
          .filter(Boolean)
          .join(' ') || customer?.mobileNumber,
      userPhone: customer?.mobileNumber,
      userEmail: customer?.profileData?.email,
    };

    // Generate HTML receipt
    receiptData.html = this.generateReceiptHtml(receiptData);

    return receiptData;
  }

  /**
   * Generate printable HTML receipt
   */
  private generateReceiptHtml(data: ReceiptData): string {
    const signClass =
      data.type === TransactionType.PURCHASE ? 'color: #dc2626;' : 'color: #16a34a;';
    const signPrefix = data.type === TransactionType.PURCHASE ? '-' : '+';

    return `
<!DOCTYPE html>
<html lang="az">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Qəbz ${data.receiptNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; background: #f3f4f6; padding: 20px; }
    .receipt { max-width: 400px; margin: 0 auto; background: white; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); overflow: hidden; }
    .header { background: #2563eb; color: white; padding: 24px; text-align: center; }
    .header h1 { font-size: 18px; margin-bottom: 4px; }
    .header .subtitle { font-size: 12px; opacity: 0.8; }
    .content { padding: 24px; }
    .receipt-number { text-align: center; padding: 12px; background: #f3f4f6; border-radius: 8px; margin-bottom: 20px; }
    .receipt-number .label { font-size: 11px; color: #6b7280; text-transform: uppercase; }
    .receipt-number .value { font-size: 14px; font-weight: bold; color: #1f2937; margin-top: 4px; }
    .amount { text-align: center; padding: 20px 0; border-bottom: 1px dashed #e5e7eb; margin-bottom: 20px; }
    .amount .value { font-size: 32px; font-weight: bold; ${signClass} }
    .amount .currency { font-size: 18px; ${signClass} }
    .details { margin-bottom: 20px; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #6b7280; font-size: 13px; }
    .detail-value { color: #1f2937; font-size: 13px; font-weight: 500; text-align: right; max-width: 60%; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 500; }
    .status.completed { background: #dcfce7; color: #16a34a; }
    .status.pending { background: #fef3c7; color: #d97706; }
    .status.failed { background: #fee2e2; color: #dc2626; }
    .footer { padding: 16px 24px; background: #f9fafb; text-align: center; font-size: 11px; color: #6b7280; }
    @media print {
      body { background: white; padding: 0; }
      .receipt { box-shadow: none; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <h1>Apartments.az</h1>
      <div class="subtitle">Əmlak axtarış platforması</div>
    </div>
    <div class="content">
      <div class="receipt-number">
        <div class="label">Qəbz nömrəsi</div>
        <div class="value">${data.receiptNumber}</div>
      </div>
      <div class="amount">
        <span class="value">${signPrefix}${data.amount.toFixed(2)}</span>
        <span class="currency">AZN</span>
      </div>
      <div class="details">
        <div class="detail-row">
          <span class="detail-label">Əməliyyat növü</span>
          <span class="detail-value">${data.typeAz}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Tarix</span>
          <span class="detail-value">${data.date}, ${data.time}</span>
        </div>
        ${
          data.paymentMethodAz
            ? `
        <div class="detail-row">
          <span class="detail-label">Ödəniş üsulu</span>
          <span class="detail-value">${data.paymentMethodAz}</span>
        </div>
        `
            : ''
        }
        <div class="detail-row">
          <span class="detail-label">Status</span>
          <span class="detail-value">
            <span class="status ${data.status}">${data.statusAz}</span>
          </span>
        </div>
        ${
          data.description
            ? `
        <div class="detail-row">
          <span class="detail-label">Təsvir</span>
          <span class="detail-value">${data.description}</span>
        </div>
        `
            : ''
        }
        ${
          data.userName
            ? `
        <div class="detail-row">
          <span class="detail-label">Müştəri</span>
          <span class="detail-value">${data.userName}</span>
        </div>
        `
            : ''
        }
      </div>
    </div>
    <div class="footer">
      <p>Əməliyyat ID: ${data.transactionId}</p>
      <p style="margin-top: 8px;">Bu qəbz elektron qaydada yaradılıb.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }
}
