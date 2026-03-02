/**
 * Abstract payment provider interface.
 * All payment gateways (Kapital Bank, Epoint, AzeriCard, Stripe, mock)
 * must implement this interface. This allows switching gateways without
 * changing business logic.
 */

export enum PaymentOrderStatus {
  CREATED = 'CREATED',
  FULLY_PAID = 'FULLY_PAID',
  APPROVED = 'APPROVED',
  CANCELED = 'CANCELED',
  DECLINED = 'DECLINED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}

export interface CreatePaymentOrderRequest {
  /** Amount in AZN (e.g. 10.50) — provider converts to minor units internally */
  amount: number;
  /** Human-readable description */
  description: string;
  /** URL the user is redirected to after payment */
  redirectUrl: string;
  /** Internal reference ID (transaction ID) */
  referenceId: string;
  /** Language for the payment page */
  language?: 'AZ' | 'EN' | 'RU';
  /** Extra metadata to store with the order */
  metadata?: Record<string, string>;
}

export interface CreatePaymentOrderResponse {
  /** Provider's order ID */
  orderId: string;
  /** Secret/password needed to query order status (provider-specific) */
  orderSecret: string;
  /** Full URL to redirect the user to for payment */
  paymentUrl: string;
  /** Provider name for reference */
  provider: string;
  /** Raw provider response (for debugging) */
  raw?: unknown;
}

export interface PaymentOrderStatusResponse {
  orderId: string;
  status: PaymentOrderStatus;
  amount: number;
  currency: string;
  description: string;
  /** Whether the payment was successful */
  isPaid: boolean;
  /** Whether the payment is still pending */
  isPending: boolean;
  /** Whether the payment failed (declined/canceled/expired) */
  isFailed: boolean;
  raw?: unknown;
}

export interface RefundResponse {
  success: boolean;
  refundId?: string;
  raw?: unknown;
}

export interface PaymentProvider {
  /** Provider identifier */
  readonly name: string;

  /** Create a payment order and return the redirect URL */
  createOrder(request: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse>;

  /** Check the status of an existing order */
  getOrderStatus(orderId: string, orderSecret: string): Promise<PaymentOrderStatusResponse>;

  /** Refund a completed order (full or partial) */
  refund(orderId: string, amount: number): Promise<RefundResponse>;

  /** Reverse/void a pending or authorized order */
  reverse(orderId: string): Promise<RefundResponse>;
}

/** DI token for the payment provider */
export const PAYMENT_PROVIDER = 'PAYMENT_PROVIDER';
