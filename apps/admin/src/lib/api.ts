import axios from 'axios';
import { ListingResponse, ListingStatus, AuditLog, AuthResponse, OtpRequestDto, OtpVerifyDto, User, Agency, CreateListingDto, UpdateListingDto, ListingFilters, PaginatedResponse } from '@apartments/shared';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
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

export async function checkIsAdmin(): Promise<{ isAdmin: boolean }> {
  const response = await api.get('/admin/me/is-admin');
  return response.data;
}

export async function checkIsSuperAdmin(): Promise<{ isSuperAdmin: boolean }> {
  const response = await api.get('/admin/me/is-super-admin');
  return response.data;
}

export async function getAllUsers(filters?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<User>> {
  const response = await api.get('/admin/public-users', { params: filters });
  return response.data;
}

export async function updatePublicUser(
  userId: string,
  updateData: { profileData?: { firstName?: string; lastName?: string; email?: string }; userType?: 'owner' | 'agent'; isVerified?: boolean },
): Promise<User> {
  const response = await api.put(`/admin/public-users/${userId}`, updateData);
  return response.data;
}

export async function deletePublicUser(userId: string): Promise<void> {
  await api.delete(`/admin/public-users/${userId}`);
}

export async function bulkDeleteUsers(ids: string[]): Promise<{ deleted: number }> {
  const response = await api.post('/admin/public-users/bulk-delete', { ids });
  return response.data;
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get('/users/me');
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
  const response = await api.get('/admin/moderation-queue', { params });
  return response.data;
}

export async function getPendingListingsCount(): Promise<number> {
  try {
    const response = await getModerationQueue(ListingStatus.PENDING, 1, 1);
    return response.total || 0;
  } catch (error) {
    console.error('Error fetching pending listings count:', error);
    return 0;
  }
}

export async function approveListing(
  id: string,
  comment?: string,
): Promise<ListingResponse> {
  const response = await api.post(`/admin/listings/${id}/approve`, { comment });
  return response.data;
}

export async function rejectListing(
  id: string,
  reason: string,
): Promise<ListingResponse> {
  const response = await api.post(`/admin/listings/${id}/reject`, { reason });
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
  const response = await api.get(`/admin/listings/${listingId}/validation-history`);
  return response.data;
}

export async function getModerationStats(): Promise<ModerationStats> {
  const response = await api.get('/admin/moderation-stats');
  return response.data;
}

export async function getUserTierStats(): Promise<UserTierStats> {
  const response = await api.get('/admin/user-tier-stats');
  return response.data;
}

export async function getRevenueStats(
  startDate?: string,
  endDate?: string,
): Promise<RevenueStats> {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await api.get('/admin/revenue-stats', { params });
  return response.data;
}

export async function upgradeUserTier(
  userId: string,
  tier: 'new' | 'verified' | 'premium' | 'agent',
): Promise<{ success: boolean; message: string }> {
  const response = await api.post(`/admin/users/${userId}/upgrade-tier`, { tier });
  return response.data;
}

export async function getAuditLogs(
  entityType?: string,
  entityId?: string,
  limit?: number,
): Promise<AuditLog[]> {
  const response = await api.get('/admin/audit-logs', {
    params: { entityType, entityId, limit },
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
  const response = await api.get('/admin/agencies', {
    params: includeInactive ? { includeInactive: 'true' } : {},
  });
  return response.data;
}

export async function getAgency(id: string): Promise<Agency> {
  const response = await api.get(`/admin/agencies/${id}`);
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
  const response = await api.get(`/admin/agencies/${agencyId}/members`);
  return response.data;
}

export async function getAvailableAgents(): Promise<User[]> {
  const response = await api.get('/admin/agencies/agents/available');
  return response.data;
}

// Search agent by mobile number
export async function searchAgent(mobileNumber: string): Promise<User | null> {
  const response = await api.get('/admin/agencies/agents/search', {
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
  return response.data;
}

// Get pending join requests for an agency
export async function getAgencyPendingRequests(agencyId: string): Promise<any[]> {
  const response = await api.get(`/admin/agencies/${agencyId}/join-requests/pending`);
  return response.data;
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
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export async function getAllRoles(): Promise<Role[]> {
  const response = await api.get('/admin/roles');
  return response.data;
}

export async function getAllPermissions(): Promise<Permission[]> {
  const response = await api.get('/admin/permissions');
  return response.data;
}

export async function createRole(data: CreateRoleDto): Promise<Role> {
  const response = await api.post('/admin/roles', data);
  return response.data;
}

export async function updateRolePermissions(roleId: string, permissionIds: string[]): Promise<Role> {
  const response = await api.put(`/admin/roles/${roleId}/permissions`, { permissionIds });
  return response.data;
}

export async function getRoleWithPermissions(roleId: string): Promise<Role> {
  const response = await api.get(`/admin/roles/${roleId}`);
  return response.data;
}

export async function getAllAdminUsersWithRoles(): Promise<AdminUserWithRole[]> {
  const response = await api.get('/admin/admin-users');
  return response.data;
}

export async function getAdminUserWithRole(adminUserId: string): Promise<AdminUserWithRole> {
  // Try to get own permissions first (doesn't require admin_users.manage)
  try {
    const response = await api.get('/admin/me/permissions');
    return response.data;
  } catch (error: any) {
    // Fallback to the admin-users endpoint if me/permissions doesn't work
    // This requires admin_users.manage permission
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
  return response.data;
}

export async function deleteAdminUser(adminUserId: string): Promise<void> {
  await api.delete(`/admin/admin-users/${adminUserId}`);
}

export async function assignRoleToAdminUser(adminUserId: string, roleId: string): Promise<any> {
  const response = await api.post(`/admin/admin-users/${adminUserId}/assign-role`, { roleId });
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
}

export async function getStatistics(): Promise<Statistics> {
  const response = await api.get('/admin/statistics');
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
  const response = await api.get('/locations/cities');
  return response.data;
}

export async function getCityById(cityId: string): Promise<City> {
  const response = await api.get(`/locations/cities/${cityId}`);
  return response.data;
}

export async function createCity(data: { name: string; latitude?: number; longitude?: number }): Promise<City> {
  const response = await api.post('/locations/admin/cities', data);
  return response.data;
}

export async function updateCity(cityId: string, data: { name?: string; latitude?: number; longitude?: number }): Promise<City> {
  const response = await api.put(`/locations/admin/cities/${cityId}`, data);
  return response.data;
}

export async function deleteCity(cityId: string): Promise<void> {
  await api.delete(`/locations/admin/cities/${cityId}`);
}

export async function getAllDistricts(): Promise<District[]> {
  const response = await api.get('/locations/districts');
  return response.data;
}

export async function getDistrictsByCity(cityId: string): Promise<District[]> {
  const response = await api.get(`/locations/cities/${cityId}/districts`);
  return response.data;
}

export async function getDistrictById(districtId: string): Promise<District> {
  const response = await api.get(`/locations/districts/${districtId}`);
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
  const response = await api.get(`/locations/districts/${districtId}/townships`);
  return response.data;
}

export async function getAllTownships(): Promise<Township[]> {
  const response = await api.get('/locations/townships');
  return response.data;
}

export async function getTownshipsByCity(cityId: string): Promise<Township[]> {
  const response = await api.get(`/locations/cities/${cityId}/townships`);
  return response.data;
}

export async function createTownship(data: { cityId?: string; districtId?: string; name: string; latitude?: number; longitude?: number }): Promise<Township> {
  const response = await api.post('/locations/admin/townships', data);
  return response.data;
}

export async function updateTownship(townshipId: string, data: { name?: string; latitude?: number; longitude?: number; cityId?: string; districtId?: string }): Promise<Township> {
  const response = await api.put(`/locations/admin/townships/${townshipId}`, data);
  return response.data;
}

export async function deleteTownship(townshipId: string): Promise<void> {
  await api.delete(`/locations/admin/townships/${townshipId}`);
}

// Listings endpoints
export async function getAllListings(filters?: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get('/listings', { params: filters });
  return response.data;
}

export async function getListingById(id: string): Promise<ListingResponse> {
  const response = await api.get(`/listings/${id}`);
  return response.data;
}

export async function createListing(data: CreateListingDto): Promise<ListingResponse> {
  const response = await api.post('/listings', data);
  return response.data;
}

export async function updateListing(id: string, data: UpdateListingDto): Promise<ListingResponse> {
  const response = await api.put(`/listings/${id}`, data);
  return response.data;
}

export async function deleteListing(id: string): Promise<void> {
  await api.delete(`/listings/${id}`);
}

export async function bulkDeleteListings(ids: string[]): Promise<{ deleted: number }> {
  const response = await api.post('/admin/listings/bulk-delete', { ids });
  return response.data;
}

