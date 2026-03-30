// Customer types (public app users with OTP authentication)
export interface Customer {
  id: string;
  mobileNumber: string;
  isVerified: boolean;
  profileData?: ProfileData;
  userType: 'owner' | 'agent'; // Mülkiyyətçi (owner) or Vasitəçi (agent/agency)
  // Agency fields (populated if user is an agent who belongs to an agency)
  agencyId?: string; // ID of the agency the agent belongs to
  agencyName?: string; // Agency company name
  agencyDescription?: string; // Agency description
  agencyLogoUrl?: string; // Agency logo image URL
  agencyBannerUrl?: string; // Agency banner image URL
  agencyAddress?: string; // Agency physical address
  agencyWorkingHours?: string; // e.g., "Hər gün: 10:00 - 20:00"
  tier?: string; // User tier for listing limits
  // Auto-moderation trust status (bina.az style)
  isTrustedForAutoModeration?: boolean; // Admin-approved for auto-moderation
  trustedAt?: Date; // When admin approved user for auto-moderation
  trustedByAdminId?: string; // Which admin approved this user
  verifiedAt?: Date;
  listingsCount?: number;
  rejectedListingsCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

// Legacy User type alias for backward compatibility (maps to Customer)
export type User = Customer;

export interface ProfileData {
  firstName?: string;
  lastName?: string;
  email?: string;
  avatarUrl?: string;
}

// Listing types
export enum ListingStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PUBLISHED = 'published',
  /** Approved but awaiting user payment (3 AZN) before publish */
  PAYMENT_PENDING = 'payment_pending',
  EXPIRED = 'expired',
  ARCHIVED = 'archived',
}

export enum ListingType {
  SALE = 'sale',
  RENT = 'rent',
}

export enum PropertyCategory {
  ALL = 'all', // Bütün elanlar
  APARTMENTS = 'apartments', // Mənzillər
  HOUSES = 'houses', // Evlər
  NEW_CONSTRUCTION = 'new_construction', // Yeni tikililər
  COMMERCIAL = 'commercial', // Kommersiya
  LAND = 'land', // Torpaq
}

/** Property details stored in listing JSONB - shared between API and database */
export interface PropertyDetails {
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  floor?: number;
  totalFloors?: number;
  renovationStatus?: 'renovated' | 'not_renovated';
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: 'long_term' | 'daily';
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  commercialType?: 'office' | 'garage' | 'object';
  buildingType?: 'new' | 'old';
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalInfo?: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  price: number;
  listingType: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent' | 'residential_complex'; // Elanın sahibi, vasitəçi, or Yaşayış kompleksi
  propertyDetails?: PropertyDetails;
  addressId: string;
  status: ListingStatus;
  rejectionReason?: string;
  flaggedForReview?: boolean;
  validationScore?: number;
  autoValidated?: boolean;
  publishedAt?: Date;
  expiresAt?: Date;
  viewCount?: number;
  createdAt: Date;
  updatedAt: Date;
  version: number; // For optimistic concurrency
}

export interface Address {
  id: string;
  city?: string;
  street?: string;
  district?: string;
  lat?: number;
  lng?: number;
}

// Media types
export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  FLOORPLAN = 'floorplan',
  DOCUMENT = 'document',
}

export interface Media {
  id: string;
  listingId: string;
  type: MediaType;
  url: string;
  isPrimary: boolean;
  thumbUrl?: string;
  meta?: MediaMeta;
  createdAt: Date;
}

export interface MediaMeta {
  width?: number;
  height?: number;
  duration?: number; // For videos
  size?: number;
  mimeType?: string;
  originalName?: string;
}

// Promotion types
export enum PromotionType {
  HIGHLIGHT = 'highlight',
  FEATURED = 'featured',
  TOP_PLACEMENT = 'top_placement',
}

export enum PromotionStatus {
  SCHEDULED = 'scheduled',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  EXPIRED = 'expired',
}

export interface Promotion {
  id: string;
  listingId: string;
  type: PromotionType;
  startAt: Date;
  endAt: Date;
  status: PromotionStatus;
  paymentRef?: string;
  meta?: PromotionMeta;
}

