import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentWebhookEvent } from '@apartments/database';

@Injectable()
export class PaymentWebhookService {
  constructor(
    @InjectRepository(PaymentWebhookEvent)
    private readonly webhookRepository: Repository<PaymentWebhookEvent>,
  ) {}

  async recordEvent(provider: string, eventId: string, eventType: string, payload: Record<string, any>) {
    const existing = await this.webhookRepository.findOne({ where: { provider, eventId } });
    if (existing) {
      return existing;
    }
    const entity = this.webhookRepository.create({
      provider,
      eventId,
      eventType,
      payload,
      status: 'received',
    });
    return this.webhookRepository.save(entity);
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
