import {
  Controller,
  Post,
  Headers,
  Req,
  RawBodyRequest,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../auth/decorators/public.decorator';
import { PaymentService } from './services/payment.service';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);
  private stripe: any = null;

  constructor(private readonly paymentService: PaymentService) {
    // Initialize Stripe for webhook verification
    this.initializeStripe();
  }

  private async initializeStripe() {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) {
      this.logger.warn('STRIPE_SECRET_KEY not configured. Webhook verification disabled.');
      return;
    }

    try {
      const Stripe = (await import('stripe')).default;
      this.stripe = new Stripe(apiKey, {
        apiVersion: '2025-12-15.clover',
      });
      this.logger.log('Stripe initialized for webhook verification');
    } catch (error) {
      this.logger.error(`Failed to initialize Stripe: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  @Post('stripe')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Stripe webhook endpoint',
    description: 'Handles Stripe webhook events with signature verification. Configure this URL in Stripe dashboard: https://your-domain.com/api/webhooks/stripe'
  })
  async handleStripeWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      this.logger.error('STRIPE_WEBHOOK_SECRET not configured. Webhook verification skipped.');
      // In development, allow webhooks without verification
      if (process.env.NODE_ENV === 'production') {
        throw new Error('Webhook secret not configured');
      }
      this.logger.warn('⚠️ Running in non-production mode - webhook verification disabled');
    }

    if (!this.stripe) {
      this.logger.error('Stripe not initialized. Cannot verify webhook.');
      throw new Error('Stripe not initialized');
    }

    let event: any;

    try {
      // Verify webhook signature
      if (webhookSecret) {
        // Get raw body - NestJS provides this via rawBody option in NestFactory.create
        const rawBody = req.rawBody;
        
        if (!rawBody || rawBody.length === 0) {
          this.logger.error('Raw body is missing - webhook verification cannot proceed');
          throw new Error('Raw body is required for webhook verification');
        }

        // Verify signature using Stripe
        event = this.stripe.webhooks.constructEvent(
          rawBody,
          signature,
          webhookSecret,
        );
        this.logger.log(`✅ Webhook signature verified for event: ${event.type}`);
      } else {
        // Development mode - parse without verification
        if (req.body && typeof req.body === 'object') {
          event = req.body;
        } else if (req.rawBody) {
          event = JSON.parse(req.rawBody.toString());
        } else {
          throw new Error('No request body available');
        }
        this.logger.warn('⚠️ Webhook processed without signature verification (development mode)');
      }
    } catch (err: any) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      // Return 400 Bad Request for signature verification failures
      throw new Error(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    this.logger.log(`Received Stripe webhook event: ${event.type} (ID: ${event.id})`);

    try {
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

        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }

      return { received: true, eventId: event.id };
    } catch (error: any) {
      this.logger.error(`Error processing webhook event ${event.type}:`, error);
      // Return 200 to prevent Stripe from retrying (we'll handle retries manually if needed)
      return { received: true, error: error.message };
    }
  }

  private async handlePaymentSuccess(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    if (!metadata || !metadata.transactionId) {
      this.logger.warn(`Payment intent ${paymentIntentId} missing transaction metadata`);
      return;
    }

    this.logger.log(`Processing successful payment: ${paymentIntentId} for transaction: ${metadata.transactionId}`);

    try {
      await this.paymentService.handlePaymentSuccess(paymentIntentId, metadata);
      this.logger.log(`✅ Successfully processed payment for transaction ${metadata.transactionId}`);
    } catch (error: any) {
      this.logger.error(`Failed to process payment success: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async handlePaymentFailure(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    if (!metadata || !metadata.transactionId) {
      this.logger.warn(`Payment intent ${paymentIntentId} missing transaction metadata`);
      return;
    }

    this.logger.log(`Processing failed payment: ${paymentIntentId} for transaction: ${metadata.transactionId}`);

    try {
      await this.paymentService.handlePaymentFailure(
        paymentIntentId,
        metadata.transactionId,
      );
      this.logger.log(`✅ Successfully processed payment failure for transaction ${metadata.transactionId}`);
    } catch (error: any) {
      this.logger.error(`Failed to process payment failure: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async handlePaymentCanceled(paymentIntent: any) {
    const { id: paymentIntentId, metadata } = paymentIntent;

    this.logger.log(`Payment canceled: ${paymentIntentId}`);

    if (metadata?.transactionId) {
      try {
        await this.paymentService.handlePaymentFailure(
          paymentIntentId,
          metadata.transactionId,
        );
      } catch (error: any) {
        this.logger.error(`Failed to process payment cancellation: ${error.message}`);
      }
    }
  }

  private async handleRefund(charge: any) {
    const { payment_intent: paymentIntentId, refunds } = charge;

    this.logger.log(`Refund processed for payment intent: ${paymentIntentId}`);

    // Stripe handles refunds automatically, we just need to log it
    // The refund endpoint in PaymentService handles manual refunds
    if (refunds?.data?.length > 0) {
      const refund = refunds.data[0];
      this.logger.log(`Refund details: ${refund.id}, Amount: ${refund.amount / 100} ${refund.currency.toUpperCase()}`);
    }
  }
}