export interface PromotionMeta {
  budget?: number;
  impressions?: number;
  clicks?: number;
  // Scheduled/activation tracking
  scheduledAt?: string;
  activatedAt?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  // Auto-boost tracking
  boostCount?: number;
  lastBoostedAt?: string;
  boostHistory?: Array<{
    boostedAt: string;
    boostNumber: number;
  }>;
  // Admin features
  isAdminGift?: boolean;
  grantedBy?: string;
  // Expiry notification tracking
  lastExpiryNotificationSent?: string;
  // Renewal tracking
  renewedAt?: string;
  renewedBy?: string;
  renewalCount?: number;
}

// Role & Permission types
export interface Role {
  id: string;
  name: string;
  description?: string;
}

export interface Permission {
  id: string;
  key: string;
  description?: string;
}

export interface Admin {
  id: string;
  userId: string;
  roleId: string;
  createdAt: Date;
}

// Audit log types
export interface AuditLog {
  id: string;
  // Module (e.g., 'listings', 'users', 'agencies')
  module?: string;
  // Actor information (who did the action)
  actorType?: string; // 'admin', 'customer', 'system', 'api'
  actorId: string;
  actorName?: string; // User name (firstName + lastName or mobileNumber)
  actorEmail?: string;
  // Action (what was done - create, edit, delete, approve, reject)
  action: string;
  actionDescription?: string; // Human-readable description
  // Entity information (what was affected)
  entityType: string;
  entityId: string;
  entityName?: string; // Entity name/title for display
  // Changes (what was changed - for edit actions)
  changes?: {
    before?: Record<string, any>;
    after?: Record<string, any>;
    fields?: string[];
  };
  // Request context
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  sessionId?: string;
  // Additional metadata
  metadata?: Record<string, any>;
  payload?: Record<string, any>; // Legacy field
  // Result
  success?: boolean;
  errorMessage?: string;
  // Timestamps
  timestamp?: Date; // Legacy field
  createdAt?: Date; // New field
}

// Agency types
export interface Agency {
  id: string;
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive: boolean;
  members?: any[]; // AgencyMember relationships
  createdAt: Date;
  updatedAt: Date;
}

