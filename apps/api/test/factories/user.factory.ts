import { v4 as uuidv4 } from 'uuid';

/**
 * Factory for creating test user data
 * Follows the Factory Pattern for consistent test data generation
 */

export interface MockUser {
  id: string;
  email: string;
  mobileNumber: string;
  firstName: string;
  lastName: string;
  userType: 'individual' | 'business';
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

export interface MockAdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  roles: { id: string; name: string; permissions: { id: string; name: string }[] }[];
}

/**
 * Create a mock customer/user for testing
 */
export function createMockUser(overrides: Partial<MockUser> = {}): MockUser {
  const now = new Date();
  return {
    id: uuidv4(),
    email: `test-${Date.now()}@example.com`,
    mobileNumber: `+994${Math.floor(Math.random() * 900000000 + 100000000)}`,
    firstName: 'Test',
    lastName: 'User',
    userType: 'individual',
    isVerified: true,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...overrides,
  };
}

/**
 * Create a mock admin user for testing
 */
export function createMockAdminUser(overrides: Partial<MockAdminUser> = {}): MockAdminUser {
  const now = new Date();
  return {
    id: uuidv4(),
    email: `admin-${Date.now()}@example.com`,
    firstName: 'Admin',
    lastName: 'User',
    password: '$2b$10$hashedpasswordhere', // bcrypt hash placeholder
    isActive: true,
    createdAt: now,
    updatedAt: now,
    roles: [
      {
        id: uuidv4(),
        name: 'admin',
        permissions: [
          { id: uuidv4(), name: 'listings.read' },
          { id: uuidv4(), name: 'listings.write' },
          { id: uuidv4(), name: 'users.read' },
          { id: uuidv4(), name: 'users.write' },
        ],
      },
    ],
    ...overrides,
  };
}

/**
 * Create multiple mock users
 */
export function createMockUsers(count: number, overrides: Partial<MockUser> = {}): MockUser[] {
  return Array.from({ length: count }, (_, i) =>
    createMockUser({
      email: `test-user-${i + 1}@example.com`,
      firstName: `User${i + 1}`,
      ...overrides,
    }),
  );
}

/**
 * Create JWT payload for a user
 */
export function createUserJwtPayload(user: MockUser | MockAdminUser) {
  return {
    sub: user.id,
    email: user.email,
    type: 'email' in user && 'roles' in user ? 'admin' : 'customer',
  };
}
