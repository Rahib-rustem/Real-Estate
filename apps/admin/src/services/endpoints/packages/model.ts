

// Domain types colocated with this RTK slice
export interface Package {
  id: string;
  type: 'residential_complex' | 'agency' | 'individual_agent';
  tier: 'trial' | 'basic' | 'silver' | 'gold' | 'platinum';
  name: string;
  nameAz: string;
  price: number;
  durationDays: number;
  serviceBalance: number;
  listingBalance?: number;
  discountPercent: number;
  features?: string[];
  description?: string;
  descriptionAz?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPackage {
  id: string;
  userId: string;
  packageId: string;
  entityType: 'residential_complex' | 'agency' | 'individual_agent';
  entityId: string;
  startDate: string;
  endDate: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  serviceBalanceInitial: number;
  listingBalanceInitial?: number;
  autoRenew: boolean;
  package?: Package;
  user?: Record<string, unknown>;
}

export interface CreatePackageDto {
  type: 'residential_complex' | 'agency' | 'individual_agent';
  tier: 'trial' | 'basic' | 'silver' | 'gold' | 'platinum';
  name: string;
  nameAz: string;
  price: number;
  durationDays: number;
  serviceBalance: number;
  listingBalance?: number;
  discountPercent?: number;
  features?: string[];
  description?: string;
  descriptionAz?: string;
}

export interface UpdatePackageDto extends Partial<CreatePackageDto> {
  isActive?: boolean;
}

export interface ServiceBalance {
  id: string;
  userId: string;
  entityType: 'residential_complex' | 'agency';
  entityId: string;
  balance: number;
  lastUpdated: string;
  user?: { id: string; mobileNumber: string; firstName?: string; lastName?: string };
}

export interface ListingBalance {
  id: string;
  agencyId: string;
  quota: number;
  used: number;
  lastUpdated: string;
  agency?: { id: string; name: string };
}

export interface BalanceAdjustment {
  id: string;
  userId: string;
  entityType?: string;
  entityId?: string;
  balanceType: 'service' | 'listing';
  adjustmentType: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason?: string;
  referenceType?: string;
  referenceId?: string;
  adminId?: string;
  createdAt: string;
  user?: Record<string, unknown>;
  admin?: { id: string; name: string };
}
