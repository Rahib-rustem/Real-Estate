import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentService } from './payment.service';
import { PersonalAccountService } from '../../packages/personal-account.service';
import { TransactionEntity, Refund, RefundStatus, RefundReason } from '@apartments/database';
import { TransactionStatus } from '@apartments/shared';
// Import the personal account TransactionStatus for PA transactions
import { TransactionStatus as PATransactionStatus } from '@apartments/database';

@Injectable()
export class PaymentWebhookProcessorService {
  private readonly logger = new Logger(PaymentWebhookProcessorService.name);

  constructor(
    private readonly paymentService: PaymentService,
    private readonly personalAccountService: PersonalAccountService,
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(Refund)
    private readonly refundRepository: Repository<Refund>,
  ) {}

  async processStripeEvent(event: any): Promise<void> {
    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailure(event.data.object);
        break;
      case 'payment_intent.canceled':
        await this.handlePaymentCanceled(event.data.object);
        break;
      case 'charge.refunded':
        await this.handleRefund(event.data.object);
        break;
      case 'checkout.session.completed':
        await this.handleCheckoutCompleted(event.data.object);
        break;
      case 'charge.dispute.created':
        await this.handleDisputeCreated(event.data.object);
        break;
      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }
  }

  private async handlePaymentSuccess(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    if (metadata?.personalAccountTransactionId) {
      this.logger.log(
        `Processing personal account top-up: ${paymentIntentId} for transaction: ${metadata.personalAccountTransactionId}`,
      );
      await this.personalAccountService.completeTransaction(metadata.personalAccountTransactionId);
      return;
    }

    if (!metadata || !metadata.transactionId) {
      this.logger.warn(`Payment intent ${paymentIntentId} missing transaction metadata`);
      return;
    }

    this.logger.log(`Processing successful payment: ${paymentIntentId} for transaction: ${metadata.transactionId}`);

    await this.paymentService.handlePaymentSuccess(paymentIntentId, metadata);
  }

  private async handlePaymentFailure(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    if (metadata?.personalAccountTransactionId) {
      this.logger.log(
        `Personal account top-up failed: ${paymentIntentId} for transaction: ${metadata.personalAccountTransactionId}`,
      );
      await this.personalAccountService.failTransaction(
        metadata.personalAccountTransactionId,
        PATransactionStatus.FAILED,
      );
      return;
    }

    if (!metadata || !metadata.transactionId) {
      this.logger.warn(`Payment intent ${paymentIntentId} missing transaction metadata`);
      return;
    }

    this.logger.log(`Processing failed payment: ${paymentIntentId} for transaction: ${metadata.transactionId}`);

    await this.paymentService.handlePaymentFailure(
      paymentIntentId,
      metadata.transactionId,
    );
  }

  private async handlePaymentCanceled(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    this.logger.log(`Payment canceled: ${paymentIntentId}`);

    if (metadata?.personalAccountTransactionId) {
      await this.personalAccountService.failTransaction(
        metadata.personalAccountTransactionId,
        PATransactionStatus.CANCELLED,
      );
      return;
    }

    if (metadata?.transactionId) {
      await this.paymentService.handlePaymentFailure(
        paymentIntentId,
        metadata.transactionId,
      );
    }
  }

  private async handleRefund(charge: any) {
    const { payment_intent: paymentIntentId, refunds } = charge;

    this.logger.log(`Refund webhook received for payment intent: ${paymentIntentId}`);

    if (!refunds?.data?.length) {
      this.logger.warn('No refund data in charge.refunded event');
      return;
    }

    const stripeRefund = refunds.data[0];
    const refundAmount = stripeRefund.amount / 100; // Convert from cents
    const refundId = stripeRefund.id;

    this.logger.log(`Stripe refund details: ${refundId}, Amount: ${refundAmount} ${stripeRefund.currency.toUpperCase()}`);

    // Find the transaction by paymentIntentId
    const transaction = await this.transactionRepository.findOne({
      where: { paymentIntentId },
    });

    if (!transaction) {
      this.logger.warn(`No transaction found for payment intent: ${paymentIntentId}`);
      return;
    }

    // Check if we already have a refund record for this Stripe refund ID
    const existingRefund = await this.refundRepository.findOne({
      where: { stripeRefundId: refundId },
    });

    if (existingRefund) {
      // Update existing refund status to completed
      existingRefund.status = RefundStatus.COMPLETED;
      existingRefund.processedAt = new Date();
      await this.refundRepository.save(existingRefund);
      this.logger.log(`Updated existing refund record: ${existingRefund.id}`);
    }
    // Note: We don't create new refund records from webhooks since we don't have admin context
    // Refunds should be initiated via admin panel which creates the record first

    // Calculate total refunded for this transaction
    const allRefunds = await this.refundRepository.find({
      where: { transactionId: transaction.id, status: RefundStatus.COMPLETED },
    });
    const totalRefunded = allRefunds.reduce((sum, r) => sum + Number(r.amount), 0);

    // Update transaction status based on refund amount
    if (totalRefunded >= Number(transaction.amount)) {
      transaction.status = TransactionStatus.REFUNDED;
      this.logger.log(`Transaction ${transaction.id} fully refunded`);
    } else {
      // Partial refund - keep as completed but log
      this.logger.log(`Transaction ${transaction.id} partially refunded: ${totalRefunded}/${transaction.amount}`);
    }
    await this.transactionRepository.save(transaction);
  }

  /**
   * Handle checkout session completed (for Stripe Checkout)
   */
  private async handleCheckoutCompleted(session: any) {
    const { payment_intent: paymentIntentId, metadata, amount_total } = session;

    this.logger.log(`Checkout session completed: ${session.id}`);

    if (metadata?.personalAccountTransactionId) {
      await this.personalAccountService.completeTransaction(metadata.personalAccountTransactionId);
      return;
    }

    if (metadata?.transactionId) {
      await this.paymentService.handlePaymentSuccess(paymentIntentId, metadata);
    }
  }

  /**
   * Handle charge dispute created (chargeback initiated)
   * Note: Disputes are logged but status is not changed since DISPUTED is not in the standard TransactionStatus enum.
   * Consider using a TransactionDispute entity to track disputes separately.
   */
  private async handleDisputeCreated(dispute: any) {
    const { payment_intent: paymentIntentId, amount, reason, status } = dispute;

    this.logger.warn(`⚠️ Dispute created for payment intent: ${paymentIntentId}`);
    this.logger.warn(`Dispute details: Amount: ${amount / 100}, Reason: ${reason}, Status: ${status}`);

    // Find the transaction by paymentIntentId
    const transaction = await this.transactionRepository.findOne({
      where: { paymentIntentId },
    });

    if (!transaction) {
      this.logger.warn(`No transaction found for disputed payment intent: ${paymentIntentId}`);
      return;
    }

    // Log the dispute - in a production system, you would:
    // 1. Create a TransactionDispute record
    // 2. Send admin notification
    // 3. Deactivate related promotion
    this.logger.warn(`Transaction ${transaction.id} has a dispute - manual review required`);

    // TODO: Create TransactionDispute record
    // TODO: Send admin notification about dispute
    // TODO: Deactivate related promotion if exists
  }
}
