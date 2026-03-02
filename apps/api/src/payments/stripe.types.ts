/**
 * Minimal Stripe types for webhook/payment handling.
 * Used when stripe is dynamically imported (optional dependency).
 */
export interface StripeWebhookEvent {
  id: string;
  type: string;
  data?: { object?: unknown };
  [key: string]: unknown;
}

export interface StripeInstance {
  webhooks: {
    constructEvent(rawBody: Buffer | string, signature: string, secret: string): StripeWebhookEvent;
  };
  [key: string]: unknown;
}

export interface StripePaymentIntent {
  id: string;
  metadata?: { transactionId?: string; personalAccountTransactionId?: string };
  [key: string]: unknown;
}

export interface StripeCharge {
  payment_intent?: string;
  refunds?: { data?: Array<{ id: string; amount: number; currency: string }> };
  [key: string]: unknown;
}

export interface StripeSession {
  id: string;
  payment_intent?: string;
  amount_total?: number;
  metadata?: { transactionId?: string; personalAccountTransactionId?: string };
  [key: string]: unknown;
}

export interface StripeDispute {
  id: string;
  payment_intent?: string;
  amount: number;
  reason: string;
  status: string;
  [key: string]: unknown;
}