// Residential Complex types
export interface ResidentialComplex {
  id: string;
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  totalBuildings?: number;
  totalApartments?: number;
  completionYear?: number;
  status: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  viewCount: number;
  listingCount: number;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// API DTOs
export interface CreateListingDto {
  title?: string;
  description?: string;
  price: number;
  listingType: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent' | 'residential_complex'; // Elanın sahibi, vasitəçi, or Yaşayış kompleksi
  address: Omit<Address, 'id' | 'listingId'>;
  residentialComplexId?: string; // Optional: Associate listing with a kompleks
}

export interface UpdateListingDto {
  title?: string;
  description?: string;
  price?: number;
  listingType?: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent' | 'residential_complex'; // Elanın sahibi, vasitəçi, or Yaşayış kompleksi
  address?: Partial<Omit<Address, 'id' | 'listingId'>>;
  residentialComplexId?: string | null; // Can set or remove kompleks association
  // Property details
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  floor?: number;
  totalFloors?: number;
  renovationStatus?: 'renovated' | 'not_renovated';
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: 'long_term' | 'daily';
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  commercialType?: 'office' | 'garage' | 'object';
  buildingType?: 'new' | 'old';
  // Contact & additional info
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalInfo?: string;
  district?: string;
}

export interface ListingResponse extends Listing {
  address: Address;
  media: Media[];
  promotions?: Promotion[];
  owner?: Customer;
  residentialComplex?: {
    id: string;
    name: string;
    nameAz?: string;
    nameRu?: string;
    logoUrl?: string;
    coverImageUrl?: string;
  };
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListingFilters {
  status?: ListingStatus;
  propertyCategory?: PropertyCategory;
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  cities?: string[]; // Multiple cities support
  district?: string;
  region?: string;
  country?: string;
  search?: string;
  ownerId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'price' | 'createdAt' | 'publishedAt' | 'updatedAt' | 'area';
  sortOrder?: 'asc' | 'desc';
  // Property details filters
  roomCount?: number;
  roomCounts?: number[]; // Multiple room counts support
  /** Minimum room count (e.g. "5+" = rooms >= 5) */
  minRoomCount?: number;
  buildingType?: 'new' | 'old'; // Building type filter (new construction vs old)
  minArea?: number;
  maxArea?: number;
  minLandAreaSot?: number;
  maxLandAreaSot?: number;
  minFloor?: number;
  maxFloor?: number;
  renovationStatus?: 'renovated' | 'not_renovated';
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: 'daily' | 'long_term';
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  commercialType?: 'office' | 'garage' | 'object'; // Filter commercial properties by type
  excludeFirstFloor?: boolean;
  excludeTopFloor?: boolean;
  onlyTopFloor?: boolean;
  onlyPromoted?: boolean; // bina.az behavior: Default (no filters) shows only promoted listings (VIP, Premium, Highlight)
  onlyDevelopers?: boolean;
  listingId?: string;
  excludePromoted?: boolean; // Exclude VIP/Premium listings from results (for separate sections)
  /** bina.az Elanlar section: Exclude VIP + Premium (already shown in VIP Elanlar), but keep Highlight + Regular */
  excludeVIPAndPremium?: boolean;
  residentialComplexId?: string | null; // Filter listings by kompleks. If null, exclude kompleks listings (for agency section)
  metroStationIds?: string[]; // Array of metro station IDs for proximity filtering
  landmarkIds?: string[]; // Array of landmark IDs for proximity filtering
  metroRadius?: number; // Radius in km for metro station filtering (default: 2)
  landmarkRadius?: number; // Radius in km for landmark filtering (default: 2)
  promotionType?: PromotionType; // Filter by specific promotion type (top_placement, featured, highlight)
  /** bina.az /items/vipped style: only VIP + Premium mixed (type IN top_placement, featured) */
  vippedOnly?: boolean;
  /** bina.az Elanlar section: Skip promotion priority ordering, mix all types together, order by sort field only */
  skipPromotionPriority?: boolean;
  /** Exclude specific listing IDs (e.g., to prevent duplicates with VIP Elanlar section) */
  excludeListingIds?: string[];
  /** bina.az Elanlar section: Only show promoted listings that were recently promoted (e.g., promoted in last 30 days) */
  onlyRecentlyPromoted?: boolean | string;
  /** Days threshold for "recently promoted" filter (default: 30 days). May be string when from query params. */
  recentlyPromotedDays?: number | string;
  /** Bounding box for map search (south-west and north-east corners) */
  swLat?: number;
  swLng?: number;
  neLat?: number;
  neLng?: number;
}

// Auth types
export interface OtpRequestDto {
  mobileNumber: string;
}

export interface OtpVerifyDto {
  mobileNumber: string;
  code: string;
  userType?: 'owner' | 'agent';
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface LoginDto {
  mobileNumber: string;
  password: string;
}

export interface RegisterDto {
  mobileNumber: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

/** Response from POST /auth/otp/request (dev may include `otp`) */
export interface OtpRequestResponse {
  message: string;
  otp?: string;
}

// Media upload types
export interface MediaUploadResponse {
  id: string;
  uploadUrl: string;
  expiresAt: Date;
}

export interface CompleteMediaUploadDto {
  listingId: string;
  mediaId: string;
  isPrimary?: boolean;
}

// Permission keys (enum-like constants)
// Format: {module}.{action}
export const PermissionKeys = {
  // Moderation Queue permissions
  MODERATION_QUEUE_READ: 'moderation_queue.read',
  MODERATION_QUEUE_CREATE: 'moderation_queue.create',
  MODERATION_QUEUE_UPDATE: 'moderation_queue.update',
  MODERATION_QUEUE_DELETE: 'moderation_queue.delete',
  
  // Agencies permissions
  AGENCIES_READ: 'agencies.read',
  AGENCIES_CREATE: 'agencies.create',
  AGENCIES_UPDATE: 'agencies.update',
  AGENCIES_DELETE: 'agencies.delete',
  
  // Users permissions
  USERS_READ: 'users.read',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  
  // Audit Logs permissions (usually read-only)
  AUDIT_LOGS_READ: 'audit_logs.read',
  
  // Locations permissions (Cities, Districts, Townships)
  LOCATIONS_READ: 'locations.read',
  LOCATIONS_CREATE: 'locations.create',
  LOCATIONS_UPDATE: 'locations.update',
  LOCATIONS_DELETE: 'locations.delete',
  
  // Listings permissions
  LISTINGS_READ: 'listings.read',
  LISTINGS_CREATE: 'listings.create',
  LISTINGS_UPDATE: 'listings.update',
  LISTINGS_DELETE: 'listings.delete',

  // Statistics permissions
  STATISTICS_READ: 'statistics.read',
  
  // Super Admin only permissions
  ADMIN_USERS_MANAGE: 'admin_users.manage', // Create/edit/delete other admins
  ROLES_MANAGE: 'roles.manage', // Manage roles and permissions
  
  // Legacy permissions (for backward compatibility)
  CONTENT_READER: 'content_reader',
  CONTENT_EDITOR: 'content_editor',
  APPROVER: 'approver',
  CREATOR: 'creator',
  PAYMENT_MANAGER: 'payment_manager',
  SUPER_ADMIN: 'super_admin',
} as const;

export type PermissionKey = typeof PermissionKeys[keyof typeof PermissionKeys];

// User Tier types
export enum UserTier {
  NEW = 'new',           // First 30 days
  VERIFIED = 'verified', // Phone verified, >30 days
  PREMIUM = 'premium',   // Paid subscription
  AGENT = 'agent',       // Real estate agents
}

export interface UserTierConfig {
  maxActiveListings: number;
  maxPerWeek: number;
  requiresManualApproval: boolean;
  listingDurationDays: number;
}

// Validation types
export enum ValidationSeverity {
  CRITICAL = 'critical',
  WARNING = 'warning',
  INFO = 'info',
}

export interface ValidationError {
  field: string;
  message: string;
  messageAz: string;
  severity: ValidationSeverity;
}

export interface ValidationResult {
  isValid: boolean;
  severity: ValidationSeverity | null;
  errors: ValidationError[];
  warnings: ValidationError[];
  score?: number; // 0.0 to 1.0
}

export interface ListingValidation {
  id: string;
  listingId: string;
  validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check';
  isValid: boolean;
  severity: ValidationSeverity | null;
  errors: ValidationError[];
  warnings: ValidationError[];
  validatedAt: Date;
}

// Transaction types
export enum TransactionType {
  PROMOTION_PURCHASE = 'promotion_purchase',
  PREMIUM_SUBSCRIPTION = 'premium_subscription',
  LISTING_BOOST = 'listing_boost',
}

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  DISPUTED = 'disputed',
  CANCELLED = 'cancelled',
}

export interface Transaction {
  id: string;
  userId: string;
  listingId?: string;
  type: TransactionType;
  amount: number;
  currency: string;
  status: TransactionStatus;
  paymentProvider?: string;
  paymentIntentId?: string;
  createdAt: Date;
  completedAt?: Date;
}

// Promotion pricing
export interface PromotionPricing {
  type: PromotionType;
  price: number;
  durationDays: number;
  name: string;
  nameAz: string;
  description: string;
  descriptionAz: string;
}

// Validation schemas (Zod, aligned with API DTOs)
export {
  addressSchema,
  createListingSchema,
  updateListingSchema,
  type CreateListingInput,
  type UpdateListingInput,
} from './validation/index.js';

// Promotion display config (icons, labels, colors)
export {
  getPromotionDisplay,
  PROMOTION_DISPLAY,
  type PromotionTypeKey,
  type PromotionDisplay,
} from './constants/promotionDisplay.js';

// Utils exports (apiError, format, formatTimeAgo)
export {
  getApiErrorMessage,
  parseFieldErrors,
  humanizeValidationMessage,
  formatDate,
  formatDateOnly,
  formatPrice,
  formatTimeAgo,
  DEFAULT_CURRENCY,
  CURRENCY_SYMBOL,
} from './utils/index.js';
export type { FormatTimeAgoLabels } from './utils/index.js';

// i18n exports
export * from './i18n/index.js';
export type { Language, TranslationKey } from './i18n/index.js';
export { 
  defaultLanguage, 
  supportedLanguages, 
  getTranslation, 
  t,
  translations 
} from './i18n/index.js';

// URL / site env (single source for dev defaults and env key precedence)
export {
  URL_ENV_DEFAULTS,
  trimTrailingSlash,
  apiOriginFromRawBaseUrl,
  readApiOriginFromEnv,
  readAdminViteProxyApiOriginFromEnv,
  readBackendPublicSiteOriginFromEnv,
  readNextPublicBaseUrlFromEnv,
  readNextPublicApiUrlFromEnv,
  resolveServerApiV1Base,
  type UrlEnv,
} from './env/urlEnv.js';
