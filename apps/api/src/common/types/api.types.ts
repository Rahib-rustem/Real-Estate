/**
 * Core API types - used across controllers, services, and DTOs.
 * Professional typing approach: branded types, strict interfaces, no `any`.
 */

/** Branded UUID for type safety - prevents mixing entity IDs */
export type BrandedUUID<T extends string> = string & { readonly __brand: T };

export type EntityId = BrandedUUID<'EntityId'>;
export type ListingId = BrandedUUID<'ListingId'>;
export type MediaId = BrandedUUID<'MediaId'>;
export type CustomerId = BrandedUUID<'CustomerId'>;
export type AgencyId = BrandedUUID<'AgencyId'>;

/** Helper to assert a string is a valid entity ID (runtime validation can be added) */
export function asEntityId(id: string): EntityId {
  return id as EntityId;
}

/** Standard paginated response - used by list endpoints */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

/** Pagination input for services */
export interface PaginationParams {
  page?: number;
  limit?: number;
  skip?: number;
}

/** Cursor-based pagination result */
export interface CursorPaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

/** Standard success response shape */
export interface ApiSuccessResponse<T = void> {
  success: true;
  data?: T;
}

/** Standard error response shape (for exception filters) */
export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
  timestamp: string;
  path: string;
  [key: string]: unknown;
}

/** Query params parsed from string (e.g. ?page=1&limit=10) */
export interface PaginationQueryParams {
  page?: string;
  limit?: string;
}

/** Generic filter base - extend for domain-specific filters */
export interface BaseFilter {
  /** Fields to sort by */
  sortBy?: string;
  /** Sort direction */
  sortOrder?: 'ASC' | 'DESC';
}

/** Request context - available in guards/decorators */
export interface RequestContext {
  requestId?: string;
  ip?: string;
  userAgent?: string;
}

/** Authenticated user shape - used when CurrentUser returns Customer | AdminUser */
export interface AuthenticatedUser {
  id: string;
  tier?: string;
  [key: string]: unknown;
}
