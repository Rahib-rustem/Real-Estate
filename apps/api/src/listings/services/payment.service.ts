import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionEntity, TransactionType, TransactionStatus } from '@apartments/database';
import { PromotionService } from './promotion.service';
import { PromotionType } from '@apartments/shared';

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
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    private readonly promotionService: PromotionService,
  ) {}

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
      paymentProvider: 'stripe', // or other provider
    });

    // TODO: Create actual payment intent with payment provider (Stripe, PayPal, etc.)
    // For now, returning a mock response
    // Example with Stripe:
    // const paymentIntent = await stripe.paymentIntents.create({
    //   amount: pricing.price * 100, // Amount in cents
    //   currency: 'azn',
    //   metadata: {
    //     transactionId: transaction.id,
    //     userId,
    //     listingId,
    //     promotionType,
    //   },
    // });

    return {
      transactionId: transaction.id,
      amount: pricing.price,
      currency: 'AZN',
      status: TransactionStatus.PENDING,
      // clientSecret: paymentIntent.client_secret, // For actual implementation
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
  async refundTransaction(transactionId: string): Promise<void> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new BadRequestException('Transaction not found');
    }

    if (transaction.status !== TransactionStatus.COMPLETED) {
      throw new BadRequestException('Only completed transactions can be refunded');
    }

    // TODO: Process refund with payment provider
    // Example with Stripe:
    // if (transaction.paymentIntentId) {
    //   await stripe.refunds.create({
    //     payment_intent: transaction.paymentIntentId,
    //   });
    // }

    // Update transaction status
    await this.transactionRepository.update(transactionId, {
      status: TransactionStatus.REFUNDED,
    });

    console.log(`Refunded transaction ${transactionId}`);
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
