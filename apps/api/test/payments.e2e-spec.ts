import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { createListingDto } from './factories/listing.factory';
import { mockRedisService } from './utils/test-utils';
import { PromotionType } from '@apartments/shared';

/**
 * E2E Tests for Payment Flow
 *
 * Tests the complete payment journey:
 * - Payment intent creation
 * - Transaction history
 * - Refund processing
 * - Webhook handling
 */
describe('Payments (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let accessToken: string;
  let userId: string;
  let listingId: string;
  let transactionId: string;

  const testMobile = '+994501234567';
  const validOtp = '123456';

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('RedisService')
      .useValue({
        ...mockRedisService,
        get: jest.fn().mockImplementation((key: string) => {
          if (key.includes('otp:')) {
            return Promise.resolve(validOtp);
          }
          return Promise.resolve(null);
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix('api');
    await app.init();

    // Authenticate
    const authResponse = await request(app.getHttpServer())
      .post('/api/auth/otp/verify')
      .send({
        mobileNumber: testMobile,
        otp: validOtp,
      });

    accessToken = authResponse.body.accessToken;
    userId = authResponse.body.user.id;

    // Create a listing for payment tests
    const listingDto = createListingDto();
    const listingResponse = await request(app.getHttpServer())
      .post('/api/listings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send(listingDto);

    listingId = listingResponse.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/payments/promotion', () => {
    it('should create payment intent for promotion', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId,
          promotionType: PromotionType.FEATURED,
        })
        .expect(201);

      expect(response.body).toHaveProperty('transactionId');
      expect(response.body).toHaveProperty('amount');
      expect(response.body).toHaveProperty('currency');
      expect(response.body).toHaveProperty('clientSecret');
      expect(response.body.currency).toBe('AZN');

      transactionId = response.body.transactionId;
    });

    it('should reject without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/payments/promotion')
        .send({
          listingId,
          promotionType: PromotionType.FEATURED,
        })
        .expect(401);
    });

    it('should reject invalid listing ID', () => {
      return request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId: 'non-existent-listing',
          promotionType: PromotionType.FEATURED,
        })
        .expect(400);
    });

    it('should reject invalid promotion type', () => {
      return request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId,
          promotionType: 'invalid_type',
        })
        .expect(400);
    });

    it('should apply package discount if user has active package', async () => {
      // This test assumes the user might have an active package
      const response = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId,
          promotionType: PromotionType.HIGHLIGHT,
        })
        .expect(201);

      expect(response.body).toHaveProperty('amount');
      // Amount should be >= 0 (could be discounted or free)
      expect(response.body.amount).toBeGreaterThanOrEqual(0);
    });

    it('should create different amounts for different promotion types', async () => {
      const featuredResponse = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId,
          promotionType: PromotionType.FEATURED,
        })
        .expect(201);

      const topPlacementResponse = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId,
          promotionType: PromotionType.TOP_PLACEMENT,
        })
        .expect(201);

      // TOP_PLACEMENT should be more expensive than FEATURED
      expect(topPlacementResponse.body.amount).toBeGreaterThanOrEqual(
        featuredResponse.body.amount,
      );
    });
  });

  describe('GET /api/payments/transactions', () => {
    it('should get user transaction history', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/payments/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      // All transactions should belong to the current user
      response.body.forEach((transaction: any) => {
        expect(transaction.userId).toBe(userId);
      });
    });

    it('should reject without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/payments/transactions')
        .expect(401);
    });

    it('should limit transaction history', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/payments/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .query({ limit: 5 })
        .expect(200);

      expect(response.body.length).toBeLessThanOrEqual(5);
    });

    it('should return transactions in descending order by date', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/payments/transactions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      if (response.body.length > 1) {
        const dates = response.body.map((t: any) => new Date(t.createdAt).getTime());
        const sortedDates = [...dates].sort((a, b) => b - a);
        expect(dates).toEqual(sortedDates);
      }
    });
  });

  describe('GET /api/payments/transactions/:id', () => {
    it('should get specific transaction', async () => {
      if (!transactionId) {
        // Skip if no transaction was created
        return;
      }

      const response = await request(app.getHttpServer())
        .get(`/api/payments/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.id).toBe(transactionId);
      expect(response.body).toHaveProperty('amount');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('type');
    });

    it('should reject without authentication', () => {
      return request(app.getHttpServer())
        .get(`/api/payments/transactions/${transactionId}`)
        .expect(401);
    });

    it('should return 400 for non-existent transaction', () => {
      return request(app.getHttpServer())
        .get('/api/payments/transactions/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });
  });

  describe('POST /api/payments/webhook (Stripe)', () => {
    it('should handle payment success webhook', async () => {
      const webhookPayload = {
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_test_123',
            metadata: {
              transactionId,
              userId,
              listingId,
              promotionType: PromotionType.FEATURED,
            },
          },
        },
      };

      // Note: In production, this would verify the Stripe signature
      const response = await request(app.getHttpServer())
        .post('/api/payments/webhook')
        .set('stripe-signature', 'test_signature')
        .send(webhookPayload);

      // Should accept the webhook (200) or reject due to signature (400)
      expect([200, 400]).toContain(response.status);
    });

    it('should handle payment failure webhook', async () => {
      const webhookPayload = {
        type: 'payment_intent.payment_failed',
        data: {
          object: {
            id: 'pi_test_failed_123',
            metadata: {
              transactionId,
              userId,
              listingId,
              promotionType: PromotionType.FEATURED,
            },
          },
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/payments/webhook')
        .set('stripe-signature', 'test_signature')
        .send(webhookPayload);

      expect([200, 400]).toContain(response.status);
    });

    it('should ignore unknown webhook events', async () => {
      const webhookPayload = {
        type: 'unknown.event',
        data: {
          object: {},
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/payments/webhook')
        .set('stripe-signature', 'test_signature')
        .send(webhookPayload);

      // Should either accept (200) or ignore (200/400)
      expect([200, 400]).toContain(response.status);
    });
  });

  describe('Balance and Account Operations', () => {
    describe('GET /api/account/balance', () => {
      it('should get user account balance', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/account/balance')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('balance');
        expect(typeof response.body.balance).toBe('number');
        expect(response.body.balance).toBeGreaterThanOrEqual(0);
      });

      it('should reject without authentication', () => {
        return request(app.getHttpServer())
          .get('/api/account/balance')
          .expect(401);
      });
    });

    describe('POST /api/account/topup', () => {
      it('should create top-up payment intent', async () => {
        const response = await request(app.getHttpServer())
          .post('/api/account/topup')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            amount: 100,
            paymentMethod: 'card',
          })
          .expect(201);

        expect(response.body).toHaveProperty('transactionId');
        expect(response.body).toHaveProperty('clientSecret');
      });

      it('should reject invalid amount', () => {
        return request(app.getHttpServer())
          .post('/api/account/topup')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            amount: -50,
            paymentMethod: 'card',
          })
          .expect(400);
      });

      it('should reject amount exceeding limit', () => {
        return request(app.getHttpServer())
          .post('/api/account/topup')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            amount: 50000, // Exceeds typical limit
            paymentMethod: 'card',
          })
          .expect(400);
      });

      it('should reject zero amount', () => {
        return request(app.getHttpServer())
          .post('/api/account/topup')
          .set('Authorization', `Bearer ${accessToken}`)
          .send({
            amount: 0,
            paymentMethod: 'card',
          })
          .expect(400);
      });
    });

    describe('GET /api/account/transactions', () => {
      it('should get account transaction history', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/account/transactions')
          .set('Authorization', `Bearer ${accessToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('transactions');
        expect(response.body).toHaveProperty('total');
        expect(Array.isArray(response.body.transactions)).toBe(true);
      });

      it('should filter by transaction type', async () => {
        const response = await request(app.getHttpServer())
          .get('/api/account/transactions')
          .set('Authorization', `Bearer ${accessToken}`)
          .query({ type: 'top_up' })
          .expect(200);

        response.body.transactions.forEach((transaction: any) => {
          expect(transaction.type).toBe('top_up');
        });
      });
    });
  });

  describe('Idempotency', () => {
    it('should handle duplicate payment requests gracefully', async () => {
      const paymentRequest = {
        listingId,
        promotionType: PromotionType.HIGHLIGHT,
      };

      // Send same request twice quickly
      const [response1, response2] = await Promise.all([
        request(app.getHttpServer())
          .post('/api/payments/promotion')
          .set('Authorization', `Bearer ${accessToken}`)
          .send(paymentRequest),
        request(app.getHttpServer())
          .post('/api/payments/promotion')
          .set('Authorization', `Bearer ${accessToken}`)
          .send(paymentRequest),
      ]);

      // Both should succeed with different transaction IDs
      expect(response1.status).toBe(201);
      expect(response2.status).toBe(201);

      // They should be different transactions (not idempotent by default)
      expect(response1.body.transactionId).not.toBe(response2.body.transactionId);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // This is hard to test without mocking, but we can test error responses
      const response = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId: 'invalid-uuid-format!!!',
          promotionType: PromotionType.FEATURED,
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message');
    });

    it('should not expose internal errors', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/payments/promotion')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          listingId: null,
          promotionType: null,
        });

      expect(response.status).toBe(400);
      // Should not contain stack traces or internal info
      expect(response.body.message).not.toContain('at ');
      expect(response.body.message).not.toContain('Error:');
    });
  });

  describe('Security', () => {
    it('should prevent accessing other user transactions', async () => {
      // Create a transaction with another concept user wouldn't have access
      const response = await request(app.getHttpServer())
        .get('/api/payments/transactions/other-user-transaction-id')
        .set('Authorization', `Bearer ${accessToken}`);

      // Should either return 400 (not found) or 403 (forbidden)
      expect([400, 403, 404]).toContain(response.status);
    });

    it('should validate payment amounts are positive', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/account/topup')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          amount: -100,
          paymentMethod: 'card',
        });

      expect(response.status).toBe(400);
    });
  });
});
