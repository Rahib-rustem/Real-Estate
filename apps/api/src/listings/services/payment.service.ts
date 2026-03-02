import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionEntity } from '@apartments/database';
import { TransactionType, TransactionStatus, PromotionType } from '@apartments/shared';
import { PromotionService } from './promotion.service';
import { AdminNotificationService } from '../../notifications/admin-notification.service';
import { NotificationGateway } from '../../notifications/notification.gateway';

import { getErrorMessage } from '../../common/types/errors.types';
export interface CreatePaymentIntentDto {
  amount: number;
  currency: string;
  userId: string;
  listingId?: string;
  type: TransactionType;
  metadata?: Record<string, unknown>;
}

export interface PaymentIntentResponse {
  clientSecret?: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: TransactionStatus;
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  /** Stripe instance - dynamically imported when PAYMENT_PROVIDER=stripe. Typed loosely for optional dependency. */
  private stripe: Record<string, unknown> | null = null;
  private readonly paymentProvider: string;

  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    private readonly promotionService: PromotionService,
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
  ) {
    this.paymentProvider = process.env.PAYMENT_PROVIDER || 'mock';

    if (this.paymentProvider === 'stripe') {
      this.initializeStripe();
    }
  }

  /**
   * Initialize Stripe client
   */
  private async initializeStripe() {
    const apiKey = process.env.STRIPE_SECRET_KEY;

    if (!apiKey) {
      this.logger.error('STRIPE_SECRET_KEY not configured. Payment will use mock mode.');
      return;
    }

    try {
      // Dynamic import to avoid requiring Stripe in development
      const Stripe = (await import('stripe')).default;
      this.stripe = new Stripe(apiKey, { apiVersion: '2025-12-15.clover' }) as unknown as Record<
        string,
        unknown
      >;
      this.logger.log('Stripe payment provider initialized successfully');
    } catch (error) {
      this.logger.error(
        `Failed to initialize Stripe: ${error instanceof Error ? getErrorMessage(error) : String(error)}`,
      );
    }
  }

  /**
   * Create a payment intent for promotion purchase
   */
  async createPromotionPaymentIntent(
    userId: string,
    listingId: string,
    promotionType: PromotionType,
  ): Promise<PaymentIntentResponse> {
    // Calculate discounted price based on user's active package
    const { finalPrice } = await this.promotionService.calculatePromotionPrice(
      userId,
      listingId,
      promotionType,
    );

    // Create transaction record
    const transaction = await this.transactionRepository.save({
      userId,
      listingId,
      type: TransactionType.PROMOTION_PURCHASE,
      amount: finalPrice,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      paymentProvider: this.paymentProvider,
    });

    // Create payment intent based on provider
    if (this.paymentProvider === 'stripe' && this.stripe) {
      try {
        const paymentIntent = await (
          this.stripe!.paymentIntents as {
            create: (o: object) => Promise<{ id: string; client_secret?: string }>;
          }
        ).create({
          amount: Math.round(finalPrice * 100), // Convert AZN to cents
          currency: 'azn',
          metadata: {
            transactionId: transaction.id,
            userId,
            listingId,
            promotionType,
          },
          automatic_payment_methods: {
            enabled: true,
          },
        });

        // Update transaction with payment intent ID
        await this.transactionRepository.update(transaction.id, {
          paymentIntentId: paymentIntent.id,
        });

        return {
          transactionId: transaction.id,
          amount: finalPrice,
          currency: 'AZN',
          status: TransactionStatus.PENDING,
          clientSecret: paymentIntent.client_secret,
        };
      } catch (error) {
        this.logger.error(
          `Stripe payment intent creation failed: ${error instanceof Error ? getErrorMessage(error) : String(error)}`,
        );
        throw new BadRequestException('Failed to create payment intent');
      }
    }

    // Mock mode for development
    this.logger.warn(`Payment provider: ${this.paymentProvider} - Using mock payment`);
    return {
      transactionId: transaction.id,
      amount: finalPrice,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      clientSecret: `mock_client_secret_${transaction.id}`,
    };
  }

  /**
   * Create a payment intent for a scheduled promotion
   */
  async createScheduledPromotionPaymentIntent(
    userId: string,
    listingId: string,
    promotionType: PromotionType,
    scheduledStartDate: Date,
  ): Promise<PaymentIntentResponse> {
    const { finalPrice } = await this.promotionService.calculatePromotionPrice(
      userId,
      listingId,
      promotionType,
    );

    const transaction = await this.transactionRepository.save({
      userId,
      listingId,
      type: TransactionType.PROMOTION_PURCHASE,
      amount: finalPrice,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      paymentProvider: this.paymentProvider,
    });

    if (this.paymentProvider === 'stripe' && this.stripe) {
      try {
        const paymentIntent = await (
          this.stripe!.paymentIntents as {
            create: (o: object) => Promise<{ id: string; client_secret?: string }>;
          }
        ).create({
          amount: Math.round(finalPrice * 100),
          currency: 'azn',
          metadata: {
            transactionId: transaction.id,
            userId,
            listingId,
            promotionType,
            scheduledStartDate: scheduledStartDate.toISOString(),
            isScheduled: 'true',
          },
          automatic_payment_methods: {
            enabled: true,
          },
        });

        await this.transactionRepository.update(transaction.id, {
          paymentIntentId: paymentIntent.id,
        });

        return {
          transactionId: transaction.id,
          amount: finalPrice,
          currency: 'AZN',
          status: TransactionStatus.PENDING,
          clientSecret: paymentIntent.client_secret,
        };
      } catch (error) {
        this.logger.error(
          `Stripe payment intent creation failed: ${error instanceof Error ? getErrorMessage(error) : String(error)}`,
        );
        throw new BadRequestException('Failed to create payment intent');
      }
    }

    this.logger.warn(`Payment provider: ${this.paymentProvider} - Using mock payment`);
    return {
      transactionId: transaction.id,
      amount: finalPrice,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      clientSecret: `mock_client_secret_${transaction.id}`,
    };
  }

  /**
   * Handle payment success webhook
   */
  async handlePaymentSuccess(
    paymentIntentId: string,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    const transactionId = metadata.transactionId as string;
    const userId = metadata.userId as string;
    const listingId = metadata.listingId as string;
    const promotionType = metadata.promotionType as string;
    const scheduledStartDate = metadata.scheduledStartDate as string | undefined;
    const isScheduled = metadata.isScheduled as string | undefined;

    // Update transaction status
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.COMPLETED,
      completedAt: new Date(),
      paymentIntentId,
    });

    // Create promotion (scheduled or immediate)
    if (isScheduled === 'true' && scheduledStartDate) {
      await this.promotionService.createScheduledPromotionFromPayment(
        userId,
        listingId,
        promotionType as PromotionType,
        new Date(scheduledStartDate),
        paymentIntentId,
      );
    } else {
      await this.promotionService.createPromotion(
        userId,
        listingId,
        promotionType as PromotionType,
        paymentIntentId,
      );
    }

    // Get transaction for notification
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    // Create admin notification for payment received
    if (transaction) {
      try {
        const notification = await this.adminNotificationService.notifyTransaction(
          transactionId,
          'payment_received',
          transaction.amount,
          userId,
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          this.logger.warn(
            `⚠️ WebSocket broadcast failed for payment notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (error: unknown) {
        this.logger.error('❌ Error creating payment notification:', error);
        // Don't fail payment if notification fails
      }
    }

    console.log(`Payment successful for transaction ${transactionId}`);
  }

  /**
   * Handle payment failure
   */
  async handlePaymentFailure(paymentIntentId: string, transactionId: string): Promise<void> {
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.FAILED,
      paymentIntentId,
    });

    // Get transaction for notification
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    // Create admin notification for payment failure
    if (transaction) {
      try {
        const notification = await this.adminNotificationService.notifyTransaction(
          transactionId,
          'payment_failed',
          transaction.amount,
          transaction.userId,
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          this.logger.warn(
            `⚠️ WebSocket broadcast failed for payment failure notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (error: unknown) {
        this.logger.error('❌ Error creating payment failure notification:', error);
        // Don't fail if notification fails
      }
    }

    console.log(`Payment failed for transaction ${transactionId}`);
  }

  /**
   * Refund a transaction
   */
  async refundTransaction(transactionId: string, amount?: number): Promise<void> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new BadRequestException('Transaction not found');
    }

    if (transaction.status !== TransactionStatus.COMPLETED) {
      throw new BadRequestException('Only completed transactions can be refunded');
    }

    // Process refund with payment provider
    if (this.paymentProvider === 'stripe' && this.stripe && transaction.paymentIntentId) {
      try {
        const refundAmount = amount ? Math.round(amount * 100) : undefined;
        await (this.stripe!.refunds as { create: (o: object) => Promise<unknown> }).create({
          payment_intent: transaction.paymentIntentId,
          amount: refundAmount, // If undefined, Stripe refunds full amount
        });
        this.logger.log(`Stripe refund processed for transaction ${transactionId}`);
      } catch (error) {
        this.logger.error(
          `Stripe refund failed: ${error instanceof Error ? getErrorMessage(error) : String(error)}`,
        );
        throw new BadRequestException('Failed to process refund');
      }
    } else {
      this.logger.warn(`Mock refund for transaction ${transactionId}`);
    }

    // Update transaction status
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.REFUNDED,
    });

    // Create admin notification for refund
    try {
      const refundAmount = amount || transaction.amount;
      const notification = await this.adminNotificationService.notifyTransaction(
        transactionId,
        'refund_processed',
        refundAmount,
        transaction.userId,
      );

      // Broadcast notification via WebSocket
      try {
        await this.notificationGateway.broadcastNotification(notification);
      } catch (wsError: unknown) {
        this.logger.warn(
          `⚠️ WebSocket broadcast failed for refund notification:`,
          getErrorMessage(wsError),
        );
      }
    } catch (error: unknown) {
      this.logger.error('❌ Error creating refund notification:', error);
      // Don't fail refund if notification fails
    }

    this.logger.log(`Refunded transaction ${transactionId}`);
  }

  /**
   * Get user's transaction history
   */
  async getUserTransactions(userId: string, limit: number = 50): Promise<TransactionEntity[]> {
    return this.transactionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
      relations: ['listing'],
    });
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(transactionId: string): Promise<TransactionEntity> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
      relations: ['listing', 'user'],
    });

    if (!transaction) {
      throw new BadRequestException('Transaction not found');
    }

    return transaction;
  }

  /**
   * Get total revenue (admin)
   */
  async getTotalRevenue(): Promise<number> {
    const result = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('SUM(transaction.amount)', 'total')
      .where('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .getRawOne();

    return parseFloat(result?.total || '0');
  }

  /**
   * Get revenue by date range (admin)
   */
  async getRevenueByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const result = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('SUM(transaction.amount)', 'total')
      .where('transaction.status = :status', { status: TransactionStatus.COMPLETED })
      .andWhere('transaction.completed_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .getRawOne();

    return parseFloat(result?.total || '0');
  }

  /**
   * Create a free trial promotion (for testing or user rewards)
   */
  async createFreePromotion(
    userId: string,
    listingId: string,
    promotionType: PromotionType,
  ): Promise<void> {
    // Create transaction record (marked as completed)
    const transaction = await this.transactionRepository.save({
      userId,
      listingId,
      type: TransactionType.PROMOTION_PURCHASE,
      amount: 0,
      currency: 'AZN',
      status: TransactionStatus.COMPLETED,
      completedAt: new Date(),
      paymentProvider: 'free_trial',
    });

    // Create promotion
    await this.promotionService.createPromotion(userId, listingId, promotionType, transaction.id);

    console.log(`Created free promotion for user ${userId}, listing ${listingId}`);
  }
}
