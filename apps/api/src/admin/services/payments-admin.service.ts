import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  TransactionEntity,
  PersonalAccountTransaction,
  PaymentWebhookEvent,
} from '@apartments/database';
import { TransactionStatus, TransactionType } from '@apartments/shared';
import { PaymentWebhookProcessorService } from '../../listings/services/payment-webhook-processor.service';

import { getErrorMessage } from '../../common/types/errors.types';
export type PaymentIntentRecord = {
  id: string;
  userId: string;
  provider: string | null;
  paymentIntentId?: string | null;
  status: string;
  amount: number;
  currency: string;
  purpose: 'promotion_purchase' | 'personal_account_topup';
  relatedId?: string | null;
  createdAt: Date;
  source: 'transactions' | 'personal_account';
};

@Injectable()
export class PaymentsAdminService {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(PersonalAccountTransaction)
    private readonly personalAccountTransactionRepository: Repository<PersonalAccountTransaction>,
    @InjectRepository(PaymentWebhookEvent)
    private readonly webhookRepository: Repository<PaymentWebhookEvent>,
    private readonly paymentWebhookProcessor: PaymentWebhookProcessorService,
  ) {}

  async getPaymentIntents(filters: {
    page?: number;
    limit?: number;
    provider?: string;
    status?: string;
    purpose?: string;
    userId?: string;
    paymentIntentId?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const offset = (page - 1) * limit;

    const txQuery = this.transactionRepository
      .createQueryBuilder('t')
      .where('t.type = :type', { type: TransactionType.PROMOTION_PURCHASE })
      .andWhere('t.paymentIntentId IS NOT NULL');

    if (filters.status) {
      txQuery.andWhere('t.status = :status', { status: filters.status as TransactionStatus });
    }
    if (filters.provider) {
      txQuery.andWhere('t.paymentProvider = :provider', { provider: filters.provider });
    }
    if (filters.userId) {
      txQuery.andWhere('t.userId = :userId', { userId: filters.userId });
    }
    if (filters.paymentIntentId) {
      txQuery.andWhere('t.paymentIntentId = :paymentIntentId', {
        paymentIntentId: filters.paymentIntentId,
      });
    }

    const paQuery = this.personalAccountTransactionRepository
      .createQueryBuilder('p')
      .where('p.type = :type', { type: 'top_up' })
      .andWhere('p.paymentRef IS NOT NULL');

    if (filters.status) {
      paQuery.andWhere('p.status = :status', { status: filters.status });
    }
    if (filters.userId) {
      paQuery.andWhere('p.userId = :userId', { userId: filters.userId });
    }
    if (filters.paymentIntentId) {
      paQuery.andWhere('p.paymentRef = :paymentRef', { paymentRef: filters.paymentIntentId });
    }

    if (filters.provider) {
      paQuery.andWhere('p.paymentMethod = :paymentMethod', { paymentMethod: filters.provider });
    }

    if (filters.purpose && filters.purpose !== 'promotion_purchase') {
      // If purpose filter excludes promotions, return only personal account or empty
      if (filters.purpose === 'personal_account_topup') {
        const [paItems, paTotal] = await paQuery
          .orderBy('p.createdAt', 'DESC')
          .skip(offset)
          .take(limit)
          .getManyAndCount();

        const mapped = paItems.map((p) => this.mapPersonalAccountToIntent(p));
        return {
          data: mapped,
          total: paTotal,
          page,
          limit,
          totalPages: Math.ceil(paTotal / limit),
        };
      }

      return { data: [], total: 0, page, limit, totalPages: 0 };
    }

    const [txItems, txTotal] = await txQuery.getManyAndCount();
    const [paItems, paTotal] = await paQuery.getManyAndCount();

    const combined = [
      ...txItems.map((t) => this.mapTransactionToIntent(t)),
      ...paItems.map((p) => this.mapPersonalAccountToIntent(p)),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const paged = combined.slice(offset, offset + limit);
    const total = txTotal + paTotal;

    return { data: paged, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async getWebhookEvents(filters: {
    page?: number;
    limit?: number;
    provider?: string;
    status?: string;
    eventType?: string;
    eventId?: string;
    paymentIntentId?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const offset = (page - 1) * limit;

    const query = this.webhookRepository.createQueryBuilder('w');

    if (filters.provider) {
      query.andWhere('w.provider = :provider', { provider: filters.provider });
    }
    if (filters.status) {
      query.andWhere('w.status = :status', { status: filters.status });
    }
    if (filters.eventType) {
      query.andWhere('w.eventType = :eventType', { eventType: filters.eventType });
    }
    if (filters.eventId) {
      query.andWhere('w.eventId = :eventId', { eventId: filters.eventId });
    }

    if (filters.paymentIntentId) {
      query.andWhere(
        `(w.payload->'data'->'object'->>'id' = :pid OR w.payload->'data'->'object'->>'payment_intent' = :pid)`,
        { pid: filters.paymentIntentId },
      );
    }

    query.orderBy('w.createdAt', 'DESC').skip(offset).take(limit);

    const [items, total] = await query.getManyAndCount();
    return { data: items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async replayWebhookEvent(id: string): Promise<{ success: boolean }> {
    const event = await this.webhookRepository.findOne({ where: { id } });
    if (!event) {
      return { success: false };
    }

    try {
      await this.paymentWebhookProcessor.processStripeEvent(event.payload as { id: string; type: string; data?: { object?: unknown } });
      await this.webhookRepository.update(
        { id },
        { status: 'processed', processedAt: new Date(), error: null },
      );
      return { success: true };
    } catch (error: unknown) {
      await this.webhookRepository.update(
        { id },
        {
          status: 'failed',
          processedAt: new Date(),
          error: getErrorMessage(error) || 'Unknown error',
        },
      );
      return { success: false };
    }
  }

  private mapTransactionToIntent(t: TransactionEntity): PaymentIntentRecord {
    return {
      id: t.id,
      userId: t.userId,
      provider: t.paymentProvider || null,
      paymentIntentId: t.paymentIntentId || null,
      status: t.status,
      amount: Number(t.amount),
      currency: t.currency,
      purpose: 'promotion_purchase',
      relatedId: t.listingId || null,
      createdAt: t.createdAt,
      source: 'transactions',
    };
  }

  private mapPersonalAccountToIntent(p: PersonalAccountTransaction): PaymentIntentRecord {
    return {
      id: p.id,
      userId: p.userId,
      provider: p.paymentMethod || null,
      paymentIntentId: p.paymentRef || null,
      status: p.status,
      amount: Number(p.amount),
      currency: 'AZN',
      purpose: 'personal_account_topup',
      relatedId: p.relatedEntityId || null,
      createdAt: p.createdAt,
      source: 'personal_account',
    };
  }
}
