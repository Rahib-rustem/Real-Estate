import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  PaymentProvider,
  CreatePaymentOrderRequest,
  CreatePaymentOrderResponse,
  PaymentOrderStatusResponse,
  PaymentOrderStatus,
  RefundResponse,
} from '../payment-provider.interface';

/**
 * Mock payment provider for development and testing.
 * Simulates a successful payment flow without any external calls.
 * All orders are auto-marked as FULLY_PAID.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = 'mock';
  private readonly logger = new Logger(MockPaymentProvider.name);
  private readonly orders = new Map<string, { status: PaymentOrderStatus; amount: number; description: string }>();

  async createOrder(request: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse> {
    const orderId = `mock_${randomUUID().replace(/-/g, '').substring(0, 12)}`;
    const orderSecret = `secret_${randomUUID().replace(/-/g, '').substring(0, 8)}`;

    this.orders.set(orderId, {
      status: PaymentOrderStatus.FULLY_PAID,
      amount: request.amount,
      description: request.description,
    });

    this.logger.warn(
      `[MOCK PAYMENT] Order created: ${orderId} for ${request.amount} AZN (auto-approved). ` +
      `In production, set PAYMENT_PROVIDER=kapitalbank`,
    );

    return {
      orderId,
      orderSecret,
      paymentUrl: `${request.redirectUrl}?orderId=${orderId}&status=success&mock=true`,
      provider: this.name,
    };
  }

  async getOrderStatus(orderId: string, _orderSecret: string): Promise<PaymentOrderStatusResponse> {
    const order = this.orders.get(orderId);

    return {
      orderId,
      status: order?.status || PaymentOrderStatus.FULLY_PAID,
      amount: order?.amount || 0,
      currency: 'AZN',
      description: order?.description || '',
      isPaid: true,
      isPending: false,
      isFailed: false,
    };
  }

  async refund(orderId: string, _amount: number): Promise<RefundResponse> {
    const order = this.orders.get(orderId);
    if (order) {
      order.status = PaymentOrderStatus.REFUNDED;
    }
    this.logger.warn(`[MOCK PAYMENT] Refund processed for order: ${orderId}`);
    return { success: true, refundId: `mock_refund_${orderId}` };
  }

  async reverse(orderId: string): Promise<RefundResponse> {
    const order = this.orders.get(orderId);
    if (order) {
      order.status = PaymentOrderStatus.CANCELED;
    }
    this.logger.warn(`[MOCK PAYMENT] Reverse processed for order: ${orderId}`);
    return { success: true };
  }
}
