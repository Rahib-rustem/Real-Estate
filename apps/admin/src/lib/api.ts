import axios, { AxiosRequestConfig } from 'axios';
import { ListingResponse, ListingStatus, AuditLog, AuthResponse, User, Agency, CreateListingDto, UpdateListingDto, ListingFilters, PaginatedResponse } from '@apartments/shared';
import { logApiEvent, trackAdminAction } from '../utils/observability';

// Re-export types that are used by components
export type { User } from '@apartments/shared';

// Notification types
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
  metadata?: Record<string, any>;
}

// Notification API functions
export async function getNotifications(options?: {
  limit?: number;
  offset?: number;
  read?: boolean;
  category?: string;
  type?: string;
  metadataSource?: string;
}): Promise<{ notifications: Notification[]; total: number }> {
  const params = new URLSearchParams();
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.offset) params.append('offset', options.offset.toString());
  if (options?.read !== undefined) params.append('read', options.read.toString());
  if (options?.category) params.append('category', options.category);
  if (options?.type) params.append('type', options.type);
  if (options?.metadataSource) params.append('metadataSource', options.metadataSource);
  
  const queryString = params.toString();
  const url = `/admin/notifications${queryString ? `?${queryString}` : ''}`;
  const response = await cachedGet<{ notifications: Notification[]; total: number }>(url, undefined, {
    requestGroup: '/admin/notifications',
    ttlMs: 5000,
  });
  // API returns { notifications: [...], total: ... }
  return {
    notifications: response.data.notifications || [],
    total: response.data.total || 0,
  };
}

export async function getNotification(id: string): Promise<Notification | null> {
  try {
    const response = await api.get<Notification>(`/admin/notifications/${id}`);
    return response.data;
  } catch {
    return null;
  }
}

export async function markNotificationAsRead(id: string): Promise<void> {
  await api.put(`/admin/notifications/${id}/read`);
  invalidateCache('/admin/notifications');
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await api.put('/admin/notifications/read-all');
  invalidateCache('/admin/notifications');
}

export async function deleteNotification(id: string): Promise<void> {
  await api.delete(`/admin/notifications/${id}`);
  invalidateCache('/admin/notifications');
}

export async function getUnreadNotificationCount(categories?: string[]): Promise<number> {
  const params: Record<string, string> = {};
  if (categories && categories.length > 0) {
    params.categories = categories.join(',');
  }
  const response = await cachedGet<{ count: number }>(
    '/admin/notifications/unread-count',
    { params },
    { ttlMs: 5000 },
  );
  return response.data.count;
}

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds - increased for slow API responses
});

const requestCache = new Map<string, { timestamp: number; response: any }>();
const requestGroups = new Map<string, AbortController>();
const DEFAULT_CACHE_TTL = 30000;

// Function to invalidate cache for a specific URL or pattern
export function invalidateCache(urlPattern?: string) {
  if (!urlPattern) {
    // Clear all cache
    requestCache.clear();
    return;
  }
  // Clear cache entries that match the pattern
  for (const key of requestCache.keys()) {
    if (key.includes(urlPattern)) {
      requestCache.delete(key);
    }
  }
}

function stableStringify(value: any): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  if (value instanceof URLSearchParams) {
    return value.toString();
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${key}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return String(value);
}

function buildCacheKey(url: string, config?: AxiosRequestConfig) {
  const params = config?.params ? stableStringify(config.params) : '';
  return params ? `${url}?${params}` : url;
}

export async function cachedGet<T>(
  url: string,
  config?: AxiosRequestConfig,
  options?: { cacheKey?: string; ttlMs?: number; requestGroup?: string }
): Promise<{ data: T }> {
  const cacheKey = options?.cacheKey ?? buildCacheKey(url, config);
  const ttl = options?.ttlMs ?? DEFAULT_CACHE_TTL;
  const now = Date.now();
  const cached = requestCache.get(cacheKey);
  if (cached && now - cached.timestamp < ttl) {
    return cached.response as { data: T };
  }

  let controller: AbortController | null = null;
  let signal = config?.signal;
  const groupKey = options?.requestGroup ?? url;
  if (!signal) {
    const existing = requestGroups.get(groupKey);
    if (existing) existing.abort();
    controller = new AbortController();
    requestGroups.set(groupKey, controller);
    signal = controller.signal;
  }

  try {
    const response = await api.get<T>(url, { ...config, signal });
    requestCache.set(cacheKey, { timestamp: Date.now(), response });
    return response;
  } finally {
    if (controller) {
      const current = requestGroups.get(groupKey);
      if (current === controller) {
        requestGroups.delete(groupKey);
      }
    }
  }
}

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  (config as any).metadata = { start: Date.now() };
  logApiEvent({ phase: 'request', method: config.method, url: config.url });
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => {
    const start = (response.config as any).metadata?.start as number | undefined;
    const durationMs = start ? Date.now() - start : undefined;
    logApiEvent({
      phase: 'response',
      method: response.config.method,
      url: response.config.url,
      status: response.status,
      durationMs,
    });

    const method = response.config.method?.toLowerCase();
    if (method && method !== 'get' && method !== 'head') {
      trackAdminAction({
        type: 'mutation',
        method: method.toUpperCase(),
        url: response.config.url || '',
        status: response.status,
      });
      requestCache.clear();
    }
    return response;
  },
  (error) => {
    const config = error.config || {};
    const start = (config as any).metadata?.start as number | undefined;
    const durationMs = start ? Date.now() - start : undefined;
    logApiEvent({
      phase: 'error',
      method: config.method,
      url: config.url,
      status: error.response?.status,
      durationMs,
    });

    if (error.response?.status === 401) {
      // Only redirect if we're not already on the login page
      // This prevents redirect loops
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Admin Auth endpoints
export async function adminRegister(data: {
  mobileNumber: string;
  password: string;
  firstName?: string;
  lastName?: string;
}): Promise<AuthResponse> {
  const response = await api.post('/auth/admin/register', data);
  return response.data;
}

export async function checkAdminExists(): Promise<{ exists: boolean }> {
  // We can check by trying to register - if it fails with "already exists" error
  // Or create a separate endpoint. For now, we'll just let the registration handle it.
  // In a real app, you might want a dedicated endpoint
  return { exists: false };
}

export async function adminLogin(mobileNumber: string, password: string): Promise<AuthResponse> {
  const response = await api.post('/auth/admin/login', { mobileNumber, password });
  return response.data;
}

export async function forgotPassword(mobileNumber: string): Promise<{ message: string; resetCode?: string }> {
  const response = await api.post('/auth/admin/forgot-password', { mobileNumber });
  return response.data;
}

export async function resetPassword(mobileNumber: string, code: string, newPassword: string): Promise<{ message: string }> {
  const response = await api.post('/auth/admin/reset-password', {
    mobileNumber,
    code,
    newPassword,
  });
  return response.data;
}

// Entity media (agency/residential logos) - import from URL or upload file
export async function importImageFromUrl(url: string): Promise<{ url: string; mediaId: string }> {
  const response = await api.post<{ url: string; mediaId: string }>('/media/entity/import-from-url', { url });
  return response.data;
}

export async function uploadEntityImage(file: File): Promise<{ url: string; mediaId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post<{ url: string; mediaId: string }>('/media/entity/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  const response = await api.post('/auth/admin/change-password', {
    currentPassword,
    newPassword,
  });
  return response.data;
}

export async function checkIsAdmin(): Promise<{ isAdmin: boolean }> {
  const response = await cachedGet<{ isAdmin: boolean }>('/admin/me/is-admin');
  return response.data;
}

export async function checkIsSuperAdmin(): Promise<{ isSuperAdmin: boolean }> {
  const response = await cachedGet<{ isSuperAdmin: boolean }>('/admin/me/is-super-admin');
  return response.data;
}

export async function getAllUsers(filters?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<User>> {
  const response = await cachedGet<PaginatedResponse<User>>('/admin/public-users', { params: filters });
  return response.data;
}

export async function updatePublicUser(
  userId: string,
  updateData: { profileData?: { firstName?: string; lastName?: string; email?: string }; userType?: 'owner' | 'agent'; isVerified?: boolean },
): Promise<User> {
  const response = await api.put(`/admin/public-users/${userId}`, updateData);
  invalidateCache('/admin/public-users');
  return response.data;
}

export async function deletePublicUser(userId: string): Promise<void> {
  await api.delete(`/admin/public-users/${userId}`);
  invalidateCache('/admin/public-users');
}

export async function bulkDeleteUsers(ids: string[]): Promise<{ deleted: number }> {
  const response = await api.post('/admin/public-users/bulk-delete', { ids });
  invalidateCache('/admin/public-users');
  return response.data;
}

export async function getCurrentUser(): Promise<User> {
  const response = await cachedGet<User>('/users/me');
  return response.data;
}

export async function getModerationQueue(
  status?: ListingStatus,
  page?: number,
  limit?: number,
): Promise<PaginatedResponse<ListingResponse>> {
  const params: any = {};
  if (status) params.status = status;
  if (page) params.page = page;
  if (limit) params.limit = limit;
  const response = await cachedGet<PaginatedResponse<ListingResponse>>('/admin/moderation-queue', { params });
  return response.data;
}

export async function getPendingListingsCount(): Promise<number> {
  try {
    const response = await cachedGet<{ count: number }>('/admin/moderation-queue/pending-count');
    return response.data?.count ?? 0;
  } catch (error) {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      console.error('Error fetching pending listings count:', error);
    }
    return 0;
  }
}

export async function approveListing(
  id: string,
  comment?: string,
): Promise<ListingResponse> {
  const response = await api.post(`/admin/listings/${id}/approve`, { comment });
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
  invalidateCache('/admin/moderation-stats');
  invalidateCache('/admin/moderation-queue/pending-count');
  return response.data;
}

export async function rejectListing(
  id: string,
  reason: string,
): Promise<ListingResponse> {
  const response = await api.post(`/admin/listings/${id}/reject`, { reason });
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
  invalidateCache('/admin/moderation-stats');
  invalidateCache('/admin/moderation-queue/pending-count');
  return response.data;
}

// Validation and moderation stats
export interface ValidationHistoryItem {
  id: string;
  listingId: string;
  validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check';
  isValid: boolean;
  severity: 'critical' | 'warning' | null;
  errors: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'critical' | 'warning';
  }>;
  warnings: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'warning';
  }>;
  validatedAt: string;
}

