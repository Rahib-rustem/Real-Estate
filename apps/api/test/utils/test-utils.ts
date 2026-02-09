import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe, Logger } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource, Repository } from 'typeorm';

/**
 * Test Database Configuration
 * Uses a separate test database to avoid affecting development data
 */
export const testDbConfig = {
  type: 'postgres' as const,
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5433'),
  username: process.env.DATABASE_USER || 'apartments',
  password: process.env.DATABASE_PASSWORD || 'apartments_dev',
  database: process.env.DATABASE_NAME || 'apartments_test',
  autoLoadEntities: true,
  synchronize: true, // Only for tests - creates schema automatically
  dropSchema: true, // Drops schema before each test run
  logging: false,
};

/**
 * Suppress logger during tests for cleaner output
 */
export function suppressLogger(): void {
  Logger.overrideLogger(['error']);
}

/**
 * Create a test module with common configuration
 */
export async function createTestingModule(
  imports: any[] = [],
  providers: any[] = [],
  controllers: any[] = [],
): Promise<TestingModule> {
  return Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({
        isGlobal: true,
        envFilePath: '.env.test',
      }),
      ...imports,
    ],
    providers: [...providers],
    controllers: [...controllers],
  }).compile();
}

/**
 * Create a test application with full NestJS setup
 */
export async function createTestApp(module: TestingModule): Promise<INestApplication> {
  const app = module.createNestApplication();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api');

  await app.init();
  return app;
}

/**
 * Generate a mock JWT token for authenticated requests
 * Supports both simple payloads and entity objects (Customer, AdminUser)
 */
export function generateMockToken(
  jwtService: JwtService,
  entityOrPayload: any,
  isAdmin: boolean = false,
): string {
  // If it's an entity with id, extract relevant fields
  if (entityOrPayload && entityOrPayload.id) {
    const payload = {
      sub: entityOrPayload.id,
      email: entityOrPayload.email,
      mobileNumber: entityOrPayload.mobileNumber,
      userType: entityOrPayload.userType || (isAdmin ? 'admin' : 'individual'),
      role: entityOrPayload.role,
      isAdmin,
    };
    return jwtService.sign(payload);
  }

  // Otherwise treat as raw payload
  return jwtService.sign(entityOrPayload);
}

/**
 * Clean up database after tests
 */
export async function cleanupDatabase(dataSource: DataSource): Promise<void> {
  const entities = dataSource.entityMetadatas;

  for (const entity of entities) {
    const repository = dataSource.getRepository(entity.name);
    await repository.query(`TRUNCATE TABLE "${entity.tableName}" CASCADE;`);
  }
}

/**
 * Wait for a condition with timeout
 */
export async function waitFor(
  condition: () => Promise<boolean>,
  timeout: number = 5000,
  interval: number = 100,
): Promise<void> {
  const start = Date.now();

  while (Date.now() - start < timeout) {
    if (await condition()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error(`Condition not met within ${timeout}ms`);
}

/**
 * Mock Redis Service for unit tests
 */
export const mockRedisService = {
  get: jest.fn().mockResolvedValue(null),
  set: jest.fn().mockResolvedValue(true),
  del: jest.fn().mockResolvedValue(true),
  exists: jest.fn().mockResolvedValue(false),
  setJson: jest.fn().mockResolvedValue(true),
  getJson: jest.fn().mockResolvedValue(null),
  incr: jest.fn().mockResolvedValue(1),
  expire: jest.fn().mockResolvedValue(true),
  ping: jest.fn().mockResolvedValue(true),
};

/**
 * Mock ConfigService for unit tests
 */
export const mockConfigService = {
  get: jest.fn((key: string, defaultValue?: any) => {
    const config: Record<string, any> = {
      JWT_SECRET: 'test-secret',
      JWT_EXPIRES_IN: '1h',
      NODE_ENV: 'test',
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: '5433',
      REDIS_HOST: 'localhost',
      REDIS_PORT: '6379',
    };
    return config[key] ?? defaultValue;
  }),
};

/**
 * Mock Repository Factory
 */
export function createMockRepository<T>() {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    findAndCount: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
    softDelete: jest.fn(),
    restore: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
      getMany: jest.fn(),
      getManyAndCount: jest.fn(),
      getRawOne: jest.fn(),
      getRawMany: jest.fn(),
      execute: jest.fn(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      having: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
    })),
    manager: {
      transaction: jest.fn((cb) => cb({
        save: jest.fn(),
        findOne: jest.fn(),
        update: jest.fn(),
      })),
      query: jest.fn(), // Add query method for raw SQL queries
    },
  };
}

