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
import { PaymentWebhookService } from './services/payment-webhook.service';
import { PaymentWebhookProcessorService } from './services/payment-webhook-processor.service';

import { getErrorMessage } from '../common/types/errors.types';
@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  private readonly logger = new Logger(WebhooksController.name);
  /** Stripe instance - dynamically imported for webhook verification. Typed loosely for optional dependency. */
  private stripe: Record<string, unknown> | null = null;

  constructor(
    private readonly paymentWebhookService: PaymentWebhookService,
    private readonly paymentWebhookProcessor: PaymentWebhookProcessorService,
  ) {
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
      this.stripe = new Stripe(apiKey, { apiVersion: '2025-12-15.clover' }) as unknown as Record<string, unknown>;
      this.logger.log('Stripe initialized for webhook verification');
    } catch (error) {
      this.logger.error(
        `Failed to initialize Stripe: ${error instanceof Error ? getErrorMessage(error) : String(error)}`,
      );
    }
  }

  @Post('stripe')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Stripe webhook endpoint',
    description:
      'Handles Stripe webhook events with signature verification. Configure this URL in Stripe dashboard: https://your-domain.com/api/webhooks/stripe',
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

    let event: { id: string; type: string; data?: { object?: unknown } };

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
        event = (this.stripe as { webhooks: { constructEvent: (a: Buffer | string, b: string, c: string) => { id: string; type: string; data?: { object?: unknown } } } }).webhooks.constructEvent(rawBody, signature, webhookSecret);
        this.logger.log(`✅ Webhook signature verified for event: ${event.type}`);
      } else {
        // Development mode - parse without verification
        if (req.body && typeof req.body === 'object') {
          event = req.body as { id: string; type: string; data?: { object?: unknown } };
        } else if (req.rawBody) {
          event = JSON.parse(req.rawBody.toString()) as { id: string; type: string; data?: { object?: unknown } };
        } else {
          throw new Error('No request body available');
        }
        this.logger.warn('⚠️ Webhook processed without signature verification (development mode)');
      }
    } catch (err: unknown) {
      this.logger.error(`Webhook signature verification failed: ${getErrorMessage(err)}`);
      // Return 400 Bad Request for signature verification failures
      throw new Error(`Webhook Error: ${getErrorMessage(err)}`);
    }

    // Record webhook event (idempotent — skips already-processed events)
    const { alreadyProcessed } = await this.paymentWebhookService.recordEvent(
      'stripe',
      event.id,
      event.type,
      event,
    );

    if (alreadyProcessed) {
      this.logger.log(`Webhook event ${event.id} already processed — returning 200`);
      return { received: true, eventId: event.id, duplicate: true };
    }

    // Handle the event
    this.logger.log(`Received Stripe webhook event: ${event.type} (ID: ${event.id})`);

    try {
      await this.paymentWebhookProcessor.processStripeEvent(event);

      await this.paymentWebhookService.markProcessed('stripe', event.id);
      return { received: true, eventId: event.id };
    } catch (error: unknown) {
      this.logger.error(`Error processing webhook event ${event.type}:`, error);
      await this.paymentWebhookService.markFailed(
        'stripe',
        event.id,
        getErrorMessage(error) || 'Unknown error',
      );
      // Return 200 to prevent Stripe from retrying (we'll handle retries manually if needed)
      return { received: true, error: getErrorMessage(error) };
    }
  }
}