export interface ModerationStats {
  pending: number;
  approved_today: number;
  rejected_today: number;
  auto_approved_percentage: number;
  avg_validation_score: number;
  flagged_for_review: number;
}

export interface UserTierStats {
  tiers: {
    new: number;
    verified: number;
    premium: number;
    agent: number;
  };
  avg_listings_per_tier: {
    new: number;
    verified: number;
    premium: number;
    agent: number;
  };
  approval_rates: {
    new: number;
    verified: number;
    premium: number;
    agent: number;
  };
}

export interface RevenueStats {
  total_revenue: number;
  revenue_by_type: {
    premium_placement: number;
    highlight: number;
    urgent: number;
  };
  transactions_count: number;
  avg_transaction_value: number;
}

export async function getValidationHistory(
  listingId: string,
): Promise<{ data: ValidationHistoryItem[] }> {
  const response = await cachedGet<{ data: ValidationHistoryItem[] }>(`/admin/listings/${listingId}/validation-history`);
  return response.data;
}

export async function getModerationStats(): Promise<ModerationStats> {
  const response = await cachedGet<ModerationStats>('/admin/moderation-stats');
  return response.data;
}

export async function getUserTierStats(): Promise<UserTierStats> {
  const response = await cachedGet<UserTierStats>('/admin/user-tier-stats');
  return response.data;
}

export async function getRevenueStats(
  startDate?: string,
  endDate?: string,
): Promise<RevenueStats> {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await cachedGet<RevenueStats>('/admin/revenue-stats', { params });
  return response.data;
}

export async function upgradeUserTier(
  userId: string,
  tier: 'new' | 'verified' | 'premium' | 'agent',
): Promise<{ success: boolean; message: string }> {
  const response = await api.post(`/admin/users/${userId}/upgrade-tier`, { tier });
  return response.data;
}

/**
 * Trust user for auto-moderation (bina.az style)
 * When trusted, user's listings will be auto-approved after validation
 */
export async function trustUser(userId: string): Promise<{
  success: boolean;
  message: string;
  user: User;
}> {
  const response = await api.post(`/admin/users/${userId}/trust`);
  invalidateCache('/admin/public-users');
  return response.data;
}

/**
 * Remove user trust for auto-moderation
 * User's listings will require manual admin approval
 */
export async function untrustUser(userId: string): Promise<{
  success: boolean;
  message: string;
  user: User;
}> {
  const response = await api.post(`/admin/users/${userId}/untrust`);
  invalidateCache('/admin/public-users');
  return response.data;
}

/**
 * Get user trust status
 */
export async function getUserTrustStatus(userId: string): Promise<{
  isTrusted: boolean;
  trustedAt?: Date;
  trustedByAdminId?: string;
}> {
  const response = await api.get(`/admin/users/${userId}/trust-status`);
  return response.data;
}

export async function getAuditLogs(
  entityType?: string,
  entityId?: string,
  limit?: number,
  page?: number,
): Promise<{
  data: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  // Skip cache for audit logs - data changes frequently and cache can mask API failures
  const response = await api.get<{
    data: AuditLog[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/audit-logs', {
    params: { entityType, entityId, limit, page },
  });
  return response.data;
}

// Agency endpoints
export interface CreateAgencyDto {
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
}

export interface UpdateAgencyDto {
  name?: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive?: boolean;
}

export async function getAgencies(includeInactive?: boolean): Promise<Agency[]> {
  const response = await cachedGet<Agency[]>('/admin/agencies', {
    params: includeInactive ? { includeInactive: 'true' } : {},
  });
  return response.data;
}

export async function getAgency(id: string): Promise<Agency> {
  const response = await cachedGet<Agency>(`/admin/agencies/${id}`);
  return response.data;
}

export async function createAgency(data: CreateAgencyDto): Promise<Agency> {
  const response = await api.post('/admin/agencies', data);
  return response.data;
}

export async function updateAgency(id: string, data: UpdateAgencyDto): Promise<Agency> {
  const response = await api.put(`/admin/agencies/${id}`, data);
  return response.data;
}

export async function deleteAgency(id: string): Promise<void> {
  await api.delete(`/admin/agencies/${id}`);
}

export async function addAgencyMember(agencyId: string, customerId: string): Promise<any> {
  const response = await api.post(`/admin/agencies/${agencyId}/members/${customerId}`);
  return response.data;
}

export async function removeAgencyMember(agencyId: string, customerId: string): Promise<void> {
  await api.delete(`/admin/agencies/${agencyId}/members/${customerId}`);
}

export async function getAgencyMembers(agencyId: string): Promise<any[]> {
  const response = await cachedGet<any[]>(`/admin/agencies/${agencyId}/members`);
  return response.data;
}

export async function getAvailableAgents(): Promise<User[]> {
  const response = await cachedGet<User[]>('/admin/agencies/agents/available');
  return response.data;
}

// Search agent by mobile number
export async function searchAgent(mobileNumber: string): Promise<User | null> {
  const response = await cachedGet<User | null>('/admin/agencies/agents/search', {
    params: { mobileNumber },
  });
  return response.data;
}

// Send join request to agent
export async function sendJoinRequest(agencyId: string, customerId: string, message?: string): Promise<any> {
  const response = await api.post(`/admin/agencies/${agencyId}/join-requests`, {
    customerId,
    message,
  });
  invalidateCache('/admin/agencies');
  return response.data;
}

// Get pending join requests for an agency
export async function getAgencyPendingRequests(agencyId: string): Promise<any[]> {
  const response = await cachedGet<any[]>(`/admin/agencies/${agencyId}/join-requests/pending`);
  return response.data;
}

// Business Applications Management
export interface BusinessApplication {
  id: string;
  userId?: string;
  user?: User;
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: 'agency' | 'residential_complex';
  companyName: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  applicantNote?: string;
  applicantNoteAt?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export async function getBusinessApplications(status?: string): Promise<BusinessApplication[]> {
  const params = status ? { status } : {};
  const response = await api.get('/admin/business-applications', { params });
  return response.data;
}

export async function getBusinessApplication(id: string): Promise<BusinessApplication> {
  const response = await api.get(`/admin/business-applications/${id}`);
  return response.data;
}

export async function getBusinessApplicationsPendingCount(): Promise<number> {
  const response = await api.get('/admin/business-applications/pending-count');
  return response.data.count;
}

export async function getSupportTicketsPendingCount(): Promise<number> {
  try {
    const stats = await cachedGet<TicketStatistics>('/admin/support-tickets/statistics');
    return (stats.data?.open ?? 0) + (stats.data?.inProgress ?? 0);
  } catch {
    return 0;
  }
}

export async function getPendingUserPackagesCount(): Promise<number> {
  try {
    const response = await cachedGet<{ count: number }>('/admin/packages/user-packages/pending-count');
    return response.data?.count ?? 0;
  } catch {
    return 0;
  }
}

export async function approveBusinessApplication(id: string, adminNotes?: string): Promise<BusinessApplication> {
  const response = await api.patch(`/admin/business-applications/${id}/approve`, { adminNotes });
  invalidateCache('/admin/business-applications');
  return response.data;
}

export async function rejectBusinessApplication(id: string, rejectReason: string): Promise<BusinessApplication> {
  const response = await api.patch(`/admin/business-applications/${id}/reject`, { rejectReason });
  invalidateCache('/admin/business-applications');
  return response.data;
}

export async function sendNoteToApplicant(id: string, note: string): Promise<BusinessApplication> {
  const response = await api.patch(`/admin/business-applications/${id}/note`, { note });
  invalidateCache('/admin/business-applications');
  return response.data;
}

export async function linkApplicationToEntity(applicationId: string, entityId: string): Promise<BusinessApplication> {
  const response = await api.post(`/admin/business-applications/${applicationId}/link-entity`, { entityId });
  invalidateCache('/admin/business-applications');
  return response.data;
}

export async function getUnlinkedApplications(signal?: AbortSignal): Promise<BusinessApplication[]> {
  const response = await api.get('/admin/business-applications/unlinked', { signal });
  return response.data;
}

export type EntityStatus = 'draft' | 'pending_review' | 'active' | 'inactive' | 'suspended';

export async function setEntityStatus(
  entityType: 'agency' | 'residential_complex',
  entityId: string,
  status: EntityStatus,
): Promise<void> {
  await api.patch(`/admin/business-applications/entity/${entityType}/${entityId}/status`, { status });
}

// Role & Permission Management
export interface CreateRoleDto {
  name: string;
  description: string;
  permissionIds: string[];
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: Permission[];
}

export interface Permission {
  id: string;
  key: string;
  description?: string;
}

export interface AdminUserWithRole {
  id: string;
  mobileNumber: string;
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    avatarUrl?: string;
  };
  isActive: boolean;
  role: Role | null;
  createdAt: string;
  updatedAt: string;
}

