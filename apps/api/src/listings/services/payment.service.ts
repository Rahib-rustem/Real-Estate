import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionEntity } from '@apartments/database';
import { TransactionType, TransactionStatus, PromotionType } from '@apartments/shared';
import { PromotionService } from './promotion.service';

export interface CreatePaymentIntentDto {
  amount: number;
  currency: string;
  userId: string;
  listingId?: string;
  type: TransactionType;
  metadata?: Record<string, any>;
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
  private stripe: any = null;
  private readonly paymentProvider: string;

  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    private readonly promotionService: PromotionService,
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
      this.stripe = new Stripe(apiKey, {
        apiVersion: '2025-12-15.clover',
      });
      this.logger.log('Stripe payment provider initialized successfully');
    } catch (error) {
      this.logger.error(`Failed to initialize Stripe: ${error instanceof Error ? error.message : String(error)}`);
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
    // Get promotion pricing
    const pricing = this.promotionService.getPromotionPricing(promotionType);

    // Create transaction record
    const transaction = await this.transactionRepository.save({
      userId,
      listingId,
      type: TransactionType.PROMOTION_PURCHASE,
      amount: pricing.price,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      paymentProvider: this.paymentProvider,
    });

    // Create payment intent based on provider
    if (this.paymentProvider === 'stripe' && this.stripe) {
      try {
        const paymentIntent = await this.stripe.paymentIntents.create({
          amount: Math.round(pricing.price * 100), // Convert AZN to cents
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
          amount: pricing.price,
          currency: 'AZN',
          status: TransactionStatus.PENDING,
          clientSecret: paymentIntent.client_secret,
        };
      } catch (error) {
        this.logger.error(`Stripe payment intent creation failed: ${error instanceof Error ? error.message : String(error)}`);
        throw new BadRequestException('Failed to create payment intent');
      }
    }

    // Mock mode for development
    this.logger.warn(`Payment provider: ${this.paymentProvider} - Using mock payment`);
    return {
      transactionId: transaction.id,
      amount: pricing.price,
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
    metadata: Record<string, any>,
  ): Promise<void> {
    const { transactionId, userId, listingId, promotionType } = metadata;

    // Update transaction status
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.COMPLETED,
      completedAt: new Date(),
      paymentIntentId,
    });

    // Create promotion
    await this.promotionService.createPromotion(
      userId,
      listingId,
      promotionType as PromotionType,
      paymentIntentId,
    );

    console.log(`Payment successful for transaction ${transactionId}`);
  }

  /**
   * Handle payment failure
   */
  async handlePaymentFailure(
    paymentIntentId: string,
    transactionId: string,
  ): Promise<void> {
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.FAILED,
      paymentIntentId,
    });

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
        await this.stripe.refunds.create({
          payment_intent: transaction.paymentIntentId,
          amount: refundAmount, // If undefined, Stripe refunds full amount
        });
        this.logger.log(`Stripe refund processed for transaction ${transactionId}`);
      } catch (error) {
        this.logger.error(`Stripe refund failed: ${error instanceof Error ? error.message : String(error)}`);
        throw new BadRequestException('Failed to process refund');
      }
    } else {
      this.logger.warn(`Mock refund for transaction ${transactionId}`);
    }

    // Update transaction status
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.REFUNDED,
    });

    this.logger.log(`Refunded transaction ${transactionId}`);
  }

  /**
   * Get user's transaction history
   */
  async getUserTransactions(
    userId: string,
    limit: number = 50,
  ): Promise<TransactionEntity[]> {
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
    await this.promotionService.createPromotion(
      userId,
      listingId,
      promotionType,
      transaction.id,
    );

    console.log(`Created free promotion for user ${userId}, listing ${listingId}`);
  }
}
