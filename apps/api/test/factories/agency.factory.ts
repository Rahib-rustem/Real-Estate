/**
 * Agency Test Factory
 *
 * Provides helper functions to create test data for agency-related tests.
 */

import { Repository } from 'typeorm';
import {
  Customer,
  Agency,
  BusinessApplication,
  Package,
  UserPackage,
  ServiceBalance,
  ListingBalance,
  Listing,
  Promotion,
  PersonalAccount,
  AdminUser,
  ResidentialComplex,
} from '@apartments/database';

// Counter for unique values
let counter = 0;

function nextId(): number {
  return ++counter;
}

export function resetCounter(): void {
  counter = 0;
}

// ============================================
// CUSTOMER FACTORIES
// ============================================

export interface CreateCustomerOptions {
  mobileNumber?: string;
  fullName?: string;
  userType?: 'individual' | 'agent';
  isActive?: boolean;
  isVerified?: boolean;
  email?: string;
}

export function createCustomerData(options: CreateCustomerOptions = {}): Partial<Customer> {
  const id = nextId();
  return {
    mobileNumber: options.mobileNumber || `+99450${1000000 + id}`,
    fullName: options.fullName || `Test User ${id}`,
    userType: options.userType || 'individual',
    isActive: options.isActive ?? true,
    isVerified: options.isVerified ?? true,
    email: options.email,
  };
}

export async function createTestCustomer(
  repo: Repository<Customer>,
  options: CreateCustomerOptions = {},
): Promise<Customer> {
  const data = createCustomerData(options);
  const customer = repo.create(data);
  return repo.save(customer);
}

// ============================================
// ADMIN USER FACTORIES
// ============================================

export interface CreateAdminOptions {
  email?: string;
  fullName?: string;
  role?: 'super_admin' | 'admin' | 'moderator';
  isActive?: boolean;
}

export function createAdminData(options: CreateAdminOptions = {}): Partial<AdminUser> {
  const id = nextId();
  return {
    email: options.email || `admin${id}@test.com`,
    passwordHash: 'test_password_hash',
    fullName: options.fullName || `Test Admin ${id}`,
    role: options.role || 'super_admin',
    isActive: options.isActive ?? true,
  };
}

export async function createTestAdmin(
  repo: Repository<AdminUser>,
  options: CreateAdminOptions = {},
): Promise<AdminUser> {
  const data = createAdminData(options);
  const admin = repo.create(data);
  return repo.save(admin);
}

// ============================================
// AGENCY FACTORIES
// ============================================

export interface CreateAgencyOptions {
  name?: string;
  ownerId: string;
  isActive?: boolean;
  entityStatus?: 'draft' | 'pending_review' | 'active' | 'inactive';
  trialIsActive?: boolean;
  trialStartAt?: Date;
  trialEndAt?: Date;
  trialListingQuota?: number;
  description?: string;
  address?: string;
  phone?: string;
}

export function createAgencyData(options: CreateAgencyOptions): Partial<Agency> {
  const id = nextId();
  return {
    name: options.name || `Test Agency ${id}`,
    ownerId: options.ownerId,
    isActive: options.isActive ?? false,
    entityStatus: options.entityStatus || 'draft',
    trialIsActive: options.trialIsActive ?? false,
    trialStartAt: options.trialStartAt,
    trialEndAt: options.trialEndAt,
    trialListingQuota: options.trialListingQuota,
    description: options.description,
    address: options.address,
    phone: options.phone,
  };
}

export async function createTestAgency(
  repo: Repository<Agency>,
  options: CreateAgencyOptions,
): Promise<Agency> {
  const data = createAgencyData(options);
  const agency = repo.create(data);
  return repo.save(agency);
}

export async function createPublishedAgencyWithTrial(
  repo: Repository<Agency>,
  ownerId: string,
  trialDays: number = 10,
  listingQuota: number = 15,
): Promise<Agency> {
  const now = new Date();
  const endDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

  return createTestAgency(repo, {
    ownerId,
    isActive: true,
    entityStatus: 'active',
    trialIsActive: true,
    trialStartAt: now,
    trialEndAt: endDate,
    trialListingQuota: listingQuota,
  });
}