export async function getAllRoles(useCache = true, sortFirstByName?: string): Promise<Role[]> {
  const params = sortFirstByName ? { sortFirstByName } : {};
  
  if (!useCache) {
    // Direct API call without cache
    const response = await api.get<Role[]>('/admin/roles', { params });
    return response.data;
  }
  const response = await cachedGet<Role[]>('/admin/roles', { params });
  return response.data;
}

export async function getAllPermissions(): Promise<Permission[]> {
  const response = await cachedGet<Permission[]>('/admin/permissions');
  return response.data;
}

export async function createPermission(key: string, description?: string): Promise<Permission> {
  const response = await api.post('/admin/permissions', { key, description });
  invalidateCache('/admin/permissions');
  return response.data;
}

export async function createPermissions(keys: string[]): Promise<Permission[]> {
  const response = await api.post('/admin/permissions/batch', { keys });
  invalidateCache('/admin/permissions');
  return response.data;
}

export async function createRole(data: CreateRoleDto): Promise<Role> {
  const response = await api.post('/admin/roles', data);
  // Invalidate roles cache after creating a role
  invalidateCache('/admin/roles');
  return response.data;
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]): Promise<Role> {
  const response = await api.put(`/admin/roles/${roleId}/permissions`, { permissionIds });
  // Invalidate roles cache after updating role permissions
  invalidateCache('/admin/roles');
  return response.data;
}

export async function getRoleWithPermissions(roleId: string): Promise<Role> {
  const response = await cachedGet<Role>(`/admin/roles/${roleId}`);
  return response.data;
}

export async function deleteRole(roleId: string): Promise<void> {
  await api.delete(`/admin/roles/${roleId}`);
  // Invalidate roles cache after deleting a role
  invalidateCache('/admin/roles');
}

export async function getAllAdminUsersWithRoles(): Promise<AdminUserWithRole[]> {
  const response = await cachedGet<AdminUserWithRole[]>('/admin/admin-users');
  return response.data;
}

export async function getAdminUserWithRole(adminUserId: string): Promise<AdminUserWithRole> {
  // Try to get own permissions first (doesn't require admin_users.manage)
  // IMPORTANT: Don't cache permissions - always fetch fresh to avoid stale data on page refresh
  try {
    const response = await api.get('/admin/me/permissions');
    return response.data;
  } catch (error: any) {
    // Fallback to the admin-users endpoint if me/permissions doesn't work
    // This requires admin_users.manage permission
    // Don't cache this either - always fetch fresh
    const response = await api.get(`/admin/admin-users/${adminUserId}`);
    return response.data;
  }
}

export interface CreateAdminUserWithRoleDto {
  mobileNumber: string;
  password: string;
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  roleId: string;
}

export async function createAdminUserWithRole(data: CreateAdminUserWithRoleDto): Promise<any> {
  const response = await api.post('/admin/admin-users/with-role', data);
  invalidateCache('/admin/admin-users');
  return response.data;
}

export async function updateAdminUser(
  adminUserId: string,
  data: {
    profileData?: { firstName?: string; lastName?: string; email?: string };
    password?: string;
    isActive?: boolean;
  },
): Promise<AdminUserWithRole> {
  const response = await api.put(`/admin/admin-users/${adminUserId}`, data);
  invalidateCache('/admin/admin-users');
  return response.data;
}

export async function deleteAdminUser(adminUserId: string): Promise<void> {
  await api.delete(`/admin/admin-users/${adminUserId}`);
  invalidateCache('/admin/admin-users');
}

export async function assignRoleToAdminUser(adminUserId: string, roleId: string | null): Promise<any> {
  const response = await api.post(`/admin/admin-users/${adminUserId}/assign-role`, { roleId: roleId || null });
  invalidateCache('/admin/admin-users');
  return response.data;
}