/**
 * Mock DataSource for transaction testing
 */
export function createMockDataSource() {
  const mockManager = {
    findOne: jest.fn(),
    save: jest.fn().mockImplementation((entity) => Promise.resolve(entity)),
    create: jest.fn().mockImplementation((entity, data) => data),
    update: jest.fn(),
    delete: jest.fn(),
    query: jest.fn(), // Add query method for raw SQL queries
    getRepository: jest.fn(() => createMockRepository()),
  };

  return {
    transaction: jest.fn((cb) => cb(mockManager)),
    createQueryRunner: jest.fn(() => ({
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: mockManager,
    })),
    getRepository: jest.fn(() => createMockRepository()),
    entityMetadatas: [],
  };
}

/**
 * Mock Elasticsearch Client Factory
 */
export function createMockElasticsearchClient() {
  return {
    ping: jest.fn().mockResolvedValue(true),
    indices: {
      exists: jest.fn().mockResolvedValue(false),
      create: jest.fn().mockResolvedValue({ acknowledged: true }),
      delete: jest.fn().mockResolvedValue({ acknowledged: true }),
      refresh: jest.fn().mockResolvedValue({ _shards: { successful: 1 } }),
      stats: jest.fn().mockResolvedValue({
        _all: {
          primaries: {
            docs: { count: 0 },
            store: { size_in_bytes: 0 },
          },
        },
      }),
    },
    index: jest.fn().mockResolvedValue({ result: 'created' }),
    bulk: jest.fn().mockResolvedValue({ errors: false, items: [] }),
    delete: jest.fn().mockResolvedValue({ result: 'deleted' }),
    update: jest.fn().mockResolvedValue({ result: 'updated' }),
    search: jest.fn().mockResolvedValue({
      hits: { hits: [], total: { value: 0 } },
      aggregations: {},
    }),
  };
}

/**
 * Mock Notification Gateway for unit tests
 */
export const mockNotificationGateway = {
  broadcastNotification: jest.fn().mockResolvedValue(undefined),
  sendToUser: jest.fn().mockResolvedValue(undefined),
  sendToRoom: jest.fn().mockResolvedValue(undefined),
};

/**
 * Mock Admin Notification Service for unit tests
 */
export const mockAdminNotificationService = {
  createNotification: jest.fn().mockResolvedValue({ id: 'notification-1' }),
  notifyNewListing: jest.fn().mockResolvedValue({ id: 'notification-1' }),
  notifyListingEdited: jest.fn().mockResolvedValue({ id: 'notification-1' }),
  notifyTransaction: jest.fn().mockResolvedValue({ id: 'notification-1' }),
};

/**
 * Mock Promotion Service for unit tests
 */
export const mockPromotionService = {
  calculatePromotionPrice: jest.fn().mockResolvedValue({
    originalPrice: 50,
    discount: 0,
    finalPrice: 50,
    hasActivePackage: false,
  }),
  createPromotion: jest.fn().mockResolvedValue({ id: 'promo-1' }),
  getPromotedListings: jest.fn().mockResolvedValue([]),
};

/**
 * Mock Sanitize Service for unit tests
 */
export const mockSanitizeService = {
  sanitizeListingContent: jest.fn((text) => text),
  sanitizeName: jest.fn((text) => text),
  sanitizeText: jest.fn((text) => text),
  sanitizeAddress: jest.fn((text) => text),
};

/**
 * Mock Audit Log Service for unit tests
 */
export const mockAuditLogService = {
  log: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  logCreate: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  logUpdate: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  logDelete: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  logListingApproval: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  logListingRejection: jest.fn().mockResolvedValue({ id: 'audit-1' }),
};

/**
 * Create a mock request object for testing
 */
export function createMockRequest(overrides: Partial<any> = {}) {
  return {
    user: { id: 'user-1', email: 'test@test.com' },
    headers: { 'x-correlation-id': 'test-correlation-id' },
    ip: '127.0.0.1',
    method: 'GET',
    url: '/api/test',
    ...overrides,
  };
}

/**
 * Async test helper - waits for all pending promises
 */
export async function flushPromises(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/**
 * Mock timer helpers for testing time-based functionality
 */
export function mockDate(date: Date | string): jest.SpyInstance {
  const mockDateObj = typeof date === 'string' ? new Date(date) : date;
  return jest.spyOn(global, 'Date').mockImplementation(() => mockDateObj as any);
}

/**
 * Create idempotency key for payment testing
 */
export function createIdempotencyKey(): string {
  return `idem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