export async function createExpiredTrialAgency(
  repo: Repository<Agency>,
  ownerId: string,
): Promise<Agency> {
  const now = new Date();
  const startDate = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000); // 15 days ago
  const endDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000); // 5 days ago

  return createTestAgency(repo, {
    ownerId,
    isActive: true,
    entityStatus: 'active',
    trialIsActive: true, // Still marked active but end date is past
    trialStartAt: startDate,
    trialEndAt: endDate,
    trialListingQuota: 15,
  });
}

// ============================================
// BUSINESS APPLICATION FACTORIES
// ============================================

export interface CreateBusinessApplicationOptions {
  userId: string;
  name?: string;
  mobileNumber?: string;
  email?: string;
  serviceType?: 'agency' | 'residential_complex';
  companyName?: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export function createBusinessApplicationData(
  options: CreateBusinessApplicationOptions,
): Partial<BusinessApplication> {
  const id = nextId();
  return {
    userId: options.userId,
    name: options.name || `Applicant ${id}`,
    mobileNumber: options.mobileNumber || `+99450${1000000 + id}`,
    email: options.email || `applicant${id}@test.com`,
    serviceType: options.serviceType || 'agency',
    companyName: options.companyName || `Test Company ${id}`,
    status: options.status || 'pending',
  };
}

export async function createTestBusinessApplication(
  repo: Repository<BusinessApplication>,
  options: CreateBusinessApplicationOptions,
): Promise<BusinessApplication> {
  const data = createBusinessApplicationData(options);
  const application = repo.create(data);
  return repo.save(application);
}

// ============================================
// PACKAGE FACTORIES
// ============================================

export interface CreatePackageOptions {
  type: 'agency' | 'residential_complex';
  tier?: 'basic' | 'silver' | 'gold' | 'platinum';
  name?: string;
  nameAz?: string;
  price?: string;
  durationDays?: number;
  serviceBalance?: string;
  listingBalance?: number;
  discountPercent?: number;
  isActive?: boolean;
  features?: string[];
}

export const PACKAGE_DEFAULTS = {
  agency: {
    basic: { price: '300', serviceBalance: '150', listingBalance: 75, discountPercent: 0 },
    silver: { price: '500', serviceBalance: '250', listingBalance: 150, discountPercent: 0 },
    gold: { price: '1000', serviceBalance: '500', listingBalance: 400, discountPercent: 10 },
    platinum: { price: '1500', serviceBalance: '1000', listingBalance: 500, discountPercent: 15 },
  },
  residential_complex: {
    basic: { price: '600', serviceBalance: '300', listingBalance: 0, discountPercent: 0 },
    silver: { price: '1000', serviceBalance: '600', listingBalance: 0, discountPercent: 10 },
    gold: { price: '1400', serviceBalance: '1000', listingBalance: 0, discountPercent: 15 },
    platinum: { price: '1800', serviceBalance: '1500', listingBalance: 0, discountPercent: 20 },
  },
};

export function createPackageData(options: CreatePackageOptions): Partial<Package> {
  const tier = options.tier || 'basic';
  const defaults = PACKAGE_DEFAULTS[options.type][tier];

  return {
    type: options.type,
    tier,
    name: options.name || `${tier.charAt(0).toUpperCase() + tier.slice(1)} ${options.type}`,
    nameAz: options.nameAz || `${tier.charAt(0).toUpperCase() + tier.slice(1)} ${options.type === 'agency' ? 'Agentlik' : 'Kompleks'}`,
    price: options.price || defaults.price,
    durationDays: options.durationDays || 30,
    serviceBalance: options.serviceBalance || defaults.serviceBalance,
    listingBalance: options.listingBalance ?? defaults.listingBalance,
    discountPercent: options.discountPercent ?? defaults.discountPercent,
    isActive: options.isActive ?? true,
    features: options.features || ['basic_support'],
  };
}

export async function createTestPackage(
  repo: Repository<Package>,
  options: CreatePackageOptions,
): Promise<Package> {
  const data = createPackageData(options);
  const pkg = repo.create(data);
  return repo.save(pkg);
}

export async function createAllAgencyPackages(repo: Repository<Package>): Promise<Package[]> {
  const tiers: Array<'basic' | 'silver' | 'gold' | 'platinum'> = ['basic', 'silver', 'gold', 'platinum'];
  const packages: Package[] = [];

  for (const tier of tiers) {
    const pkg = await createTestPackage(repo, { type: 'agency', tier });
    packages.push(pkg);
  }

  return packages;
}

// ============================================
// USER PACKAGE FACTORIES
// ============================================

export interface CreateUserPackageOptions {
  userId: string;
  packageId: string;
  entityType: 'agency' | 'residential_complex';
  entityId: string;
  status?: 'pending' | 'active' | 'cancelled' | 'expired';
  startDate?: Date;
  endDate?: Date;
  serviceBalanceInitial?: string;
  listingBalanceInitial?: number;
  autoRenew?: boolean;
}

export function createUserPackageData(options: CreateUserPackageOptions): Partial<UserPackage> {
  const now = new Date();
  const defaultEndDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  return {
    userId: options.userId,
    packageId: options.packageId,
    entityType: options.entityType,
    entityId: options.entityId,
    status: options.status || 'pending',
    startDate: options.startDate || now,
    endDate: options.endDate || defaultEndDate,
    serviceBalanceInitial: options.serviceBalanceInitial || '150',
    listingBalanceInitial: options.listingBalanceInitial ?? 75,
    autoRenew: options.autoRenew ?? false,
  };
}

export async function createTestUserPackage(
  repo: Repository<UserPackage>,
  options: CreateUserPackageOptions,
): Promise<UserPackage> {
  const data = createUserPackageData(options);
  const userPackage = repo.create(data);
  return repo.save(userPackage);
}

export async function createActiveUserPackage(
  repo: Repository<UserPackage>,
  userId: string,
  packageId: string,
  entityType: 'agency' | 'residential_complex',
  entityId: string,
  durationDays: number = 30,
): Promise<UserPackage> {
  const now = new Date();
  const endDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

  return createTestUserPackage(repo, {
    userId,
    packageId,
    entityType,
    entityId,
    status: 'active',
    startDate: now,
    endDate,
  });
}

export async function createExpiredUserPackage(
  repo: Repository<UserPackage>,
  userId: string,
  packageId: string,
  entityType: 'agency' | 'residential_complex',
  entityId: string,
): Promise<UserPackage> {
  const now = new Date();
  const startDate = new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000);
  const endDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  return createTestUserPackage(repo, {
    userId,
    packageId,
    entityType,
    entityId,
    status: 'expired',
    startDate,
    endDate,
  });
}