export interface Statistics {
  listings: {
    total: number;
    pending: number;
    approved: number;
    published: number;
    rejected: number;
    draft: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  agencies: {
    total: number;
  };
  users: {
    total: number;
    verified: number;
    unverified: number;
    byVerification: Array<{ name: string; value: number; color: string }>;
  };
  adminUsers: {
    total: number;
    active: number;
    inactive: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  roles: {
    total: number;
    withPermissions: number;
  };
  auditLogs: {
    recent30Days: number;
    byAction: Array<{ name: string; value: number }>;
  };
  businessApplications?: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  residentialComplexes?: {
    total: number;
  };
  supportTickets?: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
    byStatus: Array<{ name: string; value: number; color: string }>;
  };
  transactions?: {
    total: number;
    completed: number;
    totalRevenue: number;
  };
  newsletterSubscribers?: {
    total: number;
  };
  packages?: {
    activeSubscriptions: number;
    pendingSubscriptions: number;
  };
  promotions?: {
    active: number;
  };
  trials?: {
    total: number;
    active: number;
    expired: number;
    converted: number;
  };
  locations?: {
    cities: number;
    districts: number;
  };
}

export async function getStatistics(startDate?: string, endDate?: string): Promise<Statistics> {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await cachedGet<Statistics>('/admin/statistics', { params });
  return response.data;
}

// Advanced Analytics Interfaces
export interface TrendData {
  date: string;
  value: number;
  previousValue?: number;
}

export interface ComparisonData {
  current: number;
  previous: number;
  change: number;
  changePercent: number;
}

export interface AdvancedStatistics {
  listings: {
    trends: TrendData[];
    comparison: ComparisonData;
    popularListings: Array<{ id: string; title: string; views: number; clicks: number }>;
  };
  users: {
    trends: TrendData[];
    comparison: ComparisonData;
    engagement: {
      activeUsers: number;
      newUsers: number;
      returningUsers: number;
    };
  };
  financial: {
    revenue: TrendData[];
    transactions: TrendData[];
    comparison: ComparisonData;
    paymentMethods: Array<{ method: string; count: number; amount: number }>;
  };
}

export async function getAdvancedStatistics(startDate: string, endDate: string): Promise<AdvancedStatistics> {
  const response = await cachedGet<AdvancedStatistics>('/admin/statistics/advanced', {
    params: { startDate, endDate },
  });
  return response.data;
}

// Export functions
export async function exportStatistics(format: 'csv' | 'pdf', startDate?: string, endDate?: string): Promise<Blob> {
  const params: any = { format };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await cachedGet<Blob>('/admin/statistics/export', {
    params,
    responseType: 'blob',
  } as any);
  return response.data;
}

// Locations API functions
export interface City {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface District {
  id: string;
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Township {
  id: string;
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export async function getAllCities(): Promise<City[]> {
  const response = await cachedGet<City[]>('/locations/cities');
  return response.data;
}

export async function getCityById(cityId: string): Promise<City> {
  const response = await cachedGet<City>(`/locations/cities/${cityId}`);
  return response.data;
}

export async function createCity(data: { name: string; latitude?: number; longitude?: number }): Promise<City> {
  const response = await api.post('/locations/admin/cities', data);
  invalidateCache('/locations');
  return response.data;
}

export async function updateCity(cityId: string, data: { name?: string; latitude?: number; longitude?: number }): Promise<City> {
  const response = await api.put(`/locations/admin/cities/${cityId}`, data);
  invalidateCache('/locations');
  return response.data;
}

export async function deleteCity(cityId: string): Promise<void> {
  await api.delete(`/locations/admin/cities/${cityId}`);
  invalidateCache('/locations');
}

export async function getAllDistricts(): Promise<District[]> {
  const response = await cachedGet<District[]>('/locations/districts');
  return response.data;
}

export async function getDistrictsByCity(cityId: string): Promise<District[]> {
  const response = await cachedGet<District[]>(`/locations/cities/${cityId}/districts`);
  return response.data;
}

export async function getDistrictById(districtId: string): Promise<District> {
  const response = await cachedGet<District>(`/locations/districts/${districtId}`);
  return response.data;
}

export async function createDistrict(data: { cityId: string; name: string; latitude?: number; longitude?: number }): Promise<District> {
  const response = await api.post('/locations/admin/districts', data);
  return response.data;
}

export async function updateDistrict(districtId: string, data: { name?: string; latitude?: number; longitude?: number }): Promise<District> {
  const response = await api.put(`/locations/admin/districts/${districtId}`, data);
  return response.data;
}

export async function deleteDistrict(districtId: string): Promise<void> {
  await api.delete(`/locations/admin/districts/${districtId}`);
}

export async function getTownshipsByDistrict(districtId: string): Promise<Township[]> {
  const response = await cachedGet<Township[]>(`/locations/districts/${districtId}/townships`);
  return response.data;
}

export async function getAllTownships(): Promise<Township[]> {
  const response = await cachedGet<Township[]>('/locations/townships');
  return response.data;
}

export async function getTownshipsByCity(cityId: string): Promise<Township[]> {
  const response = await cachedGet<Township[]>(`/locations/cities/${cityId}/townships`);
  return response.data;
}

export async function createTownship(data: { cityId?: string; districtId?: string; name: string; latitude?: number; longitude?: number }): Promise<Township> {
  const response = await api.post('/locations/admin/townships', data);
  invalidateCache('/locations');
  return response.data;
}

export async function updateTownship(townshipId: string, data: { name?: string; latitude?: number; longitude?: number; cityId?: string; districtId?: string }): Promise<Township> {
  const response = await api.put(`/locations/admin/townships/${townshipId}`, data);
  invalidateCache('/locations');
  return response.data;
}

export async function deleteTownship(townshipId: string): Promise<void> {
  await api.delete(`/locations/admin/townships/${townshipId}`);
  invalidateCache('/locations');
}

// Listings endpoints
export async function getAllListings(filters?: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
  const response = await cachedGet<PaginatedResponse<ListingResponse>>('/listings', { params: filters });
  return response.data;
}

export async function getListingById(id: string): Promise<ListingResponse> {
  const response = await cachedGet<ListingResponse>(`/listings/${id}`);
  return response.data;
}

export async function createListing(data: CreateListingDto): Promise<ListingResponse> {
  const response = await api.post('/listings', data);
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
  return response.data;
}

export async function updateListing(id: string, data: UpdateListingDto): Promise<ListingResponse> {
  const response = await api.put(`/listings/${id}`, data);
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
  return response.data;
}

export async function deleteListing(id: string): Promise<void> {
  await api.delete(`/listings/${id}`);
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
}

export async function bulkDeleteListings(ids: string[]): Promise<{ deleted: number }> {
  const response = await api.post('/admin/listings/bulk-delete', { ids });
  invalidateCache('/listings');
  invalidateCache('/admin/moderation-queue');
  return response.data;
}

// Transactions Management
export interface Transaction {
  id: string;
  customerId: string;
  listingId?: string;
  promotionId?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  stripePaymentIntentId: string;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  listing?: ListingResponse;
}

export interface Refund {
  id: string;
  transactionId: string;
  amount: number;
  reason: string;
  notes?: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  initiatedById: string;
  stripeRefundId?: string;
  failureReason?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
  transaction?: Transaction;
  initiatedBy?: AdminUserWithRole;
}

export interface TransactionDispute {
  id: string;
  transactionId: string;
  customerId: string;
  reason: string;
  description: string;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'REJECTED';
  assignedToId?: string;
  adminNotes?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedById?: string;
  createdAt: string;
  updatedAt: string;
  transaction?: Transaction;
  customer?: User;
  assignedTo?: AdminUserWithRole;
  resolvedBy?: AdminUserWithRole;
}

export interface TransactionAnalytics {
  totalTransactions: number;
  totalRevenue: number;
  totalRefunded: number;
  netRevenue: number;
  averageTransactionValue: number;
  statusBreakdown: Record<string, number>;
  successRate: string;
}

export async function getAllTransactions(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: number;
  maxAmount?: number;
  customerId?: string;
  search?: string;
}): Promise<{ data: Transaction[]; total: number; page: number; limit: number; totalPages: number }> {
  const response = await cachedGet<{ data: Transaction[]; total: number; page: number; limit: number; totalPages: number }>('/admin/transactions', { params: filters });
  return response.data;
}

export async function getTransactionAnalytics(
  startDate: string,
  endDate: string,
): Promise<TransactionAnalytics> {
  const response = await cachedGet<TransactionAnalytics>('/admin/transactions/analytics', {
    params: { startDate, endDate },
  });
  return response.data;
}

export async function getFailedTransactions(
  page?: number,
  limit?: number,
): Promise<{ data: Transaction[]; total: number; page: number; limit: number; totalPages: number }> {
  const response = await cachedGet<{ data: Transaction[]; total: number; page: number; limit: number; totalPages: number }>('/admin/transactions/failed', {
    params: { page, limit },
  });
  return response.data;
}

export async function processRefund(
  transactionId: string,
  refundData: {
    amount: number;
    reason: string;
    notes?: string;
  },
): Promise<Refund> {
  const response = await api.post(`/admin/transactions/${transactionId}/refund`, refundData);
  invalidateCache('/admin/transactions');
  return response.data;
}

export async function getAllRefunds(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
}): Promise<{ data: Refund[]; total: number; page: number; limit: number; totalPages: number }> {
  const response = await cachedGet<{ data: Refund[]; total: number; page: number; limit: number; totalPages: number }>('/admin/transactions/refunds', { params: filters });
  return response.data;
}

export async function getAllDisputes(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  assignedToId?: string;
}): Promise<{
  data: TransactionDispute[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: TransactionDispute[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/transactions/disputes', { params: filters });
  return response.data;
}

export async function getDisputeStatistics(): Promise<{
  total: number;
  open: number;
  investigating: number;
  resolved: number;
  rejected: number;
}> {
  const response = await cachedGet<{
    total: number;
    open: number;
    investigating: number;
    resolved: number;
    rejected: number;
  }>('/admin/transactions/disputes/stats');
  return response.data;
}

export async function createDispute(disputeData: {
  transactionId: string;
  customerId: string;
  reason: string;
  description: string;
}): Promise<TransactionDispute> {
  const response = await api.post('/admin/transactions/disputes', disputeData);
  invalidateCache('/admin/transactions');
  return response.data;
}

export async function assignDispute(disputeId: string): Promise<TransactionDispute> {
  const response = await api.patch(`/admin/transactions/disputes/${disputeId}/assign`, {});
  invalidateCache('/admin/transactions');
  return response.data;
}

export async function updateDisputeNotes(
  disputeId: string,
  adminNotes: string,
): Promise<TransactionDispute> {
  const response = await api.patch(`/admin/transactions/disputes/${disputeId}/notes`, {
    adminNotes,
  });
  invalidateCache('/admin/transactions');
  return response.data;
}

export async function resolveDispute(
  disputeId: string,
  resolution: {
    status: 'RESOLVED' | 'REJECTED';
    resolutionNotes: string;
    issueRefund?: boolean;
    refundAmount?: number;
  },
): Promise<TransactionDispute> {
  const response = await api.patch(`/admin/transactions/disputes/${disputeId}/resolve`, resolution);
  invalidateCache('/admin/transactions');
  return response.data;
}

// Support Tickets Management
export interface TicketCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  customerId: string;
  categoryId: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'WAITING_CUSTOMER' | 'RESOLVED' | 'CLOSED';
  assignedToId?: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  slaDueAt?: string;
  isSlaBreached: boolean;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  category?: TicketCategory;
  assignedTo?: AdminUserWithRole;
  messages?: TicketMessage[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderType: 'CUSTOMER' | 'ADMIN' | 'SYSTEM';
  senderId?: string;
  message: string;
  attachments?: Array<{
    url: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  }>;
  isInternal: boolean;
  isRead: boolean;
  createdAt: string;
  customerSender?: User;
  adminSender?: AdminUserWithRole;
}

export interface ResponseTemplate {
  id: string;
  name: string;
  slug: string;
  content: string;
  categoryId?: string;
  createdById: string;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category?: TicketCategory;
  createdBy?: AdminUserWithRole;
}

export interface TicketStatistics {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  slaBreached: number;
  unassigned: number;
  avgResponseTimeHours: number;
}

// Tickets
export async function createTicket(ticketData: {
  subject: string;
  customerId: string;
  categoryId: string;
  priority?: string;
  initialMessage: string;
}): Promise<SupportTicket> {
  const response = await api.post('/admin/support-tickets', ticketData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function getAllTickets(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  categoryId?: string;
  assignedToId?: string;
  customerId?: string;
  search?: string;
  slaBreached?: boolean;
}): Promise<{
  data: SupportTicket[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: SupportTicket[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/support-tickets', { params: filters });
  return response.data;
}

export async function getTicketById(ticketId: string): Promise<SupportTicket> {
  const response = await cachedGet<SupportTicket>(`/admin/support-tickets/${ticketId}`);
  return response.data;
}

export async function assignTicket(ticketId: string): Promise<SupportTicket> {
  const response = await api.patch(`/admin/support-tickets/${ticketId}/assign`, {});
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function updateTicketStatus(
  ticketId: string,
  status: string,
): Promise<SupportTicket> {
  const response = await api.patch(`/admin/support-tickets/${ticketId}/status`, { status });
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function updateTicketPriority(
  ticketId: string,
  priority: string,
): Promise<SupportTicket> {
  const response = await api.patch(`/admin/support-tickets/${ticketId}/priority`, { priority });
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function getTicketStatistics(): Promise<TicketStatistics> {
  const response = await cachedGet<TicketStatistics>('/admin/support-tickets/statistics');
  return response.data;
}

// Messages
export async function addTicketMessage(
  ticketId: string,
  messageData: {
    message: string;
    attachments?: any[];
    isInternal?: boolean;
  },
): Promise<TicketMessage> {
  const response = await api.post(`/admin/support-tickets/${ticketId}/messages`, messageData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function getTicketMessages(
  ticketId: string,
  includeInternal?: boolean,
): Promise<TicketMessage[]> {
  const response = await cachedGet<TicketMessage[]>(`/admin/support-tickets/${ticketId}/messages`, {
    params: { includeInternal },
  });
  return response.data;
}

export async function markTicketMessagesAsRead(ticketId: string): Promise<void> {
  await api.patch(`/admin/support-tickets/${ticketId}/messages/mark-read`, {});
  invalidateCache('/admin/support-tickets');
}

// Categories
export async function getAllTicketCategories(): Promise<TicketCategory[]> {
  const response = await cachedGet<TicketCategory[]>('/admin/support-tickets/categories/all');
  return response.data;
}

export async function createTicketCategory(categoryData: {
  name: string;
  slug: string;
  description?: string;
  color?: string;
}): Promise<TicketCategory> {
  const response = await api.post('/admin/support-tickets/categories', categoryData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function updateTicketCategory(
  categoryId: string,
  updateData: any,
): Promise<TicketCategory> {
  const response = await api.patch(`/admin/support-tickets/categories/${categoryId}`, updateData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function deleteTicketCategory(categoryId: string): Promise<void> {
  await api.delete(`/admin/support-tickets/categories/${categoryId}`);
  invalidateCache('/admin/support-tickets');
}

export interface AdminSettingsPayload {
  general: {
    siteName: string;
    defaultLanguage: string;
    timezone: string;
    currency: string;
    supportEmail: string;
    supportPhone: string;
    officeAddress: string;
    maintenanceMode: boolean;
    allowRegistrations: boolean;
  };
  business: {
    trialEnabled: boolean;
    trialDurationDays: number;
    trialAgencyListingQuota: number;
    trialComplexListingQuota: number;
  };
  branding: {
    logo: string[];
    favicon: string[];
    loginBackground: string[];
    brandPrimary: string;
    brandAccent: string;
  };
  notifications: {
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    senderName: string;
    replyTo: string;
  };
  security: {
    enforce2fa: boolean;
    sessionTimeout: string;
    passwordMinLength: string;
    allowedIps: string;
  };
}

export async function getAdminSettings(): Promise<AdminSettingsPayload> {
  const response = await cachedGet<AdminSettingsPayload>('/admin/settings');
  return response.data;
}

export async function updateAdminSettings(payload: AdminSettingsPayload): Promise<AdminSettingsPayload> {
  const response = await api.put('/admin/settings', payload);
  invalidateCache('/admin/settings');
  return response.data;
}

export interface TaxonomyItem {
  id: string;
  type: 'amenities' | 'features';
  name: string;
  key: string;
  status: 'active' | 'inactive';
}

export async function getTaxonomyItems(type: TaxonomyItem['type']): Promise<TaxonomyItem[]> {
  const response = await cachedGet<{ items?: TaxonomyItem[] } | TaxonomyItem[]>('/admin/taxonomy/items', { params: { type } });
  return Array.isArray(response.data) ? response.data : (response.data.items || []);
}

export async function createTaxonomyItem(payload: Omit<TaxonomyItem, 'id'>): Promise<TaxonomyItem> {
  const response = await api.post('/admin/taxonomy/items', payload);
  invalidateCache('/admin/taxonomy');
  return response.data;
}

export async function updateTaxonomyItem(id: string, payload: Partial<TaxonomyItem>): Promise<TaxonomyItem> {
  const response = await api.put(`/admin/taxonomy/items/${id}`, payload);
  invalidateCache('/admin/taxonomy');
  return response.data;
}

export async function deleteTaxonomyItem(id: string): Promise<void> {
  await api.delete(`/admin/taxonomy/items/${id}`);
  invalidateCache('/admin/taxonomy');
}

// Templates
export async function getAllResponseTemplates(
  categoryId?: string,
): Promise<ResponseTemplate[]> {
  const response = await cachedGet<ResponseTemplate[]>('/admin/support-tickets/templates/all', {
    params: { categoryId },
  });
  return response.data;
}

export async function createResponseTemplate(templateData: {
  name: string;
  slug: string;
  content: string;
  categoryId?: string;
}): Promise<ResponseTemplate> {
  const response = await api.post('/admin/support-tickets/templates', templateData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function updateResponseTemplate(
  templateId: string,
  updateData: any,
): Promise<ResponseTemplate> {
  const response = await api.patch(`/admin/support-tickets/templates/${templateId}`, updateData);
  invalidateCache('/admin/support-tickets');
  return response.data;
}

export async function deleteResponseTemplate(templateId: string): Promise<void> {
  await api.delete(`/admin/support-tickets/templates/${templateId}`);
  invalidateCache('/admin/support-tickets');
}

export async function useResponseTemplate(templateId: string): Promise<ResponseTemplate> {
  const response = await api.post(`/admin/support-tickets/templates/${templateId}/use`, {});
  invalidateCache('/admin/support-tickets');
  return response.data;
}

// User Management - Activity Logs
export enum ActivityType {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  LISTING_CREATED = 'LISTING_CREATED',
  LISTING_UPDATED = 'LISTING_UPDATED',
  LISTING_DELETED = 'LISTING_DELETED',
  LISTING_APPROVED = 'LISTING_APPROVED',
  LISTING_REJECTED = 'LISTING_REJECTED',
  PROMOTION_PURCHASED = 'PROMOTION_PURCHASED',
  PROMOTION_ACTIVATED = 'PROMOTION_ACTIVATED',
  TRANSACTION_CREATED = 'TRANSACTION_CREATED',
  TRANSACTION_COMPLETED = 'TRANSACTION_COMPLETED',
  PROFILE_UPDATED = 'PROFILE_UPDATED',
  ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED',
  ACCOUNT_UNSUSPENDED = 'ACCOUNT_UNSUSPENDED',
}

export interface UserActivityLog {
  id: string;
  customerId: string;
  activityType: ActivityType;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export async function getUserActivityLogs(
  userId: string,
  filters?: {
    page?: number;
    limit?: number;
    activityType?: ActivityType;
    startDate?: string;
    endDate?: string;
  },
): Promise<{
  data: UserActivityLog[];
  total: number;
  page: number;
  limit: number;
}> {
  const response = await cachedGet<{
    data: UserActivityLog[];
    total: number;
    page: number;
    limit: number;
  }>(`/admin/users/${userId}/activity-logs`, { params: filters });
  return response.data;
}

export async function logUserActivity(
  userId: string,
  activityData: {
    activityType: ActivityType;
    description?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
  },
): Promise<UserActivityLog> {
  const response = await api.post(`/admin/users/${userId}/activity-logs`, activityData);
  return response.data;
}

// User Management - Suspensions
export enum SuspensionType {
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT',
}

export enum SuspensionReason {
  SPAM = 'SPAM',
  FRAUD = 'FRAUD',
  INAPPROPRIATE_CONTENT = 'INAPPROPRIATE_CONTENT',
  MULTIPLE_VIOLATIONS = 'MULTIPLE_VIOLATIONS',
  PAYMENT_DISPUTE = 'PAYMENT_DISPUTE',
  ABUSE = 'ABUSE',
  OTHER = 'OTHER',
}

export interface UserSuspension {
  id: string;
  customerId: string;
  suspensionType: SuspensionType;
  reason: SuspensionReason;
  reasonDetails?: string;
  startsAt?: string;
  endsAt?: string;
  suspendedById: string;
  liftedAt?: string;
  liftedById?: string;
  liftReason?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  suspendedBy?: AdminUserWithRole;
  liftedBy?: AdminUserWithRole;
}

export async function suspendUser(
  userId: string,
  suspensionData: {
    suspensionType: SuspensionType;
    reason: SuspensionReason;
    reasonDetails?: string;
    startsAt?: string;
    endsAt?: string;
  },
): Promise<UserSuspension> {
  const response = await api.post(`/admin/users/${userId}/suspend`, suspensionData);
  return response.data;
}

export async function liftSuspension(
  suspensionId: string,
  liftReason?: string,
): Promise<UserSuspension> {
  const response = await api.patch(`/admin/users/suspensions/${suspensionId}/lift`, { liftReason });
  return response.data;
}

export async function getUserSuspensions(
  userId: string,
  includeInactive?: boolean,
): Promise<UserSuspension[]> {
  const response = await cachedGet<UserSuspension[]>(`/admin/users/${userId}/suspensions`, {
    params: { includeInactive },
  });
  return response.data;
}

export async function isUserSuspended(userId: string): Promise<{ isSuspended: boolean }> {
  const response = await cachedGet<{ isSuspended: boolean }>(`/admin/users/${userId}/is-suspended`);
  return response.data;
}

// User Management - Communications
export enum CommunicationType {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH',
}

export enum CommunicationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  READ = 'READ',
}

export interface UserCommunication {
  id: string;
  customerId: string;
  type: CommunicationType;
  subject?: string;
  message: string;
  templateId?: string;
  status: CommunicationStatus;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  failureReason?: string;
  retryCount: number;
  metadata?: Record<string, any>;
  sentById: string;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  sentBy?: AdminUserWithRole;
}

export async function sendCommunication(
  userId: string,
  communicationData: {
    type: CommunicationType;
    subject?: string;
    message: string;
    templateId?: string;
    metadata?: Record<string, any>;
  },
): Promise<UserCommunication> {
  const response = await api.post(`/admin/users/${userId}/communications`, communicationData);
  return response.data;
}

export async function getUserCommunications(
  userId: string,
  filters?: {
    page?: number;
    limit?: number;
    type?: CommunicationType;
    status?: CommunicationStatus;
  },
): Promise<{
  data: UserCommunication[];
  total: number;
  page: number;
  limit: number;
}> {
  const response = await cachedGet<{
    data: UserCommunication[];
    total: number;
    page: number;
    limit: number;
  }>(`/admin/users/${userId}/communications`, { params: filters });
  return response.data;
}

export async function getCommunicationStatistics(): Promise<{
  total: number;
  sent: number;
  delivered: number;
  failed: number;
  byType: Record<string, number>;
}> {
  const response = await cachedGet<{
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    byType: Record<string, number>;
  }>('/admin/communications/statistics');
  return response.data;
}

// User Management - Statistics
export interface UserStatistics {
  totalListings: number;
  activeListings: number;
  approvedListings: number;
  rejectedListings: number;
  totalTransactions: number;
  totalRevenue: number;
  activePromotions: number;
  accountAge: string | { days: number; createdAt: string };
  lastLoginAt: string | null;
  lastActive?: string | null;
  suspensionCount: number;
  isCurrentlySuspended: boolean;
  listings?: { total: number; active: number; pending: number; rejected: number };
  transactions?: { total: number; completed: number; revenue: number };
}

export async function getUserStatistics(userId: string): Promise<UserStatistics> {
  const response = await cachedGet<UserStatistics>(`/admin/users/${userId}/statistics`);
  return response.data;
}

// Promotions Management
export interface PromotionWithListing {
  id: string;
  listingId: string;
  type: 'highlight' | 'featured' | 'top_placement';
  startAt: string;
  endAt: string;
  status: 'active' | 'expired' | 'inactive' | 'scheduled';
  paymentRef?: string;
  meta?: {
    budget?: number;
    impressions?: number;
    clicks?: number;
  };
  listing?: {
    id: string;
    title: string;
    price: number;
    ownerId: string;
    owner?: User;
  };
}

export interface PromotionAnalytics {
  totalPromotions: number;
  activePromotions: number;
  expiredPromotions: number;
  totalRevenue: number;
  byType: Record<string, { count: number; revenue: number }>;
  renewalRate: number;
}

export interface PromotionPricing {
  type: string;
  price: number;
  durationDays: number;
  name: string;
  nameAz: string;
  nameRu?: string;
  description: string;
  descriptionAz: string;
  descriptionRu?: string;
}

export async function getAllPromotions(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  type?: string;
}): Promise<{
  data: PromotionWithListing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: PromotionWithListing[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/promotions', { params: filters });
  return response.data;
}

export async function getPromotionAnalytics(): Promise<PromotionAnalytics> {
  const response = await cachedGet<PromotionAnalytics>('/admin/promotions/analytics');
  return response.data;
}

export async function getPromotionAggregateStats(params?: { startDate?: string; endDate?: string }): Promise<{
  statusCounts: Record<string, number>;
  typeCounts: Record<string, number>;
  totalImpressions: number;
  totalClicks: number;
  totalPromotions: number;
}> {
  const response = await cachedGet<{
    statusCounts: Record<string, number>;
    typeCounts: Record<string, number>;
    totalImpressions: number;
    totalClicks: number;
    totalPromotions: number;
  }>('/admin/promotions/analytics/aggregate', { params });
  return response.data;
}

export async function getPromotionPricing(): Promise<PromotionPricing[]> {
  const response = await cachedGet<PromotionPricing[]>('/admin/promotions/pricing');
  return response.data;
}

export async function updatePromotionPricing(
  type: string,
  pricing: Partial<PromotionPricing>,
): Promise<PromotionPricing> {
  const response = await api.put(`/admin/promotions/pricing/${type}`, pricing);
  invalidateCache('/admin/promotions');
  return response.data;
}

export async function deactivatePromotion(promotionId: string): Promise<void> {
  await api.delete(`/admin/promotions/${promotionId}`);
  invalidateCache('/admin/promotions');
}

export async function refundPromotion(
  promotionId: string,
  refundType: 'full' | 'partial',
  reason: string,
): Promise<{
  success: boolean;
  refund: {
    id: string;
    amount: number;
    refundType: string;
    reason: string;
    promotionType: string;
    listingId: string;
  };
  promotion: {
    id: string;
    status: string;
  };
}> {
  const response = await api.post(`/admin/promotions/${promotionId}/refund`, {
    refundType,
    reason,
  });
  invalidateCache('/admin/promotions');
  invalidateCache('/admin/balances');
  return response.data;
}

export async function extendPromotion(
  promotionId: string,
  additionalDays: number,
): Promise<PromotionWithListing> {
  const response = await api.post(`/admin/promotions/${promotionId}/extend`, {
    additionalDays,
  });
  invalidateCache('/admin/promotions');
  return response.data;
}

export async function renewPromotion(
  promotionId: string,
  durationDays: number,
): Promise<PromotionWithListing> {
  const response = await api.post(`/admin/promotions/${promotionId}/renew`, {
    durationDays,
  });
  invalidateCache('/admin/promotions');
  return response.data;
}

export async function createFreePromotion(
  listingId: string,
  type: 'highlight' | 'featured' | 'top_placement',
  durationDays: number,
): Promise<PromotionWithListing> {
  const response = await api.post('/admin/promotions/create-free', {
    listingId,
    type,
    durationDays,
  });
  invalidateCache('/admin/promotions');
  return response.data;
}

export async function bulkDeactivatePromotions(
  promotionIds: string[],
): Promise<{ deactivated: number; failed: number }> {
  const response = await api.post('/admin/promotions/bulk-deactivate', {
    promotionIds,
  });
  invalidateCache('/admin/promotions');
  return response.data;
}

export interface PromotionRefund {
  id: string;
  promotionId: string;
  amount: number;
  reason: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  promotion?: {
    id: string;
    type: string;
    listingId: string;
    listing?: {
      id: string;
      title: string;
    };
  };
  admin?: {
    id: string;
    name: string;
  };
}

export async function getPromotionRefunds(filters?: {
  page?: number;
  limit?: number;
  promotionId?: string;
  status?: string;
}): Promise<{
  data: PromotionRefund[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: PromotionRefund[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/promotions/refunds', { params: filters });
  return response.data;
}

// CMS Management
export interface CMSPage {
  id: string;
  slug: string;
  title: string; // Backend uses single title field
  titleAz?: string; // Frontend may use multi-language
  titleEn?: string;
  titleRu?: string;
  content: string; // Backend uses single content field
  contentAz?: string; // Frontend may use multi-language
  contentEn?: string;
  contentRu?: string;
  excerpt?: string;
  status: 'published' | 'draft' | 'PUBLISHED' | 'DRAFT';
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  featuredImage?: string;
  isFeatured?: boolean;
  viewCount?: number;
  views?: number; // Legacy field
  isPublished?: boolean; // Computed field
  createdById?: string;
  authorId?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface Banner {
  id: string;
  titleAz: string;
  titleEn?: string;
  titleRu?: string;
  imageUrl: string;
  linkUrl?: string;
  position: string;
  startDate?: string;
  endDate?: string;
  status: 'active' | 'inactive' | 'scheduled';
  clicks: number;
  impressions: number;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  type: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
  variables: string[];
  isActive: boolean;
  usageCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface SMSTemplate {
  id: string;
  name: string;
  type: string;
  message: string;
  variables: string[];
  isActive: boolean;
  usageCount: number;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

// CMS Pages
export async function getAllCMSPages(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}): Promise<{
  data: CMSPage[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: CMSPage[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/cms/pages', { params: filters });
  return response.data;
}

export async function getCMSPageById(id: string): Promise<CMSPage> {
  const response = await cachedGet<CMSPage>(`/admin/cms/pages/${id}`);
  return response.data;
}

export async function createCMSPage(pageData: Partial<CMSPage>): Promise<CMSPage> {
  const response = await api.post('/admin/cms/pages', pageData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function updateCMSPage(id: string, updateData: Partial<CMSPage>): Promise<CMSPage> {
  const response = await api.patch(`/admin/cms/pages/${id}`, updateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function deleteCMSPage(id: string): Promise<void> {
  await api.delete(`/admin/cms/pages/${id}`);
  invalidateCache('/admin/cms');
}

// Banners
export async function getAllBanners(filters?: {
  page?: number;
  limit?: number;
  status?: string;
  position?: string;
}): Promise<{
  data: Banner[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: Banner[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/cms/banners', { params: filters });
  return response.data;
}

export async function getBannerById(id: string): Promise<Banner> {
  const response = await cachedGet<Banner>(`/admin/cms/banners/${id}`);
  return response.data;
}

export async function createBanner(bannerData: Partial<Banner>): Promise<Banner> {
  const response = await api.post('/admin/cms/banners', bannerData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function updateBanner(id: string, updateData: Partial<Banner>): Promise<Banner> {
  const response = await api.patch(`/admin/cms/banners/${id}`, updateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function deleteBanner(id: string): Promise<void> {
  await api.delete(`/admin/cms/banners/${id}`);
  invalidateCache('/admin/cms');
}

// Email Templates
export async function getAllEmailTemplates(filters?: {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}): Promise<{
  data: EmailTemplate[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: EmailTemplate[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/cms/email-templates', { params: filters });
  return response.data;
}

export async function getEmailTemplateById(id: string): Promise<EmailTemplate> {
  const response = await cachedGet<EmailTemplate>(`/admin/cms/email-templates/${id}`);
  return response.data;
}

export async function createEmailTemplate(templateData: Partial<EmailTemplate>): Promise<EmailTemplate> {
  const response = await api.post('/admin/cms/email-templates', templateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function updateEmailTemplate(id: string, updateData: Partial<EmailTemplate>): Promise<EmailTemplate> {
  const response = await api.patch(`/admin/cms/email-templates/${id}`, updateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function deleteEmailTemplate(id: string): Promise<void> {
  await api.delete(`/admin/cms/email-templates/${id}`);
  invalidateCache('/admin/cms');
}

// SMS Templates
export async function getAllSMSTemplates(filters?: {
  page?: number;
  limit?: number;
  type?: string;
  isActive?: boolean;
}): Promise<{
  data: SMSTemplate[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const response = await cachedGet<{
    data: SMSTemplate[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>('/admin/cms/sms-templates', { params: filters });
  return response.data;
}

export async function getSMSTemplateById(id: string): Promise<SMSTemplate> {
  const response = await cachedGet<SMSTemplate>(`/admin/cms/sms-templates/${id}`);
  return response.data;
}

export async function createSMSTemplate(templateData: Partial<SMSTemplate>): Promise<SMSTemplate> {
  const response = await api.post('/admin/cms/sms-templates', templateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function updateSMSTemplate(id: string, updateData: Partial<SMSTemplate>): Promise<SMSTemplate> {
  const response = await api.patch(`/admin/cms/sms-templates/${id}`, updateData);
  invalidateCache('/admin/cms');
  return response.data;
}

export async function deleteSMSTemplate(id: string): Promise<void> {
  await api.delete(`/admin/cms/sms-templates/${id}`);
  invalidateCache('/admin/cms');
}

// Residential Complexes
export interface ApartmentType {
  bedrooms: number;
  sizeMin?: number;
  sizeMax?: number;
  priceMin?: number;
  priceMax?: number;
  imageUrl?: string;
  bathrooms?: number;
  balcony?: number;
}

export interface FinancingOption {
  available: boolean;
  downPaymentPercent?: number;
  durationMonths?: number;
  interestRate?: number;
  description?: string;
}

export interface ResidentialComplex {
  id: string;
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
  viewCount: number;
  listingCount: number;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateResidentialComplexDto {
  name: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
}

export interface UpdateResidentialComplexDto {
  name?: string;
  nameAz?: string;
  nameRu?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  developerName?: string;
  developerDescription?: string;
  developerDescriptionAz?: string;
  developerDescriptionRu?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  locationDescription?: string;
  locationDescriptionAz?: string;
  locationDescriptionRu?: string;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: ApartmentType[];
  finishType?: string;
  completionYear?: number;
  status?: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: FinancingOption;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
}

export async function getResidentialComplexes(includeInactive: boolean = false): Promise<ResidentialComplex[]> {
  const response = await cachedGet<ResidentialComplex[]>('/admin/residential-complexes', {
    params: { includeInactive },
  });
  return response.data;
}

export async function getResidentialComplex(id: string): Promise<ResidentialComplex> {
  const response = await cachedGet<ResidentialComplex>(`/admin/residential-complexes/${id}`);
  return response.data;
}

export async function createResidentialComplex(data: CreateResidentialComplexDto): Promise<ResidentialComplex> {
  const response = await api.post('/admin/residential-complexes', data);
  invalidateCache('/admin/residential-complexes');
  return response.data;
}

export async function updateResidentialComplex(id: string, data: UpdateResidentialComplexDto): Promise<ResidentialComplex> {
  const response = await api.put(`/admin/residential-complexes/${id}`, data);
  invalidateCache('/admin/residential-complexes');
  return response.data;
}

export async function deleteResidentialComplex(id: string): Promise<void> {
  await api.delete(`/admin/residential-complexes/${id}`);
  invalidateCache('/admin/residential-complexes');
}

export async function toggleComplexFeatured(id: string): Promise<ResidentialComplex> {
  const response = await api.patch(`/admin/residential-complexes/${id}/feature`);
  invalidateCache('/admin/residential-complexes');
  return response.data;
}

export async function updateComplexStatus(id: string, status: string): Promise<ResidentialComplex> {
  const response = await api.patch(`/admin/residential-complexes/${id}/status`, { status });
  invalidateCache('/admin/residential-complexes');
  return response.data;
}

// Newsletter endpoints
export interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  isVerified: boolean;
  subscriptionSource?: string;
  createdAt: string;
  updatedAt: string;
  unsubscribedAt?: string;
  verifiedAt?: string;
}

export interface NewsletterStats {
  total: number;
  active: number;
  verified: number;
  unsubscribed: number;
}

export async function getNewsletterSubscribers(activeOnly?: boolean): Promise<NewsletterSubscriber[]> {
  const response = await cachedGet<NewsletterSubscriber[]>('/newsletter/subscribers', {
    params: activeOnly ? { activeOnly: 'true' } : {},
  });
  return response.data;
}

export async function getNewsletterStats(): Promise<NewsletterStats> {
  const response = await cachedGet<NewsletterStats>('/newsletter/stats');
  return response.data;
}

export async function deleteNewsletterSubscriber(id: string): Promise<void> {
  await api.delete(`/newsletter/subscribers/${id}`);
  invalidateCache('/newsletter');
}

export async function approveNewsletterSubscriber(id: string): Promise<NewsletterSubscriber> {
  const response = await api.post(`/newsletter/subscribers/${id}/approve`);
  invalidateCache('/newsletter');
  return response.data.subscriber;
}

// ===== Package Management =====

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
  user?: User;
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

export async function getPackages(type?: 'residential_complex' | 'agency' | 'individual_agent'): Promise<Package[]> {
  const params = type ? { type } : {};
  const response = await cachedGet<Package[]>('/admin/packages', { params });
  return response.data;
}

export async function createPackage(data: CreatePackageDto): Promise<Package> {
  const response = await api.post('/admin/packages', data);
  invalidateCache('/admin/packages');
  return response.data;
}

export async function updatePackage(id: string, data: UpdatePackageDto): Promise<Package> {
  const response = await api.put(`/admin/packages/${id}`, data);
  invalidateCache('/admin/packages');
  return response.data;
}

export async function deactivatePackage(id: string): Promise<void> {
  await api.delete(`/admin/packages/${id}`);
  invalidateCache('/admin/packages');
}

export async function initializePackages(): Promise<{ message: string }> {
  const response = await api.post('/admin/packages/initialize');
  invalidateCache('/admin/packages');
  return response.data;
}

export async function getUserPackages(filters?: {
  userId?: string;
  entityType?: 'residential_complex' | 'agency' | 'individual_agent';
  entityId?: string;
}): Promise<UserPackage[]> {
  const params: Record<string, string> = {};
  if (filters?.userId) params.userId = filters.userId;
  if (filters?.entityType) params.entityType = filters.entityType;
  if (filters?.entityId) params.entityId = filters.entityId;

  const response = await cachedGet<UserPackage[]>('/admin/packages/user-packages', { params });
  return response.data;
}

export async function activateUserPackage(id: string): Promise<UserPackage> {
  const response = await api.post(`/admin/packages/user-packages/${id}/activate`);
  invalidateCache('/admin/packages');
  return response.data;
}

// ===== Balance Management =====

// Simplified user info returned by balance endpoints
export interface BalanceUser {
  id: string;
  mobileNumber: string;
  firstName?: string;
  lastName?: string;
}

export interface ServiceBalance {
  id: string;
  userId: string;
  entityType: 'residential_complex' | 'agency';
  entityId: string;
  balance: number;
  lastUpdated: string;
  user?: BalanceUser;
}

export interface ListingBalance {
  id: string;
  agencyId: string;
  quota: number;
  used: number;
  lastUpdated: string;
  agency?: Agency;
}

export interface BalanceAdjustment {
  id: string;
  userId: string;
  entityType?: string;
  entityId?: string;
  balanceType: 'service' | 'listing';
  adjustmentType: 'credit' | 'debit' | 'refund' | 'package_grant' | 'admin_grant' | 'admin_deduct' | 'promotion_purchase' | 'expiry';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason?: string;
  referenceType?: string;
  referenceId?: string;
  adminId?: string;
  createdAt: string;
  user?: BalanceUser;
  admin?: { id: string; name: string };
}

export async function getServiceBalances(filters?: {
  userId?: string;
  entityType?: string;
  entityId?: string;
}): Promise<ServiceBalance[]> {
  const params: Record<string, string> = {};
  if (filters?.userId) params.userId = filters.userId;
  if (filters?.entityType) params.entityType = filters.entityType;
  if (filters?.entityId) params.entityId = filters.entityId;

  const response = await cachedGet<{ data: ServiceBalance[]; total: number }>('/admin/balances/service', { params });
  return response.data?.data || [];
}

export async function getListingBalances(agencyId?: string): Promise<ListingBalance[]> {
  const params = agencyId ? { agencyId } : {};
  const response = await cachedGet<{ data: ListingBalance[]; total: number }>('/admin/balances/listing', { params });
  return response.data?.data || [];
}

export async function adjustServiceBalance(data: {
  userId: string;
  entityType: string;
  entityId: string;
  amount: number;
  reason: string;
}): Promise<BalanceAdjustment> {
  const response = await api.post('/admin/balances/service/adjust', data);
  invalidateCache('/admin/balances');
  return response.data;
}

export async function adjustListingBalance(data: {
  agencyId: string;
  amount: number;
  reason: string;
}): Promise<BalanceAdjustment> {
  const response = await api.post('/admin/balances/listing/adjust', data);
  invalidateCache('/admin/balances');
  return response.data;
}

export async function getBalanceAdjustments(filters?: {
  userId?: string;
  balanceType?: 'service' | 'listing';
  page?: number;
  limit?: number;
}): Promise<{ data: BalanceAdjustment[]; total: number }> {
  const params: Record<string, string> = {};
  if (filters?.userId) params.userId = filters.userId;
  if (filters?.balanceType) params.balanceType = filters.balanceType;
  if (filters?.page) params.page = filters.page.toString();
  if (filters?.limit) params.limit = filters.limit.toString();

  const response = await cachedGet<{ data: BalanceAdjustment[]; total: number }>('/admin/balances/adjustments', { params });
  return response.data;
}

// ===== Personal Account (Admin) =====

export interface PersonalAccountTransaction {
  id: string;
  userId: string;
  type: 'top_up' | 'purchase' | 'refund';
  amount: number | string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  paymentMethod?: 'bank_card' | 'terminal' | 'portmanat';
  paymentRef?: string;
  description?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentIntentRecord {
  id: string;
  userId: string;
  provider: string | null;
  paymentIntentId?: string | null;
  status: string;
  amount: number | string;
  currency: string;
  purpose: 'promotion_purchase' | 'personal_account_topup';
  relatedId?: string | null;
  createdAt: string;
  source: 'transactions' | 'personal_account';
}

export interface PaymentWebhookEvent {
  id: string;
  provider: string;
  eventId: string;
  eventType: string;
  status: 'received' | 'processed' | 'failed';
  error?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export async function getAdminPersonalAccountTransactions(filters?: {
  userId?: string;
  type?: 'top_up' | 'purchase' | 'refund';
  status?: 'pending' | 'completed' | 'failed' | 'cancelled';
  page?: number;
  limit?: number;
}): Promise<{ data: PersonalAccountTransaction[]; total: number }> {
  const limit = filters?.limit ?? 20;
  const page = filters?.page ?? 1;
  const offset = (page - 1) * limit;
  const params: Record<string, string> = {
    limit: limit.toString(),
    offset: offset.toString(),
  };
  if (filters?.userId) params.userId = filters.userId;
  if (filters?.type) params.type = filters.type;
  if (filters?.status) params.status = filters.status;

  const response = await cachedGet<{ transactions: PersonalAccountTransaction[]; total: number }>(
    '/admin/personal-accounts/transactions',
    { params }
  );
  return { data: response.data.transactions || [], total: response.data.total || 0 };
}

export async function getAdminPersonalAccountStats(): Promise<{
  totalTopUps: number;
  totalPurchases: number;
  totalRefunds: number;
  pendingTransactions: number;
}> {
  const response = await cachedGet<{
    totalTopUps: number;
    totalPurchases: number;
    totalRefunds: number;
    pendingTransactions: number;
  }>('/admin/personal-accounts/stats');
  return response.data;
}

export async function adminIssuePersonalAccountRefund(data: {
  userId: string;
  amount: number;
  reason: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
}): Promise<{ message: string; transaction: PersonalAccountTransaction }> {
  const response = await api.post('/admin/personal-accounts/refund', data);
  return response.data;
}

// ===== Payments (Admin) =====

export async function getPaymentIntents(filters?: {
  page?: number;
  limit?: number;
  provider?: string;
  status?: string;
  purpose?: 'promotion_purchase' | 'personal_account_topup';
  userId?: string;
  paymentIntentId?: string;
}): Promise<{ data: PaymentIntentRecord[]; total: number; page: number; limit: number; totalPages: number }> {
  const params: Record<string, string> = {};
  if (filters?.page) params.page = filters.page.toString();
  if (filters?.limit) params.limit = filters.limit.toString();
  if (filters?.provider) params.provider = filters.provider;
  if (filters?.status) params.status = filters.status;
  if (filters?.purpose) params.purpose = filters.purpose;
  if (filters?.userId) params.userId = filters.userId;
  if (filters?.paymentIntentId) params.paymentIntentId = filters.paymentIntentId;
  const response = await cachedGet<{ data: PaymentIntentRecord[]; total: number; page: number; limit: number; totalPages: number }>(
    '/admin/payments/intents',
    { params }
  );
  return response.data;
}

export async function getPaymentWebhookEvents(filters?: {
  page?: number;
  limit?: number;
  provider?: string;
  status?: string;
  eventType?: string;
  eventId?: string;
  paymentIntentId?: string;
}): Promise<{ data: PaymentWebhookEvent[]; total: number; page: number; limit: number; totalPages: number }> {
  const params: Record<string, string> = {};
  if (filters?.page) params.page = filters.page.toString();
  if (filters?.limit) params.limit = filters.limit.toString();
  if (filters?.provider) params.provider = filters.provider;
  if (filters?.status) params.status = filters.status;
  if (filters?.eventType) params.eventType = filters.eventType;
  if (filters?.eventId) params.eventId = filters.eventId;
  if (filters?.paymentIntentId) params.paymentIntentId = filters.paymentIntentId;
  const response = await cachedGet<{ data: PaymentWebhookEvent[]; total: number; page: number; limit: number; totalPages: number }>(
    '/admin/payments/webhooks',
    { params }
  );
  return response.data;
}

export async function replayPaymentWebhookEvent(id: string): Promise<{ success: boolean }> {
  const response = await api.post(`/admin/payments/webhooks/${id}/replay`);
  return response.data;
}

// Trial Management
export interface TrialEntity {
  id: string;
  name: string;
  type: 'agency' | 'residential_complex';
  trialStartAt: string | null;
  trialEndAt: string | null;
  trialListingQuota: number | null;
  trialIsActive: boolean;
  trialStatus: 'not_started' | 'active' | 'expired' | 'converted';
  daysRemaining: number | null;
  usedListings: number;
  hasActivePackage: boolean;
  entityStatus: string;
  createdAt: string;
}

export interface TrialStats {
  totalTrials: number;
  activeTrials: number;
  expiredTrials: number;
  convertedTrials: number;
  notStartedTrials: number;
  conversionRate: number;
  avgTrialDuration: number;
  expiringIn3Days: number;
}

export async function getAllTrials(filters?: {
  type?: 'agency' | 'residential_complex';
  status?: 'not_started' | 'active' | 'expired' | 'converted';
  page?: number;
  limit?: number;
}): Promise<{ data: TrialEntity[]; total: number; page: number; limit: number }> {
  const params: Record<string, string> = {};
  if (filters?.type) params.type = filters.type;
  if (filters?.status) params.status = filters.status;
  if (filters?.page) params.page = filters.page.toString();
  if (filters?.limit) params.limit = filters.limit.toString();
  const response = await cachedGet<{ data: TrialEntity[]; total: number; page: number; limit: number }>(
    '/admin/trials',
    { params },
  );
  return response.data;
}

export async function getTrialStats(): Promise<TrialStats> {
  const response = await cachedGet<TrialStats>('/admin/trials/stats');
  return response.data;
}

export async function extendTrial(
  entityId: string,
  entityType: 'agency' | 'residential_complex',
  additionalDays: number,
  reason: string,
): Promise<unknown> {
  invalidateCache('/admin/trials');
  const response = await api.post(`/admin/trials/${entityId}/extend`, {
    entityType,
    additionalDays,
    reason,
  });
  return response.data;
}

export async function addTrialQuota(
  entityId: string,
  entityType: 'agency' | 'residential_complex',
  additionalQuota: number,
  reason: string,
): Promise<unknown> {
  invalidateCache('/admin/trials');
  const response = await api.post(`/admin/trials/${entityId}/add-quota`, {
    entityType,
    additionalQuota,
    reason,
  });
  return response.data;
}

export async function startTrial(
  entityId: string,
  entityType: 'agency' | 'residential_complex',
  durationDays: number,
  listingQuota: number,
): Promise<unknown> {
  invalidateCache('/admin/trials');
  const response = await api.post(`/admin/trials/${entityId}/start`, {
    entityType,
    durationDays,
    listingQuota,
  });
  return response.data;
}

// ==================== Background Music ====================

export interface BackgroundMusicTrack {
  id: string;
  name: string;
  category: string;
  fileKey: string;
  fileUrl: string;
  durationSeconds: number | null;
  fileSizeBytes: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export async function getBackgroundMusicTracks(options?: {
  page?: number;
  limit?: number;
  category?: string;
}): Promise<{ items: BackgroundMusicTrack[]; total: number; page: number; limit: number }> {
  const params = new URLSearchParams();
  if (options?.page) params.append('page', options.page.toString());
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.category) params.append('category', options.category);
  const queryString = params.toString();
  const url = `/admin/background-music${queryString ? `?${queryString}` : ''}`;
  const response = await cachedGet<{ items: BackgroundMusicTrack[]; total: number; page: number; limit: number }>(url, undefined, {
    requestGroup: '/admin/background-music',
    ttlMs: 10000,
  });
  return response.data;
}

export async function uploadBackgroundMusic(file: File, name: string, category: string): Promise<BackgroundMusicTrack> {
  invalidateCache('/admin/background-music');
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', name);
  formData.append('category', category);
  const response = await api.post<BackgroundMusicTrack>('/admin/background-music/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return response.data;
}

export async function updateBackgroundMusic(id: string, data: { name?: string; category?: string }): Promise<BackgroundMusicTrack> {
  invalidateCache('/admin/background-music');
  const response = await api.patch<BackgroundMusicTrack>(`/admin/background-music/${id}`, data);
  return response.data;
}

export async function toggleBackgroundMusic(id: string): Promise<BackgroundMusicTrack> {
  invalidateCache('/admin/background-music');
  const response = await api.patch<BackgroundMusicTrack>(`/admin/background-music/${id}/toggle`);
  return response.data;
}

export async function reorderBackgroundMusic(ids: string[]): Promise<void> {
  invalidateCache('/admin/background-music');
  await api.patch('/admin/background-music/reorder/bulk', { ids });
}

export async function deleteBackgroundMusic(id: string): Promise<void> {
  invalidateCache('/admin/background-music');
  await api.delete(`/admin/background-music/${id}`);
}

/** Fetches stream with auth and returns a blob URL for audio playback. Caller must revoke the URL when done. */
export async function getBackgroundMusicStreamBlobUrl(trackId: string): Promise<string> {
  const response = await api.get(`/admin/background-music/${trackId}/stream`, {
    responseType: 'blob',
    timeout: 30000,
  });
  return URL.createObjectURL(response.data);
}

export async function getBackgroundMusicImportInfo(url: string): Promise<{ title: string; duration: number }> {
  const response = await api.post<{ title: string; duration: number }>('/admin/background-music/import/info', { url });
  return response.data;
}

export async function importBackgroundMusicFromUrl(
  url: string,
  name: string,
  category: string,
): Promise<BackgroundMusicTrack> {
  invalidateCache('/admin/background-music');
  const response = await api.post<BackgroundMusicTrack>('/admin/background-music/import', {
    url,
    name,
    category,
  }, { timeout: 120000 });
  return response.data;
}
