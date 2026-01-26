import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { createTestApp, mockRedisService, mockConfigService } from './utils/test-utils';

/**
 * E2E Tests for Authentication Flow
 *
 * Tests the complete authentication journey:
 * - OTP request
 * - OTP verification
 * - Token refresh
 * - Protected route access
 */
describe('Authentication (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;

  // Test data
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
          if (key.includes('rate:')) {
            return Promise.resolve('2'); // Under rate limit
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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/otp/request', () => {
    it('should request OTP for valid mobile number', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({ mobileNumber: testMobile })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('message');
          expect(res.body.message).toContain('OTP');
        });
    });

    it('should reject invalid mobile number format', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({ mobileNumber: '12345' })
        .expect(400);
    });

    it('should reject empty mobile number', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({})
        .expect(400);
    });

    it('should handle rate limiting gracefully', async () => {
      // Make multiple requests to trigger rate limiting
      const requests = Array(5).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/api/auth/otp/request')
          .send({ mobileNumber: testMobile }),
      );

      const results = await Promise.all(requests);

      // At least one should succeed, some may be rate limited
      const successCount = results.filter((r) => r.status === 201).length;
      expect(successCount).toBeGreaterThan(0);
    });
  });

  describe('POST /api/auth/otp/verify', () => {
    it('should verify valid OTP and return tokens', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: testMobile,
          otp: validOtp,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('accessToken');
          expect(res.body).toHaveProperty('user');
          expect(res.body.user).toHaveProperty('id');
        });
    });

    it('should reject invalid OTP', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: testMobile,
          otp: '000000',
        })
        .expect(401);
    });

    it('should reject expired OTP', () => {
      // Mock expired OTP scenario
      return request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: '+994509999999', // Different number with no OTP stored
          otp: '123456',
        })
        .expect(401);
    });

    it('should reject malformed OTP', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: testMobile,
          otp: 'abc', // Not 6 digits
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/refresh', () => {
    let accessToken: string;
    let refreshToken: string;

    beforeAll(async () => {
      // Get tokens first
      const response = await request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: testMobile,
          otp: validOtp,
        });

      accessToken = response.body.accessToken;
      refreshToken = response.body.refreshToken;
    });

    it('should refresh access token with valid refresh token', () => {
      return request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('accessToken');
          expect(res.body.accessToken).not.toBe(accessToken);
        });
    });

    it('should reject invalid refresh token', () => {
      return request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should reject request without token', () => {
      return request(app.getHttpServer())
        .post('/api/auth/refresh')
        .expect(401);
    });
  });

  describe('Protected Routes', () => {
    let accessToken: string;

    beforeAll(async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/otp/verify')
        .send({
          mobileNumber: testMobile,
          otp: validOtp,
        });

      accessToken = response.body.accessToken;
    });

    it('should access protected route with valid token', () => {
      return request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('mobileNumber');
        });
    });

    it('should reject protected route without token', () => {
      return request(app.getHttpServer())
        .get('/api/auth/profile')
        .expect(401);
    });

    it('should reject protected route with invalid token', () => {
      return request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });

    it('should reject protected route with malformed auth header', () => {
      return request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);
    });
  });

  describe('Security Headers', () => {
    it('should include security headers in response', () => {
      return request(app.getHttpServer())
        .get('/api/auth/otp/request')
        .expect((res) => {
          // Check for common security headers
          expect(res.headers).toHaveProperty('x-content-type-options');
          expect(res.headers['x-content-type-options']).toBe('nosniff');
        });
    });
  });

  describe('Input Validation', () => {
    it('should sanitize XSS in mobile number input', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({ mobileNumber: '<script>alert("xss")</script>+994501234567' })
        .expect(400);
    });

    it('should handle SQL injection attempts', () => {
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({ mobileNumber: "'+994501234567; DROP TABLE users;--" })
        .expect(400);
    });

    it('should handle extremely long input', () => {
      const longInput = '+994' + '5'.repeat(1000);
      return request(app.getHttpServer())
        .post('/api/auth/otp/request')
        .send({ mobileNumber: longInput })
        .expect(400);
    });
  });
});
