import { Logger } from '@nestjs/common';
import {
  PaymentProvider,
  CreatePaymentOrderRequest,
  CreatePaymentOrderResponse,
  PaymentOrderStatusResponse,
  PaymentOrderStatus,
  RefundResponse,
} from '../payment-provider.interface';

/**
 * Kapital Bank Payment Gateway - New REST API
 *
 * Uses the REST/JSON API at txpg.kapitalbank.az (production) or txpgtst.kapitalbank.az (test).
 * Authentication: HTTP Basic Auth.
 * Flow: Create order → Redirect to HPP → User pays → Redirect back → Verify status.
 *
 * Docs: https://pg.kapitalbank.az/docs
 */
export class KapitalBankProvider implements PaymentProvider {
  readonly name = 'kapitalbank';
  private readonly logger = new Logger(KapitalBankProvider.name);
  private readonly baseUrl: string;
  private readonly authHeader: string;
  private readonly hppRedirectUrl: string;

  constructor() {
    this.baseUrl = process.env.KAPITALBANK_BASE_URL || 'https://txpgtst.kapitalbank.az/api';
    const username = process.env.KAPITALBANK_USERNAME || '';
    const password = process.env.KAPITALBANK_PASSWORD || '';
    this.authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
    this.hppRedirectUrl = process.env.KAPITALBANK_HPP_REDIRECT_URL || 'http://txpgtst.kapitalbank.az';

    if (!username || !password) {
      this.logger.warn('KAPITALBANK_USERNAME or KAPITALBANK_PASSWORD not configured');
    }
  }

  async createOrder(request: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse> {
    const amountMinorUnits = Math.round(request.amount * 100);

    const body = {
      amount: amountMinorUnits,
      currency: 'AZN',
      description: request.description.substring(0, 200),
      redirectUrl: request.redirectUrl,
      language: request.language || 'AZ',
      type: 'purchase',
    };

    this.logger.log(`Creating order: ${request.amount} AZN for ${request.referenceId}`);

    const response = await fetch(`${this.baseUrl}/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.authHeader,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Kapital Bank create order failed (${response.status}): ${errorText}`);
      throw new Error(`Payment gateway error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Build the redirect URL
    const paymentUrl = data.redirect_url
      || `${data.hppUrl || this.hppRedirectUrl}?id=${data.order_id}&password=${data.password}`;

    return {
      orderId: String(data.order_id),
      orderSecret: data.password || data.secret || '',
      paymentUrl,
      provider: this.name,
      raw: data,
    };
  }

  async getOrderStatus(orderId: string, orderSecret: string): Promise<PaymentOrderStatusResponse> {
    const response = await fetch(
      `${this.baseUrl}/order/${orderId}?password=${encodeURIComponent(orderSecret)}`,
      {
        method: 'GET',
        headers: {
          'Authorization': this.authHeader,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Kapital Bank get order status failed (${response.status}): ${errorText}`);
      throw new Error(`Payment gateway error: ${response.status}`);
    }

    const data = await response.json();
    const status = this.mapStatus(data.status);

    return {
      orderId: String(data.order_id || orderId),
      status,
      amount: (data.amount || 0) / 100,
      currency: data.currency || 'AZN',
      description: data.description || '',
      isPaid: status === PaymentOrderStatus.FULLY_PAID || status === PaymentOrderStatus.APPROVED,
      isPending: status === PaymentOrderStatus.CREATED,
      isFailed: [
        PaymentOrderStatus.CANCELED,
        PaymentOrderStatus.DECLINED,
        PaymentOrderStatus.EXPIRED,
      ].includes(status),
      raw: data,
    };
  }

  async refund(orderId: string, amount: number): Promise<RefundResponse> {
    const amountMinorUnits = Math.round(amount * 100);

    const response = await fetch(`${this.baseUrl}/order/${orderId}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': this.authHeader,
      },
      body: JSON.stringify({ amount: amountMinorUnits }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Kapital Bank refund failed (${response.status}): ${errorText}`);
      return { success: false, raw: errorText };
    }

    const data = await response.json();
    return { success: true, refundId: data.refund_id, raw: data };
  }

  async reverse(orderId: string): Promise<RefundResponse> {
    const response = await fetch(`${this.baseUrl}/order/${orderId}/reverse`, {
      method: 'POST',
      headers: {
        'Authorization': this.authHeader,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Kapital Bank reverse failed (${response.status}): ${errorText}`);
      return { success: false, raw: errorText };
    }

    const data = await response.json();
    return { success: true, raw: data };
  }

  private mapStatus(providerStatus: string): PaymentOrderStatus {
    const map: Record<string, PaymentOrderStatus> = {
      CREATED: PaymentOrderStatus.CREATED,
      FULLY_PAID: PaymentOrderStatus.FULLY_PAID,
      APPROVED: PaymentOrderStatus.APPROVED,
      CANCELED: PaymentOrderStatus.CANCELED,
      DECLINED: PaymentOrderStatus.DECLINED,
      EXPIRED: PaymentOrderStatus.EXPIRED,
      REFUNDED: PaymentOrderStatus.REFUNDED,
      PARTIALLY_REFUNDED: PaymentOrderStatus.PARTIALLY_REFUNDED,
    };
    return map[providerStatus] || PaymentOrderStatus.CREATED;
  }
}
