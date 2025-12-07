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

export interface Listing {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  price: number;
  listingType: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent'; // Elanın sahibi (owner) or Mən vasitəçiyəm (agent)
  propertyDetails?: {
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
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    additionalInfo?: string;
  };
  addressId: string;
  status: ListingStatus;
  publishedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  version: number; // For optimistic concurrency
}

export interface Address {
  id: string;
  city: string;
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
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  payload?: Record<string, any>;
  timestamp: Date;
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
  ownerType?: 'owner' | 'agent'; // Elanın sahibi (owner) or Mən vasitəçiyəm (agent)
  address: Omit<Address, 'id' | 'listingId'>;
}

export interface UpdateListingDto {
  title?: string;
  description?: string;
  price?: number;
  listingType?: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent'; // Elanın sahibi (owner) or Mən vasitəçiyəm (agent)
  address?: Partial<Omit<Address, 'id' | 'listingId'>>;
}

export interface ListingResponse extends Listing {
  address: Address;
  media: Media[];
  promotions?: Promotion[];
  owner?: Customer;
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
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  region?: string;
  country?: string;
  search?: string;
  ownerId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'price' | 'createdAt' | 'publishedAt';
  sortOrder?: 'asc' | 'desc';
}

// Auth types
export interface OtpRequestDto {
  mobileNumber: string;
}

export interface OtpVerifyDto {
  mobileNumber: string;
  code: string;
  userType?: 'owner' | 'agent';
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
export const PermissionKeys = {
  CONTENT_READER: 'content_reader',
  CONTENT_EDITOR: 'content_editor',
  APPROVER: 'approver',
  CREATOR: 'creator',
  PAYMENT_MANAGER: 'payment_manager',
  SUPER_ADMIN: 'super_admin',
} as const;

export type PermissionKey = typeof PermissionKeys[keyof typeof PermissionKeys];

