import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentWebhookEvent } from '@apartments/database';

export interface RecordEventResult {
  event: PaymentWebhookEvent;
  alreadyProcessed: boolean;
}

@Injectable()
export class PaymentWebhookService {
  private readonly logger = new Logger(PaymentWebhookService.name);

  constructor(
    @InjectRepository(PaymentWebhookEvent)
    private readonly webhookRepository: Repository<PaymentWebhookEvent>,
  ) {}

  async recordEvent(
    provider: string,
    eventId: string,
    eventType: string,
    payload: Record<string, unknown>,
  ): Promise<RecordEventResult> {
    const existing = await this.webhookRepository.findOne({ where: { provider, eventId } });
    if (existing) {
      if (existing.status === 'processed') {
        this.logger.log(`Webhook event ${eventId} already processed — skipping`);
        return { event: existing, alreadyProcessed: true };
      }
      // Event exists but failed previously — allow reprocessing
      return { event: existing, alreadyProcessed: false };
    }
    const entity = this.webhookRepository.create({
      provider,
      eventId,
      eventType,
      payload,
      status: 'received',
    });
    return { event: await this.webhookRepository.save(entity), alreadyProcessed: false };
  }

  async markProcessed(provider: string, eventId: string) {
    await this.webhookRepository.update(
      { provider, eventId },
      { status: 'processed', processedAt: new Date(), error: null },
    );
  }

  async markFailed(provider: string, eventId: string, error: string) {
    await this.webhookRepository.update(
      { provider, eventId },
      { status: 'failed', error, processedAt: new Date() },
    );
  }
}
