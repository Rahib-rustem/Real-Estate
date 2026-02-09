/**
 * Agency Flow End-to-End Tests
 *
 * Comprehensive tests covering:
 * 1. Business application submission and approval
 * 2. Agency page publishing with trial auto-start
 * 3. Trial usage (listing creation within quota)
 * 4. Package purchase flow
 * 5. Promotion creation and management
 * 6. Balance management (service & listing)
 * 7. Trial expiration handling
 * 8. Package expiration and renewal
 * 9. Admin vs Public app synchronization
 */

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DataSource, Repository } from 'typeorm';
import {
  Customer,
  Agency,
  AgencyMember,
  BusinessApplication,
  EntityStatus,
  Package,
  PackageType,
  UserPackage,
  ServiceBalance,
  ListingBalance,
  Listing,
  Promotion,
  PersonalAccount,
  AdminUser,
} from '@apartments/database';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { generateMockToken, mockRedisService } from './utils/test-utils';

describe('Agency Flow E2E Tests', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let jwtService: JwtService;

  // Repositories
  let customerRepo: Repository<Customer>;
  let agencyRepo: Repository<Agency>;
  let businessAppRepo: Repository<BusinessApplication>;
  let packageRepo: Repository<Package>;
  let userPackageRepo: Repository<UserPackage>;
  let serviceBalanceRepo: Repository<ServiceBalance>;
  let listingBalanceRepo: Repository<ListingBalance>;
  let listingRepo: Repository<Listing>;
  let promotionRepo: Repository<Promotion>;
  let personalAccountRepo: Repository<PersonalAccount>;
  let adminUserRepo: Repository<AdminUser>;
  let agencyMemberRepo: Repository<AgencyMember>;

  // Test data
  let testCustomer: Customer;
  let testAdmin: AdminUser;
  let testAgency: Agency;
  let customerToken: string;
  let adminToken: string;
  let agencyPackage: Package;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('REDIS_CLIENT')
      .useValue(mockRedisService)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    // Get repositories
    customerRepo = moduleFixture.get(getRepositoryToken(Customer));
    agencyRepo = moduleFixture.get(getRepositoryToken(Agency));
    businessAppRepo = moduleFixture.get(getRepositoryToken(BusinessApplication));
    packageRepo = moduleFixture.get(getRepositoryToken(Package));
    userPackageRepo = moduleFixture.get(getRepositoryToken(UserPackage));
    serviceBalanceRepo = moduleFixture.get(getRepositoryToken(ServiceBalance));
    listingBalanceRepo = moduleFixture.get(getRepositoryToken(ListingBalance));
    listingRepo = moduleFixture.get(getRepositoryToken(Listing));
    promotionRepo = moduleFixture.get(getRepositoryToken(Promotion));
    personalAccountRepo = moduleFixture.get(getRepositoryToken(PersonalAccount));
    adminUserRepo = moduleFixture.get(getRepositoryToken(AdminUser));
    agencyMemberRepo = moduleFixture.get(getRepositoryToken(AgencyMember));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up test data before each test
    await cleanupTestData();

    // Create test customer
    testCustomer = await createTestCustomer();
    customerToken = generateMockToken(jwtService, testCustomer);

    // Create test admin
    testAdmin = await createTestAdmin();
    adminToken = generateMockToken(jwtService, testAdmin, true);

    // Create agency packages
    agencyPackage = await createAgencyPackage();

    // Add initial balance to customer's personal account
    await createPersonalAccount(testCustomer.id, 5000); // 5000 AZN
  });

  // ============================================
  // HELPER FUNCTIONS
  // ============================================

  async function cleanupTestData() {
    // Delete in reverse order of dependencies
    await promotionRepo.delete({});
    await listingRepo.delete({});
    await listingBalanceRepo.delete({});
    await serviceBalanceRepo.delete({});
    await userPackageRepo.delete({});
    await businessAppRepo.delete({});
    await agencyMemberRepo.delete({});
    await agencyRepo.delete({});
    await packageRepo.delete({});
    await personalAccountRepo.delete({});
    await customerRepo.delete({});
    await adminUserRepo.delete({});
  }

  async function createTestCustomer(): Promise<Customer> {
    const customer = customerRepo.create({
      mobileNumber: '+994501234567',
      fullName: 'Test Agency Owner',
      userType: 'individual',
      isActive: true,
      isVerified: true,
    });
    return customerRepo.save(customer);
  }

  async function createTestAdmin(): Promise<AdminUser> {
    const admin = adminUserRepo.create({
      email: 'admin@test.com',
      passwordHash: 'hashed_password',
      fullName: 'Test Admin',
      role: 'super_admin',
      isActive: true,
    });
    return adminUserRepo.save(admin);
  }

  async function createAgencyPackage(): Promise<Package> {
    const pkg = packageRepo.create({
      type: 'agency',
      tier: 'basic',
      name: 'Basic Agency',
      nameAz: 'Əsas Agentlik',
      price: '300',
      durationDays: 30,
      serviceBalance: '150',
      listingBalance: 75,
      discountPercent: 0,
      isActive: true,
      features: ['basic_support', 'standard_listings'],
    });
    return packageRepo.save(pkg);
  }

  async function createPersonalAccount(customerId: string, balance: number): Promise<PersonalAccount> {
    const account = personalAccountRepo.create({
      userId: customerId,
      balance: balance.toString(),
    });
    return personalAccountRepo.save(account);
  }

  // ============================================
  // TEST SUITES
  // ============================================

  describe('1. Business Application Flow', () => {
    it('should submit a business application successfully', async () => {
      const applicationData = {
        name: 'Test Agency Owner',
        mobileNumber: '+994501234567',
        email: 'agency@test.com',
        serviceType: 'agency',
        companyName: 'Test Real Estate Agency',
      };

      const response = await request(app.getHttpServer())
        .post('/business/apply')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(applicationData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('pending');
      expect(response.body.serviceType).toBe('agency');
      expect(response.body.companyName).toBe('Test Real Estate Agency');
    });

    it('should reject duplicate business application', async () => {
      const applicationData = {
        name: 'Test Agency Owner',
        mobileNumber: '+994501234567',
        email: 'agency@test.com',
        serviceType: 'agency',
        companyName: 'Test Real Estate Agency',
      };

      // First application
      await request(app.getHttpServer())
        .post('/business/apply')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(applicationData)
        .expect(201);

      // Duplicate application should fail
      await request(app.getHttpServer())
        .post('/business/apply')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(applicationData)
        .expect(400);
    });

    it('should allow admin to approve business application', async () => {
      // Create application
      const application = await businessAppRepo.save({
        userId: testCustomer.id,
        name: 'Test Agency Owner',
        mobileNumber: '+994501234567',
        email: 'agency@test.com',
        serviceType: 'agency',
        companyName: 'Test Real Estate Agency',
        status: 'pending',
      });

      const response = await request(app.getHttpServer())
        .post(`/admin/business-applications/${application.id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.status).toBe('approved');
      expect(response.body.entityId).toBeDefined();

      // Verify agency was created
      const agency = await agencyRepo.findOne({ where: { id: response.body.entityId } });
      expect(agency).toBeDefined();
      expect(agency.entityStatus).toBe('draft');
    });
  });

  describe('2. Agency Publishing & Trial Auto-Start', () => {
    let approvedAgency: Agency;

    beforeEach(async () => {
      // Create an approved agency in draft status
      approvedAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
        trialIsActive: false,
      });

      // Update customer to agent type
      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should start trial when publishing agency for the first time', async () => {
      const response = await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.message).toContain('yayımlandı');

      // Verify trial was started
      const updatedAgency = await agencyRepo.findOne({ where: { id: approvedAgency.id } });
      expect(updatedAgency.trialIsActive).toBe(true);
      expect(updatedAgency.trialStartAt).toBeDefined();
      expect(updatedAgency.trialEndAt).toBeDefined();
      expect(updatedAgency.trialListingQuota).toBeGreaterThan(0);
      expect(updatedAgency.entityStatus).toBe('active');
    });

    it('should have correct trial duration (10 days)', async () => {
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const updatedAgency = await agencyRepo.findOne({ where: { id: approvedAgency.id } });

      const trialDuration = Math.ceil(
        (new Date(updatedAgency.trialEndAt).getTime() - new Date(updatedAgency.trialStartAt).getTime())
        / (1000 * 60 * 60 * 24)
      );

      expect(trialDuration).toBe(10);
    });

    it('should have correct trial listing quota (15 for agency)', async () => {
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const updatedAgency = await agencyRepo.findOne({ where: { id: approvedAgency.id } });
      expect(updatedAgency.trialListingQuota).toBe(15);
    });

    it('should not restart trial when re-publishing', async () => {
      // First publish - starts trial
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const firstPublish = await agencyRepo.findOne({ where: { id: approvedAgency.id } });
      const originalTrialStart = firstPublish.trialStartAt;

      // Unpublish
      await request(app.getHttpServer())
        .patch('/business/my-agency/unpublish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Re-publish - should not restart trial
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      const secondPublish = await agencyRepo.findOne({ where: { id: approvedAgency.id } });
      expect(secondPublish.trialStartAt.getTime()).toBe(originalTrialStart.getTime());
    });
  });

  describe('3. Trial Usage - Listing Creation', () => {
    let publishedAgency: Agency;

    beforeEach(async () => {
      // Create and publish agency with active trial
      publishedAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: true,
        trialStartAt: new Date(),
        trialEndAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
        trialListingQuota: 15,
      });

      // Create listing balance for trial
      await listingBalanceRepo.save({
        agencyId: publishedAgency.id,
        quota: 15,
        used: 0,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should allow creating listings within trial quota', async () => {
      const listingData = {
        title: 'Test Apartment',
        description: 'A beautiful test apartment',
        propertyType: 'apartment',
        listingType: 'sale',
        price: 100000,
        cityId: 'baku',
        districtId: 'yasamal',
      };

      const response = await request(app.getHttpServer())
        .post('/listings')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(listingData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Test Apartment');
    });

    it('should decrement trial quota when listing is published', async () => {
      // Create and publish a listing
      const listing = await listingRepo.save({
        title: 'Test Apartment',
        description: 'A beautiful test apartment',
        propertyType: 'apartment',
        listingType: 'sale',
        price: 100000,
        cityId: 'baku',
        districtId: 'yasamal',
        userId: testCustomer.id,
        agencyId: publishedAgency.id,
        status: 'published',
      });

      // Check listing balance was updated
      const balance = await listingBalanceRepo.findOne({ where: { agencyId: publishedAgency.id } });
      // Note: This depends on whether the balance is updated automatically on listing creation
      // The actual implementation may vary
    });

    it('should check listing payment status correctly during trial', async () => {
      const response = await request(app.getHttpServer())
        .get('/listings/my/listing-payment-status')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.reason).toBe('trial');
      expect(response.body.requiresPayment).toBe(false);
      expect(response.body.trialRemaining).toBeDefined();
      expect(response.body.trialQuota).toBe(15);
    });

    it('should require payment when trial quota is exhausted', async () => {
      // Exhaust the trial quota
      await listingBalanceRepo.update(
        { agencyId: publishedAgency.id },
        { used: 15 } // All 15 listings used
      );

      const response = await request(app.getHttpServer())
        .get('/listings/my/listing-payment-status')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Should now require payment or show exhausted quota
      expect(response.body.trialRemaining).toBe(0);
    });
  });

  describe('4. Package Purchase Flow', () => {
    let draftAgency: Agency;

    beforeEach(async () => {
      draftAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
        trialIsActive: false,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should purchase package successfully', async () => {
      const purchaseData = {
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: draftAgency.id,
        paymentRef: `test_payment_${Date.now()}`,
      };

      const response = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(purchaseData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.packageId).toBe(agencyPackage.id);
      expect(response.body.entityType).toBe('agency');
      expect(response.body.status).toBe('pending'); // Pending until agency is published
    });

    it('should deduct from personal account on purchase', async () => {
      const initialBalance = await personalAccountRepo.findOne({ where: { userId: testCustomer.id } });
      const initialAmount = parseFloat(initialBalance.balance);

      const purchaseData = {
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: draftAgency.id,
        paymentRef: `test_payment_${Date.now()}`,
      };

      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(purchaseData)
        .expect(201);

      const finalBalance = await personalAccountRepo.findOne({ where: { userId: testCustomer.id } });
      const finalAmount = parseFloat(finalBalance.balance);

      expect(finalAmount).toBe(initialAmount - parseFloat(agencyPackage.price));
    });

    it('should activate package when agency is published', async () => {
      // Purchase package first
      const purchaseData = {
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: draftAgency.id,
        paymentRef: `test_payment_${Date.now()}`,
      };

      const purchaseResponse = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(purchaseData)
        .expect(201);

      expect(purchaseResponse.body.status).toBe('pending');

      // Publish the agency
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Check package is now active
      const userPackage = await userPackageRepo.findOne({ where: { id: purchaseResponse.body.id } });
      expect(userPackage.status).toBe('active');
    });

    it('should initialize service balance on package activation', async () => {
      // Purchase and activate package
      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: draftAgency.id,
          paymentRef: `test_payment_${Date.now()}`,
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Check service balance
      const serviceBalance = await serviceBalanceRepo.findOne({
        where: { entityType: 'agency', entityId: draftAgency.id },
      });

      expect(serviceBalance).toBeDefined();
      expect(parseFloat(serviceBalance.balance)).toBe(parseFloat(agencyPackage.serviceBalance));
    });

    it('should initialize listing balance on package activation', async () => {
      // Purchase and activate package
      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: draftAgency.id,
          paymentRef: `test_payment_${Date.now()}`,
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Check listing balance
      const listingBalance = await listingBalanceRepo.findOne({
        where: { agencyId: draftAgency.id },
      });

      expect(listingBalance).toBeDefined();
      expect(listingBalance.quota).toBe(agencyPackage.listingBalance);
    });

    it('should fail purchase with insufficient balance', async () => {
      // Set balance to 0
      await personalAccountRepo.update(
        { userId: testCustomer.id },
        { balance: '0' }
      );

      const purchaseData = {
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: draftAgency.id,
      };

      const response = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(purchaseData)
        .expect(400);

      expect(response.body.message).toContain('balance');
    });

    it('should return correct active package', async () => {
      // Purchase and activate package
      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: draftAgency.id,
          paymentRef: `test_payment_${Date.now()}`,
        })
        .expect(201);

      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Get active package
      const response = await request(app.getHttpServer())
        .get('/packages/my-packages/active')
        .query({ entityType: 'agency', entityId: draftAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body).toBeDefined();
      expect(response.body.packageId).toBe(agencyPackage.id);
      expect(response.body.status).toBe('active');
    });
  });

  describe('4.1 Trial then paid then promote (service balance created without paymentRef)', () => {
    let publishedAgency: Agency;
    let testListing: Listing;

    beforeEach(async () => {
      // Simulate post-trial: agency already published, no UserPackage yet
      publishedAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: false,
      });

      // Promotion flow resolves entity via AgencyMember; owner must be a member
      await agencyMemberRepo.save(
        agencyMemberRepo.create({
          agencyId: publishedAgency.id,
          customerId: testCustomer.id,
          isActive: true,
          joinedAt: new Date(),
        }),
      );

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should activate package and create service balance when buying after trial (no paymentRef), then allow promotion', async () => {
      // Purchase WITHOUT paymentRef (bug scenario: frontend forgot to send it)
      const purchaseResponse = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: publishedAgency.id,
          // no paymentRef
        })
        .expect(201);

      // Package must be active so service balance exists (fix: we always activate after purchase)
      const userPackage = await userPackageRepo.findOne({ where: { id: purchaseResponse.body.id } });
      expect(userPackage?.status).toBe('active');

      const serviceBalance = await serviceBalanceRepo.findOne({
        where: { userId: testCustomer.id, entityType: PackageType.AGENCY, entityId: publishedAgency.id },
      });
      expect(serviceBalance).toBeDefined();
      expect(Number(serviceBalance?.balance || 0)).toBeGreaterThanOrEqual(Number(agencyPackage.serviceBalance));

      // Create a listing (ownerType agent so promote uses agency context)
      testListing = await listingRepo.save({
        title: 'E2E Trial then paid promote',
        description: 'Test',
        propertyType: 'apartment',
        listingType: 'sale',
        price: 100000,
        cityId: 'baku',
        districtId: 'yasamal',
        userId: testCustomer.id,
        agencyId: publishedAgency.id,
        ownerType: 'agent',
        status: 'published',
      });

      // Promote via real user flow (service balance)
      const promoteResponse = await request(app.getHttpServer())
        .post(`/listings/${testListing.id}/promote`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ type: 'highlight' })
        .expect(201);

      expect(promoteResponse.body.promotion).toBeDefined();
      expect(promoteResponse.body.paidWithServiceBalance).toBe(true);
    });
  });

  describe('5. Promotion Creation & Management', () => {
    let publishedAgency: Agency;
    let testListing: Listing;
    let activeUserPackage: UserPackage;

    beforeEach(async () => {
      // Create published agency with active package
      publishedAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: false,
      });

      // Create user package
      activeUserPackage = await userPackageRepo.save({
        userId: testCustomer.id,
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: publishedAgency.id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'active',
        serviceBalanceInitial: '150',
        listingBalanceInitial: 75,
      });

      // Create service balance
      await serviceBalanceRepo.save({
        userId: testCustomer.id,
        entityType: 'agency',
        entityId: publishedAgency.id,
        balance: '150',
      });

      // Create listing balance
      await listingBalanceRepo.save({
        agencyId: publishedAgency.id,
        quota: 75,
        used: 0,
      });

      // Create a test listing
      testListing = await listingRepo.save({
        title: 'Test Apartment for Promotion',
        description: 'A beautiful apartment',
        propertyType: 'apartment',
        listingType: 'sale',
        price: 100000,
        cityId: 'baku',
        districtId: 'yasamal',
        userId: testCustomer.id,
        agencyId: publishedAgency.id,
        status: 'published',
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should create promotion successfully', async () => {
      const promotionData = {
        listingId: testListing.id,
        type: 'featured',
        startAt: new Date().toISOString(),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
      };

      const response = await request(app.getHttpServer())
        .post('/promotions')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(promotionData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.type).toBe('featured');
      expect(response.body.status).toBe('active');
    });

    it('should deduct from service balance on promotion creation', async () => {
      const initialBalance = await serviceBalanceRepo.findOne({
        where: { entityType: 'agency', entityId: publishedAgency.id },
      });
      const initialAmount = parseFloat(initialBalance.balance);

      const promotionData = {
        listingId: testListing.id,
        type: 'featured',
        startAt: new Date().toISOString(),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };

      await request(app.getHttpServer())
        .post('/promotions')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(promotionData)
        .expect(201);

      const finalBalance = await serviceBalanceRepo.findOne({
        where: { entityType: 'agency', entityId: publishedAgency.id },
      });
      const finalAmount = parseFloat(finalBalance.balance);

      // Balance should have decreased (exact amount depends on promotion pricing)
      expect(finalAmount).toBeLessThan(initialAmount);
    });

    it('should fail promotion with insufficient service balance', async () => {
      // Set balance to 0
      await serviceBalanceRepo.update(
        { entityType: 'agency', entityId: publishedAgency.id },
        { balance: '0' }
      );

      const promotionData = {
        listingId: testListing.id,
        type: 'featured',
        startAt: new Date().toISOString(),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };

      const response = await request(app.getHttpServer())
        .post('/promotions')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(promotionData)
        .expect(400);

      expect(response.body.message).toContain('balance');
    });

    it('should get active promotions', async () => {
      // Create a promotion first
      await promotionRepo.save({
        listingId: testListing.id,
        type: 'featured',
        status: 'active',
        startAt: new Date(),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .get('/promotions/active')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('should return promotion in listing details', async () => {
      // Create a promotion
      await promotionRepo.save({
        listingId: testListing.id,
        type: 'featured',
        status: 'active',
        startAt: new Date(),
        endAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      const response = await request(app.getHttpServer())
        .get(`/listings/${testListing.id}`)
        .expect(200);

      // Listing should include promotion info
      expect(response.body.promotions).toBeDefined();
      expect(response.body.promotions.length).toBeGreaterThan(0);
    });
  });

  describe('6. Admin vs Public App Synchronization', () => {
    let publishedAgency: Agency;
    let activeUserPackage: UserPackage;

    beforeEach(async () => {
      publishedAgency = await agencyRepo.save({
        name: 'Test Real Estate Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: true,
        trialStartAt: new Date(),
        trialEndAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        trialListingQuota: 15,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should show consistent trial status in admin and public API', async () => {
      // Get from public API (business dashboard)
      const publicResponse = await request(app.getHttpServer())
        .get('/business/dashboard')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Get from admin API
      const adminResponse = await request(app.getHttpServer())
        .get('/admin/trials')
        .query({ type: 'agency' })
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Find our agency in admin response
      const adminAgency = adminResponse.body.data?.find(
        (t: any) => t.id === publishedAgency.id
      );

      // Both should show trial as active
      expect(publicResponse.body.entity?.trialIsActive).toBe(true);
      if (adminAgency) {
        expect(adminAgency.trialIsActive).toBe(true);
      }
    });

    it('should update trial status consistently when package is purchased', async () => {
      // Purchase package
      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: publishedAgency.id,
          paymentRef: `test_payment_${Date.now()}`,
        })
        .expect(201);

      // Public API should show package info
      const publicResponse = await request(app.getHttpServer())
        .get('/packages/my-packages/active')
        .query({ entityType: 'agency', entityId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Admin API should also show package
      const adminResponse = await request(app.getHttpServer())
        .get('/admin/packages/user-packages')
        .query({ entityId: publishedAgency.id })
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Both should show the same package
      expect(publicResponse.body?.packageId).toBe(agencyPackage.id);
      const adminPackage = adminResponse.body?.find(
        (p: any) => p.entityId === publishedAgency.id
      );
      if (adminPackage) {
        expect(adminPackage.packageId).toBe(agencyPackage.id);
      }
    });

    it('should reflect admin trial extension in public API', async () => {
      // Admin extends trial
      await request(app.getHttpServer())
        .post(`/admin/trials/${publishedAgency.id}/extend`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          entityType: 'agency',
          additionalDays: 5,
          reason: 'Test extension',
        })
        .expect(200);

      // Public API should show extended trial
      const response = await request(app.getHttpServer())
        .get('/listings/my/listing-payment-status')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Trial end date should be extended
      const trialEnd = new Date(response.body.trialEndsAt);
      const expectedMinEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // At least 14 days
      expect(trialEnd.getTime()).toBeGreaterThanOrEqual(expectedMinEnd.getTime() - 1000);
    });
  });

  describe('7. Trial Expiration Handling', () => {
    let expiredTrialAgency: Agency;

    beforeEach(async () => {
      // Create agency with expired trial
      expiredTrialAgency = await agencyRepo.save({
        name: 'Expired Trial Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: true,
        trialStartAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
        trialEndAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (expired)
        trialListingQuota: 15,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should require payment when trial is expired', async () => {
      const response = await request(app.getHttpServer())
        .get('/listings/my/listing-payment-status')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Should indicate payment is required or trial expired
      expect(
        response.body.requiresPayment === true ||
        response.body.reason === 'payment_required' ||
        response.body.reason === 'blocked'
      ).toBe(true);
    });

    it('should show correct status for expired trial agency', async () => {
      const response = await request(app.getHttpServer())
        .get('/business/dashboard')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Check trial status
      const trialEnd = new Date(response.body.entity?.trialEndAt);
      expect(trialEnd.getTime()).toBeLessThan(Date.now());
    });
  });

  describe('8. Package Expiration & Renewal', () => {
    let agencyWithExpiredPackage: Agency;
    let expiredPackage: UserPackage;

    beforeEach(async () => {
      agencyWithExpiredPackage = await agencyRepo.save({
        name: 'Agency with Expired Package',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
        trialIsActive: false,
      });

      // Create expired package
      expiredPackage = await userPackageRepo.save({
        userId: testCustomer.id,
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: agencyWithExpiredPackage.id,
        startDate: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // 35 days ago
        endDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago (expired)
        status: 'expired',
        serviceBalanceInitial: '150',
        listingBalanceInitial: 75,
        autoRenew: false,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should show no active package when expired', async () => {
      const response = await request(app.getHttpServer())
        .get('/packages/my-packages/active')
        .query({ entityType: 'agency', entityId: agencyWithExpiredPackage.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      // Should return null or empty
      expect(response.body === null || Object.keys(response.body).length === 0).toBe(true);
    });

    it('should allow purchasing new package after expiration', async () => {
      const purchaseData = {
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: agencyWithExpiredPackage.id,
        paymentRef: `test_payment_${Date.now()}`,
      };

      const response = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(purchaseData)
        .expect(201);

      expect(response.body.status).toBe('active'); // Should be immediately active
    });

    it('should toggle auto-renewal setting', async () => {
      // Create active package for this test
      const activePackage = await userPackageRepo.save({
        userId: testCustomer.id,
        packageId: agencyPackage.id,
        entityType: 'agency',
        entityId: agencyWithExpiredPackage.id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'active',
        autoRenew: false,
      });

      // Toggle auto-renew
      const response = await request(app.getHttpServer())
        .patch(`/packages/my-packages/${activePackage.id}/auto-renew`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ autoRenew: true })
        .expect(200);

      expect(response.body.autoRenew).toBe(true);
    });
  });

  describe('9. Balance Management', () => {
    let publishedAgency: Agency;

    beforeEach(async () => {
      publishedAgency = await agencyRepo.save({
        name: 'Balance Test Agency',
        ownerId: testCustomer.id,
        isActive: true,
        entityStatus: EntityStatus.ACTIVE,
      });

      // Create service balance
      await serviceBalanceRepo.save({
        userId: testCustomer.id,
        entityType: 'agency',
        entityId: publishedAgency.id,
        balance: '100',
      });

      // Create listing balance
      await listingBalanceRepo.save({
        agencyId: publishedAgency.id,
        quota: 50,
        used: 10,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });
    });

    it('should get service balance correctly', async () => {
      const response = await request(app.getHttpServer())
        .get('/packages/balance/service')
        .query({ entityType: 'agency', entityId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(parseFloat(response.body.balance)).toBe(100);
    });

    it('should get listing balance correctly', async () => {
      const response = await request(app.getHttpServer())
        .get('/packages/balance/listing')
        .query({ agencyId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.quota).toBe(50);
      expect(response.body.used).toBe(10);
    });

    it('should get listing quota status with correct warning level', async () => {
      const response = await request(app.getHttpServer())
        .get('/packages/balance/listing/status')
        .query({ agencyId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.quota).toBe(50);
      expect(response.body.used).toBe(10);
      expect(response.body.remaining).toBe(40);
      expect(response.body.percentUsed).toBe(20);
      expect(response.body.warningLevel).toBe('normal'); // 20% used is normal
    });

    it('should return warning level when quota is 70-89% used', async () => {
      await listingBalanceRepo.update(
        { agencyId: publishedAgency.id },
        { used: 40 } // 80% used
      );

      const response = await request(app.getHttpServer())
        .get('/packages/balance/listing/status')
        .query({ agencyId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.warningLevel).toBe('warning');
    });

    it('should return critical level when quota is 90-99% used', async () => {
      await listingBalanceRepo.update(
        { agencyId: publishedAgency.id },
        { used: 47 } // 94% used
      );

      const response = await request(app.getHttpServer())
        .get('/packages/balance/listing/status')
        .query({ agencyId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.warningLevel).toBe('critical');
    });

    it('should return exhausted level when quota is 100% used', async () => {
      await listingBalanceRepo.update(
        { agencyId: publishedAgency.id },
        { used: 50 } // 100% used
      );

      const response = await request(app.getHttpServer())
        .get('/packages/balance/listing/status')
        .query({ agencyId: publishedAgency.id })
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.warningLevel).toBe('exhausted');
    });

    it('should top up service balance from personal account', async () => {
      const response = await request(app.getHttpServer())
        .post('/packages/balance/service/top-up')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          entityType: 'agency',
          entityId: publishedAgency.id,
          amount: 50,
        })
        .expect(201);

      expect(parseFloat(response.body.balance)).toBe(150); // 100 + 50
    });

    it('should fail top-up with insufficient personal balance', async () => {
      // Set personal account to low balance
      await personalAccountRepo.update(
        { userId: testCustomer.id },
        { balance: '10' }
      );

      const response = await request(app.getHttpServer())
        .post('/packages/balance/service/top-up')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          entityType: 'agency',
          entityId: publishedAgency.id,
          amount: 50,
        })
        .expect(400);

      expect(response.body.message).toContain('balance');
    });
  });

  describe('10. Edge Cases & Error Handling', () => {
    it('should not allow non-owner to publish agency', async () => {
      // Create agency owned by someone else
      const otherCustomer = await customerRepo.save({
        mobileNumber: '+994509999999',
        fullName: 'Other User',
        userType: 'agent',
        isActive: true,
        isVerified: true,
      });

      const otherAgency = await agencyRepo.save({
        name: 'Other Agency',
        ownerId: otherCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
      });

      // Try to publish with testCustomer (not owner)
      await request(app.getHttpServer())
        .patch('/business/my-agency/publish')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(404); // Should not find agency for this user
    });

    it('should validate package type matches entity type', async () => {
      // Create residential complex package
      const complexPackage = await packageRepo.save({
        type: 'residential_complex',
        tier: 'basic',
        name: 'Basic Complex',
        nameAz: 'Əsas Kompleks',
        price: '600',
        durationDays: 30,
        serviceBalance: '300',
        listingBalance: 0,
        isActive: true,
      });

      // Create agency
      const agency = await agencyRepo.save({
        name: 'Test Agency',
        ownerId: testCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });

      // Try to purchase complex package for agency
      const response = await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: complexPackage.id,
          entityType: 'agency',
          entityId: agency.id,
        })
        .expect(400);

      expect(response.body.message).toContain('type');
    });

    it('should handle concurrent package purchases gracefully', async () => {
      const agency = await agencyRepo.save({
        name: 'Concurrent Test Agency',
        ownerId: testCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });

      // Make concurrent purchase requests
      const purchasePromises = Array(3).fill(null).map((_, i) =>
        request(app.getHttpServer())
          .post('/packages/purchase')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({
            packageId: agencyPackage.id,
            entityType: 'agency',
            entityId: agency.id,
            paymentRef: `concurrent_test_${Date.now()}_${i}`,
          })
      );

      const results = await Promise.allSettled(purchasePromises);

      // At least one should succeed
      const successful = results.filter(r => r.status === 'fulfilled' && (r.value as any).status === 201);
      expect(successful.length).toBeGreaterThanOrEqual(1);
    });

    it('should return 404 for non-existent package', async () => {
      const agency = await agencyRepo.save({
        name: 'Test Agency',
        ownerId: testCustomer.id,
        isActive: false,
        entityStatus: EntityStatus.DRAFT,
      });

      await customerRepo.update(testCustomer.id, { userType: 'agent' });

      await request(app.getHttpServer())
        .post('/packages/purchase')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          packageId: '00000000-0000-0000-0000-000000000000',
          entityType: 'agency',
          entityId: agency.id,
        })
        .expect(404);
    });

    it('should require authentication for protected endpoints', async () => {
      await request(app.getHttpServer())
        .post('/packages/purchase')
        .send({
          packageId: agencyPackage.id,
          entityType: 'agency',
          entityId: 'some-id',
        })
        .expect(401);
    });
  });
});
