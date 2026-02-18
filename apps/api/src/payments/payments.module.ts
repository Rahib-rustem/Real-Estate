import { Module, Global, Logger } from '@nestjs/common';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider.interface';
import { KapitalBankProvider } from './providers/kapitalbank.provider';
import { MockPaymentProvider } from './providers/mock.provider';

const logger = new Logger('PaymentsModule');

/**
 * Payment gateway module with provider abstraction.
 *
 * Supported providers (set PAYMENT_PROVIDER env var):
 *   - 'kapitalbank' — Kapital Bank REST API (production)
 *   - 'mock'        — Auto-approves all payments (development only)
 *
 * To add a new provider (e.g. Epoint, AzeriCard):
 *   1. Create providers/epoint.provider.ts implementing PaymentProvider
 *   2. Add a case to the factory below
 *   3. Set PAYMENT_PROVIDER=epoint
 */
@Global()
@Module({
  providers: [
    {
      provide: PAYMENT_PROVIDER,
      useFactory: (): PaymentProvider => {
        const provider = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();

        switch (provider) {
          case 'kapitalbank':
            logger.log('Payment provider: Kapital Bank');
            return new KapitalBankProvider();

          case 'mock':
          default:
            logger.warn('Payment provider: MOCK (payments will be auto-approved)');
            return new MockPaymentProvider();
        }
      },
    },
  ],
  exports: [PAYMENT_PROVIDER],
})
export class PaymentsModule {}