// ============================================
// BALANCE FACTORIES
// ============================================

export async function createServiceBalance(
  repo: Repository<ServiceBalance>,
  userId: string,
  entityType: 'agency' | 'residential_complex',
  entityId: string,
  balance: number = 100,
): Promise<ServiceBalance> {
  const serviceBalance = repo.create({
    userId,
    entityType,
    entityId,
    balance: balance.toString(),
  });
  return repo.save(serviceBalance);
}

export async function createListingBalance(
  repo: Repository<ListingBalance>,
  agencyId: string,
  quota: number = 50,
  used: number = 0,
): Promise<ListingBalance> {
  const listingBalance = repo.create({
    agencyId,
    quota,
    used,
  });
  return repo.save(listingBalance);
}

// ============================================
// PERSONAL ACCOUNT FACTORIES
// ============================================

export async function createPersonalAccount(
  repo: Repository<PersonalAccount>,
  userId: string,
  balance: number = 1000,
): Promise<PersonalAccount> {
  const account = repo.create({
    userId,
    balance: balance.toString(),
  });
  return repo.save(account);
}

// ============================================
// LISTING FACTORIES
// ============================================

export interface CreateListingOptions {
  userId: string;
  agencyId?: string;
  title?: string;
  description?: string;
  propertyType?: string;
  listingType?: string;
  price?: number;
  cityId?: string;
  districtId?: string;
  status?: string;
}

export function createListingData(options: CreateListingOptions): Partial<Listing> {
  const id = nextId();
  return {
    userId: options.userId,
    agencyId: options.agencyId,
    title: options.title || `Test Listing ${id}`,
    description: options.description || `Description for test listing ${id}`,
    propertyType: options.propertyType || 'apartment',
    listingType: options.listingType || 'sale',
    price: options.price || 100000,
    cityId: options.cityId || 'baku',
    districtId: options.districtId || 'yasamal',
    status: options.status || 'draft',
  };
}

