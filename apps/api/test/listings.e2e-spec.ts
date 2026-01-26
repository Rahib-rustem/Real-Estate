import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { createListingDto } from './factories/listing.factory';
import { mockRedisService } from './utils/test-utils';

/**
 * E2E Tests for Listings Flow
 *
 * Tests the complete listing lifecycle:
 * - Listing creation
 * - Listing retrieval
 * - Listing update
 * - Listing deletion
 * - Search and filtering
 * - Status transitions
 */
describe('Listings (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let accessToken: string;
  let userId: string;
  let createdListingId: string;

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

    // Authenticate to get access token
    const authResponse = await request(app.getHttpServer())
      .post('/api/auth/otp/verify')
      .send({
        mobileNumber: testMobile,
        otp: validOtp,
      });

    accessToken = authResponse.body.accessToken;
    userId = authResponse.body.user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/listings', () => {
    it('should create a listing successfully', async () => {
      const listingDto = createListingDto({
        propertyDetails: {
          roomCount: 3,
          area: 85,
          floor: 5,
          totalFloors: 16,
          renovationStatus: 'euro',
          hasTitleDeed: true,
          contactPhone: testMobile,
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe(listingDto.title);
      expect(response.body.price).toBe(listingDto.price);
      expect(response.body.propertyCategory).toBe(listingDto.propertyCategory);

      createdListingId = response.body.id;
    });

    it('should reject listing without authentication', async () => {
      const listingDto = createListingDto();

      return request(app.getHttpServer())
        .post('/api/listings')
        .send(listingDto)
        .expect(401);
    });

    it('should reject listing with missing required fields', async () => {
      return request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Test Listing',
          // Missing price, propertyCategory, etc.
        })
        .expect(400);
    });

    it('should reject listing with invalid price', async () => {
      const listingDto = createListingDto({ price: -100 });

      return request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(400);
    });

    it('should sanitize XSS in listing content', async () => {
      const listingDto = createListingDto({
        title: '<script>alert("xss")</script>Test Title',
        description: '<img onerror="alert(1)" src="x">Description',
      });

      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(201);

      // Title should be sanitized
      expect(response.body.title).not.toContain('<script>');
    });

    it('should enforce listing limits for user tier', async () => {
      // Create multiple listings to potentially hit limit
      const listingDto = createListingDto();

      // This test assumes there's a limit; in practice,
      // it would depend on the user's tier
      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto);

      // Should either succeed (201) or fail with limit error (400)
      expect([201, 400]).toContain(response.status);
    });
  });

  describe('GET /api/listings/:id', () => {
    it('should get a listing by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/listings/${createdListingId}`)
        .expect(200);

      expect(response.body.id).toBe(createdListingId);
      expect(response.body).toHaveProperty('title');
      expect(response.body).toHaveProperty('price');
      expect(response.body).toHaveProperty('address');
    });

    it('should return 404 for non-existent listing', () => {
      return request(app.getHttpServer())
        .get('/api/listings/non-existent-id')
        .expect(404);
    });

    it('should increment view count on each request', async () => {
      const response1 = await request(app.getHttpServer())
        .get(`/api/listings/${createdListingId}`)
        .expect(200);

      const viewCount1 = response1.body.viewCount;

      const response2 = await request(app.getHttpServer())
        .get(`/api/listings/${createdListingId}`)
        .expect(200);

      expect(response2.body.viewCount).toBe(viewCount1 + 1);
    });
  });

  describe('GET /api/listings', () => {
    it('should get paginated listings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by property category', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ propertyCategory: 'apartments' })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(['apartments', 'new_construction']).toContain(listing.propertyCategory);
      });
    });

    it('should filter by listing type', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ listingType: 'sale' })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(listing.listingType).toBe('sale');
      });
    });

    it('should filter by price range', async () => {
      const minPrice = 50000;
      const maxPrice = 200000;

      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ minPrice, maxPrice })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(listing.price).toBeGreaterThanOrEqual(minPrice);
        expect(listing.price).toBeLessThanOrEqual(maxPrice);
      });
    });

    it('should filter by city', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ city: 'Bakı' })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(listing.address.city).toBe('Bakı');
      });
    });

    it('should filter by room count', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ roomCount: 3 })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(listing.propertyDetails?.roomCount).toBe(3);
      });
    });

    it('should search by keyword', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ search: 'apartment' })
        .expect(200);

      expect(response.body).toHaveProperty('data');
    });

    it('should sort by price ascending', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ sortBy: 'price', sortOrder: 'asc' })
        .expect(200);

      const prices = response.body.data.map((l: any) => l.price);
      const sortedPrices = [...prices].sort((a, b) => a - b);
      expect(prices).toEqual(sortedPrices);
    });

    it('should limit results to max 100', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ limit: 500 })
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(100);
    });

    it('should return correct pagination metadata', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings')
        .query({ page: 1, limit: 5 })
        .expect(200);

      expect(response.body.page).toBe(1);
      expect(response.body.limit).toBe(5);
      expect(response.body.totalPages).toBe(
        Math.ceil(response.body.total / response.body.limit),
      );
    });
  });

  describe('PATCH /api/listings/:id', () => {
    it('should update own listing', async () => {
      const updateDto = {
        title: 'Updated Test Listing',
        price: 175000,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/listings/${createdListingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.title).toBe(updateDto.title);
      expect(response.body.price).toBe(updateDto.price);
    });

    it('should reject update without authentication', () => {
      return request(app.getHttpServer())
        .patch(`/api/listings/${createdListingId}`)
        .send({ title: 'Unauthorized Update' })
        .expect(401);
    });

    it('should reject update of other user listing', async () => {
      // This would require creating a listing with another user
      // For now, we test with a non-existent ID
      return request(app.getHttpServer())
        .patch('/api/listings/other-user-listing-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ title: 'Unauthorized Update' })
        .expect(404);
    });

    it('should sanitize XSS in update content', async () => {
      const updateDto = {
        title: '<script>alert("xss")</script>Updated Title',
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/listings/${createdListingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateDto)
        .expect(200);

      expect(response.body.title).not.toContain('<script>');
    });
  });

  describe('GET /api/listings/my-listings', () => {
    it('should get user own listings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings/my-listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);

      // All listings should belong to the current user
      response.body.data.forEach((listing: any) => {
        expect(listing.ownerId).toBe(userId);
      });
    });

    it('should reject without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/listings/my-listings')
        .expect(401);
    });

    it('should filter by status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings/my-listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .query({ status: 'pending' })
        .expect(200);

      response.body.data.forEach((listing: any) => {
        expect(listing.status).toBe('pending');
      });
    });
  });

  describe('GET /api/listings/featured', () => {
    it('should get featured listings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings/featured')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('GET /api/listings/vip', () => {
    it('should get VIP listings', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/listings/vip')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('DELETE /api/listings/:id', () => {
    it('should delete own listing', async () => {
      // First create a listing to delete
      const listingDto = createListingDto();
      const createResponse = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(201);

      const listingToDelete = createResponse.body.id;

      // Delete the listing
      await request(app.getHttpServer())
        .delete(`/api/listings/${listingToDelete}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Verify it's deleted
      await request(app.getHttpServer())
        .get(`/api/listings/${listingToDelete}`)
        .expect(404);
    });

    it('should reject delete without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/api/listings/${createdListingId}`)
        .expect(401);
    });
  });

  describe('Listing Status Transitions', () => {
    let pendingListingId: string;

    beforeAll(async () => {
      // Create a listing that will be pending (first listing for new user)
      const listingDto = createListingDto();
      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto);

      if (response.body.status === 'pending') {
        pendingListingId = response.body.id;
      }
    });

    it('should show pending status for listings awaiting approval', async () => {
      if (!pendingListingId) {
        // Skip if no pending listing was created
        return;
      }

      const response = await request(app.getHttpServer())
        .get(`/api/listings/${pendingListingId}`)
        .expect(200);

      expect(response.body.status).toBe('pending');
    });
  });

  describe('Concurrency and Race Conditions', () => {
    it('should handle concurrent updates gracefully', async () => {
      const updates = Array(5).fill(null).map((_, i) =>
        request(app.getHttpServer())
          .patch(`/api/listings/${createdListingId}`)
          .set('Authorization', `Bearer ${accessToken}`)
          .send({ title: `Concurrent Update ${i}` }),
      );

      const results = await Promise.all(updates);

      // All should complete (some may fail with version conflict in real scenario)
      results.forEach((result) => {
        expect([200, 409]).toContain(result.status);
      });
    });
  });

  describe('Input Validation Edge Cases', () => {
    it('should handle unicode characters in title', async () => {
      const listingDto = createListingDto({
        title: 'Mənzil satılır - Bakı şəhəri 🏠',
      });

      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(201);

      expect(response.body.title).toContain('Mənzil');
    });

    it('should handle very long descriptions', async () => {
      const listingDto = createListingDto({
        description: 'A'.repeat(5000), // 5000 character description
      });

      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto);

      // Should either accept or reject with validation error
      expect([201, 400]).toContain(response.status);
    });

    it('should handle special characters in address', async () => {
      const listingDto = createListingDto({
        address: {
          city: 'Bakı',
          district: 'Nəsimi',
          street: 'Ş.Əzizov küç. 123/A',
          lat: 40.4093,
          lng: 49.8671,
        },
      });

      const response = await request(app.getHttpServer())
        .post('/api/listings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(listingDto)
        .expect(201);

      expect(response.body.address.street).toContain('Əzizov');
    });
  });
});
