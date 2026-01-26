import { v4 as uuidv4 } from 'uuid';
import { TransactionType, TransactionStatus, PromotionType } from '@apartments/shared';

/**
 * Factory for creating test payment/transaction data
 * Follows enterprise patterns for payment testing
 */

export interface MockTransaction {
  id: string;
  userId: string;
  listingId: string | null;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  paymentProvider: string;
  paymentIntentId: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockPaymentIntent {
  id: string;
  client_secret: string;
  amount: number;
  currency: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'succeeded' | 'canceled';
  metadata: Record<string, string>;
}

/**
 * Create a mock transaction
 */
export function createMockTransaction(
  overrides: Partial<MockTransaction> = {},
): MockTransaction {
  const now = new Date();
  return {
    id: uuidv4(),
    userId: uuidv4(),
    listingId: uuidv4(),
    type: TransactionType.PROMOTION_PURCHASE,
    amount: 50,
    currency: 'AZN',
    status: TransactionStatus.PENDING,
    paymentProvider: 'mock',
    paymentIntentId: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

/**
 * Create a completed transaction
 */
export function createCompletedTransaction(
  overrides: Partial<MockTransaction> = {},
): MockTransaction {
  const now = new Date();
  return createMockTransaction({
    status: TransactionStatus.COMPLETED,
    completedAt: now,
    paymentIntentId: `pi_${uuidv4().replace(/-/g, '')}`,
    ...overrides,
  });
}

/**
 * Create a failed transaction
 */
export function createFailedTransaction(
  overrides: Partial<MockTransaction> = {},
): MockTransaction {
  return createMockTransaction({
    status: TransactionStatus.FAILED,
    paymentIntentId: `pi_${uuidv4().replace(/-/g, '')}`,
    ...overrides,
  });
}

/**
 * Create a refunded transaction
 */
export function createRefundedTransaction(
  overrides: Partial<MockTransaction> = {},
): MockTransaction {
  const now = new Date();
  const completedAt = new Date(now.getTime() - 86400000); // 1 day ago
  return createMockTransaction({
    status: TransactionStatus.REFUNDED,
    completedAt,
    paymentIntentId: `pi_${uuidv4().replace(/-/g, '')}`,
    ...overrides,
  });
}

/**
 * Create multiple mock transactions
 */
export function createMockTransactions(
  count: number,
  overrides: Partial<MockTransaction> = {},
): MockTransaction[] {
  return Array.from({ length: count }, (_, i) =>
    createMockTransaction({
      amount: 50 + i * 10,
      ...overrides,
    }),
  );
}

/**
 * Create a mock Stripe payment intent
 */
export function createMockPaymentIntent(
  overrides: Partial<MockPaymentIntent> = {},
): MockPaymentIntent {
  const id = `pi_${uuidv4().replace(/-/g, '')}`;
  return {
    id,
    client_secret: `${id}_secret_${uuidv4().replace(/-/g, '')}`,
    amount: 5000, // In cents (50 AZN)
    currency: 'azn',
    status: 'requires_payment_method',
    metadata: {
      transactionId: uuidv4(),
      userId: uuidv4(),
      listingId: uuidv4(),
      promotionType: PromotionType.FEATURED,
    },
    ...overrides,
  };
}

/**
 * Create mock Stripe service for unit tests
 */
export function createMockStripeService() {
  return {
    paymentIntents: {
      create: jest.fn().mockImplementation((params) => {
        const intent = createMockPaymentIntent({
          amount: params.amount,
          currency: params.currency,
          metadata: params.metadata,
        });
        return Promise.resolve(intent);
      }),
      retrieve: jest.fn().mockImplementation((id) => {
        return Promise.resolve(
          createMockPaymentIntent({ id, status: 'succeeded' }),
        );
      }),
      cancel: jest.fn().mockResolvedValue({ status: 'canceled' }),
    },
    refunds: {
      create: jest.fn().mockImplementation((params) => {
        return Promise.resolve({
          id: `re_${uuidv4().replace(/-/g, '')}`,
          payment_intent: params.payment_intent,
          amount: params.amount,
          status: 'succeeded',
        });
      }),
    },
    webhooks: {
      constructEvent: jest.fn().mockImplementation((payload, signature, secret) => {
        return JSON.parse(payload);
      }),
    },
  };
}

/**
 * Create webhook event payload for testing
 */
export function createWebhookEvent(
  type: 'payment_intent.succeeded' | 'payment_intent.payment_failed',
  paymentIntent: MockPaymentIntent,
) {
  return {
    id: `evt_${uuidv4().replace(/-/g, '')}`,
    type,
    data: {
      object: paymentIntent,
    },
    created: Math.floor(Date.now() / 1000),
  };
}

/**
 * Create promotion price calculation result
 */
export function createPromotionPriceResult(
  basePrice: number = 50,
  discount: number = 0,
) {
  return {
    basePrice,
    discount,
    finalPrice: basePrice - discount,
  };
}