export async function createTestListing(
  repo: Repository<Listing>,
  options: CreateListingOptions,
): Promise<Listing> {
  const data = createListingData(options);
  const listing = repo.create(data);
  return repo.save(listing);
}

export async function createPublishedListing(
  repo: Repository<Listing>,
  userId: string,
  agencyId?: string,
): Promise<Listing> {
  return createTestListing(repo, {
    userId,
    agencyId,
    status: 'published',
  });
}

// ============================================
// PROMOTION FACTORIES
// ============================================

export interface CreatePromotionOptions {
  listingId: string;
  type?: string;
  status?: string;
  startAt?: Date;
  endAt?: Date;
  paymentRef?: string;
}

export function createPromotionData(options: CreatePromotionOptions): Partial<Promotion> {
  const now = new Date();
  const defaultEndDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return {
    listingId: options.listingId,
    type: options.type || 'featured',
    status: options.status || 'active',
    startAt: options.startAt || now,
    endAt: options.endAt || defaultEndDate,
    paymentRef: options.paymentRef,
  };
}

export async function createTestPromotion(
  repo: Repository<Promotion>,
  options: CreatePromotionOptions,
): Promise<Promotion> {
  const data = createPromotionData(options);
  const promotion = repo.create(data);
  return repo.save(promotion);
}

// ============================================
// COMPLEX SCENARIO BUILDERS
// ============================================

/**
 * Creates a complete agency setup with owner, package, and balances
 */
export interface AgencySetup {
  customer: Customer;
  agency: Agency;
  package: Package;
  userPackage: UserPackage;
  serviceBalance: ServiceBalance;
  listingBalance: ListingBalance;
  personalAccount: PersonalAccount;
}

export async function createCompleteAgencySetup(
  repos: {
    customerRepo: Repository<Customer>;
    agencyRepo: Repository<Agency>;
    packageRepo: Repository<Package>;
    userPackageRepo: Repository<UserPackage>;
    serviceBalanceRepo: Repository<ServiceBalance>;
    listingBalanceRepo: Repository<ListingBalance>;
    personalAccountRepo: Repository<PersonalAccount>;
  },
  options: {
    withActivePackage?: boolean;
    withTrial?: boolean;
    personalBalance?: number;
  } = {},
): Promise<AgencySetup> {
  // Create customer
  const customer = await createTestCustomer(repos.customerRepo, { userType: 'agent' });

  // Create personal account
  const personalAccount = await createPersonalAccount(
    repos.personalAccountRepo,
    customer.id,
    options.personalBalance ?? 5000,
  );

  // Create package
  const pkg = await createTestPackage(repos.packageRepo, { type: 'agency', tier: 'basic' });

  // Create agency
  let agency: Agency;
  if (options.withTrial) {
    agency = await createPublishedAgencyWithTrial(repos.agencyRepo, customer.id);
  } else {
    agency = await createTestAgency(repos.agencyRepo, {
      ownerId: customer.id,
      isActive: options.withActivePackage ?? false,
      entityStatus: options.withActivePackage ? 'active' : 'draft',
    });
  }

  // Create user package if active
  let userPackage: UserPackage;
  if (options.withActivePackage) {
    userPackage = await createActiveUserPackage(
      repos.userPackageRepo,
      customer.id,
      pkg.id,
      'agency',
      agency.id,
    );
  } else {
    userPackage = await createTestUserPackage(repos.userPackageRepo, {
      userId: customer.id,
      packageId: pkg.id,
      entityType: 'agency',
      entityId: agency.id,
      status: 'pending',
    });
  }

  // Create balances
  const serviceBalance = await createServiceBalance(
    repos.serviceBalanceRepo,
    customer.id,
    'agency',
    agency.id,
    options.withActivePackage ? 150 : 0,
  );

  const listingBalance = await createListingBalance(
    repos.listingBalanceRepo,
    agency.id,
    options.withActivePackage ? 75 : (options.withTrial ? 15 : 0),
  );

  return {
    customer,
    agency,
    package: pkg,
    userPackage,
    serviceBalance,
    listingBalance,
    personalAccount,
  };
}
