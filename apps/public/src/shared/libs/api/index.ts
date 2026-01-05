import axios from 'axios';
import {
  ListingResponse,
  PaginatedResponse,
  ListingFilters,
  CreateListingDto,
  AuthResponse,
  MediaType,
  MediaUploadResponse,
  CompleteMediaUploadDto,
} from '@apartments/shared';
import { requestCache } from './request-cache';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds - sufficient for API responses
  // Enable HTTP keep-alive for connection reuse
  maxRedirects: 5,
  validateStatus: (status) => status < 500, // Don't throw on 4xx errors
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  // Log request for debugging (only in dev)
  if (process.env.NODE_ENV === 'development') {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.params || '');
  }
  return config;
}, (error) => {
  console.error('[API] Request error:', error);
  return Promise.reject(error);
});

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    // Log successful responses in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[API] ✅ ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`);
    }
    return response;
  },
  (error) => {
    const url = error.config?.url || 'unknown';
    const method = error.config?.method?.toUpperCase() || 'GET';
    const baseUrl = api.defaults.baseURL?.replace('/api', '') || 'http://localhost:9002';
    const fullUrl = `${api.defaults.baseURL}${url}`;
    
    // Handle aborted requests (timeout or cancellation)
    if (error.code === 'ECONNABORTED' || error.name === 'AbortError' || error.message === 'canceled') {
      console.error(`[API] ⏱️ Request aborted/timeout: ${method} ${fullUrl}`);
      return Promise.reject(new Error(`Request timeout: API server at ${baseUrl} is not responding. Please ensure the API server is running.`));
    }
    
    if (error.code === 'ECONNABORTED') {
      console.error(`[API] ⏱️ Request timeout: ${method} ${fullUrl}`);
      console.error('[API] Base URL:', api.defaults.baseURL);
      console.error('[API] Full URL:', fullUrl);
      console.error('[API] ⚠️ This usually means:');
      console.error('  1. API server is not running');
      console.error('  2. Database connection is hanging');
      console.error('  3. Network connectivity issues');
      console.error(`[API] 🔍 Please check: ${baseUrl}/api/docs`);
      console.error(`[API] 🔍 Or verify API is running: ${baseUrl}`);
      console.error('[API] 💡 To start the API server, run: cd apps/api && npm run start:dev');
      return Promise.reject(new Error(`Request timeout: API server at ${baseUrl} is not responding. Please ensure the API server is running.`));
    }
    
    if (error.message === 'Network Error' || !error.response) {
      // Check if it's a connection refused error
      if (error.code === 'ECONNREFUSED' || error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        console.error(`[API] 🌐 Connection refused: ${method} ${fullUrl}`);
        console.error('[API] Base URL:', api.defaults.baseURL);
        console.error('[API] Full URL:', fullUrl);
        console.error('[API] ⚠️ The API server is not running or not accessible');
        console.error(`[API] 🔍 Expected API URL: ${baseUrl}`);
        console.error('[API] 💡 To start the API server, run: cd apps/api && npm run start:dev');
        return Promise.reject(new Error(`Cannot connect to API server at ${baseUrl}. Please ensure the API server is running.`));
      }
      
      console.error(`[API] 🌐 Network error: ${method} ${fullUrl}`);
      console.error('[API] Base URL:', api.defaults.baseURL);
      console.error('[API] Full URL:', fullUrl);
      console.error('[API] ⚠️ This usually means the API server is not accessible');
      console.error(`[API] 🔍 Please verify the API is running at: ${baseUrl}`);
      console.error('[API] 💡 To start the API server, run: cd apps/api && npm run start:dev');
      return Promise.reject(new Error(`Network error: Cannot reach API server at ${baseUrl}. Please check if the API server is running.`));
    }
    
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
      }
    }
    
    // Log other errors
    if (error.response) {
      console.error(`[API] ❌ ${method} ${fullUrl} - ${error.response.status}:`, error.response.data);
    } else {
      console.error(`[API] ❌ ${method} ${fullUrl}:`, error.message);
      console.error('[API] Error code:', error.code);
      console.error('[API] Error stack:', error.stack);
    }
    
    return Promise.reject(error);
  }
);

export async function getListings(
  filters?: ListingFilters,
): Promise<PaginatedResponse<ListingResponse>> {
  // Use cached request for deduplication
  return requestCache.getOrCreatePromise(
    '/listings',
    filters,
    async () => {
      const response = await api.get('/listings', { params: filters });
      return response.data;
    }
  );
}

export async function getListing(id: string, skipViewCount: boolean = false): Promise<ListingResponse> {
  const response = await api.get(`/listings/${id}`, {
    params: skipViewCount ? { skipViewCount: 'true' } : undefined,
  });
  return response.data;
}

export async function createListing(dto: CreateListingDto): Promise<ListingResponse> {
  const response = await api.post('/listings', dto);
  const listing = response.data;

  // Automatically submit for approval
  try {
    await api.post(`/listings/${listing.id}/submit`);
  } catch (error) {
    console.error('Failed to submit listing for approval:', error);
  }

  return listing;
}

// Location API functions
export interface City {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface District {
  id: string;
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface Township {
  id: string;
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export async function getAllCities(): Promise<City[]> {
  return requestCache.getOrCreatePromise(
    '/locations/cities',
    {},
    async () => {
      const response = await api.get('/locations/cities');
      return response.data;
    }
  );
}

export async function getDistrictsByCity(cityId: string): Promise<District[]> {
  const response = await api.get(`/locations/cities/${cityId}/districts`);
  return response.data;
}

export async function getTownshipsByDistrict(districtId: string): Promise<Township[]> {
  const response = await api.get(`/locations/districts/${districtId}/townships`);
  return response.data;
}

export async function getTownshipsByCity(cityId: string): Promise<Township[]> {
  const response = await api.get(`/locations/cities/${cityId}/townships`);
  return response.data;
}

export interface MetroStation {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface Landmark {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export async function getAllMetroStations(): Promise<MetroStation[]> {
  return requestCache.getOrCreatePromise(
    '/locations/metro-stations',
    {},
    async () => {
      const response = await api.get('/locations/metro-stations');
      return response.data;
    }
  );
}

export async function getAllLandmarks(): Promise<Landmark[]> {
  return requestCache.getOrCreatePromise(
    '/locations/landmarks',
    {},
    async () => {
      const response = await api.get('/locations/landmarks');
      return response.data;
    }
  );
}

export async function cityHasDistrictsOrTownships(cityId: string): Promise<boolean> {
  const response = await api.get(`/locations/cities/${cityId}/has-locations`);
  return response.data.hasLocations;
}

// Auth functions
export async function requestOtp(mobileNumber: string): Promise<{ message: string; otp?: string }> {
  const response = await api.post('/auth/otp/request', { mobileNumber });
  return response.data;
}

export async function verifyOtp(
  mobileNumber: string,
  code: string,
  userType?: 'owner' | 'agent',
  firstName?: string,
  lastName?: string,
  email?: string,
): Promise<AuthResponse> {
  const response = await api.post('/auth/otp/verify', {
    mobileNumber,
    code,
    userType,
    firstName,
    lastName,
    email,
  });
  const authData: AuthResponse = response.data;

  // Store tokens in localStorage
  if (typeof window !== 'undefined') {
    localStorage.setItem('authToken', authData.accessToken);
    localStorage.setItem('refreshToken', authData.refreshToken);
    localStorage.setItem('user', JSON.stringify(authData.user));
  }

  return authData;
}

export function logout(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
}

export function isLoggedIn(): boolean {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    return !!token;
  }
  return false;
}

export function getCurrentUser() {
  if (typeof window !== 'undefined') {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function getMyListings(filters?: { page?: number; limit?: number; status?: string }): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get('/listings/my/listings', { params: filters });
  return response.data;
}

// Media upload functions
export async function generateUploadUrl(listingId: string, type: MediaType, mimeType: string): Promise<MediaUploadResponse> {
  const response = await api.post('/media/upload-url', { listingId, type, mimeType });
  return response.data;
}

export async function uploadFileToS3(uploadUrl: string, file: File): Promise<void> {
  await axios.put(uploadUrl, file, {
    headers: {
      'Content-Type': file.type,
    },
  });
}

export async function completeMediaUpload(dto: CompleteMediaUploadDto): Promise<void> {
  console.log('[Frontend] Calling completeMediaUpload:', dto);
  try {
    const response = await api.post('/media/complete', dto);
    console.log('[Frontend] completeMediaUpload succeeded:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('[Frontend] completeMediaUpload failed:', error?.response?.data || error);
    throw error;
  }
}

// Profile functions
export async function updateProfile(profileData: {
  firstName?: string;
  lastName?: string;
  email?: string;
}): Promise<any> {
  const response = await api.put('/users/me/profile', profileData);
  return response.data;
}

// Notification functions
export interface ListingNotification {
  id: string;
  listingId?: string; // Add listing ID for display
  title: string;
  status: string;
  publishedAt: string | null;
  rejectionReason: string | null;
  updatedAt: string;
  createdAt: string;
}

export async function getListingNotifications(): Promise<ListingNotification[]> {
  // Get user's listings that were recently approved or rejected
  // Increase limit and don't filter by status to get all listings
  const response = await api.get('/listings/my/listings', {
    params: { page: 1, limit: 100 } // API max is 100, use that to get all recent listings
  });
  const listings = response.data.data || [];
  
  // Debug: Log listings to see what we're getting
  console.log('📋 Total listings from API:', listings.length);
  console.log('📋 Published listings:', listings.filter((l: any) => l.status === 'published').length);
  console.log('📋 Approved listings:', listings.filter((l: any) => l.status === 'approved').length);
  console.log('📋 Rejected listings:', listings.filter((l: any) => l.status === 'rejected').length);
  console.log('📋 Pending listings:', listings.filter((l: any) => l.status === 'pending').length);

  // Filter for listings with approved or rejected status from last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Separate rejected, approved/published, and pending listings
  // IMPORTANT: Include ALL rejected listings with a rejectionReason, regardless of date
  // This ensures users always see why their listing was rejected
  const rejectedListings = listings
    .filter((listing: any) => {
      // Include ALL rejected listings from the last 30 days
      // This includes listings rejected synchronously or asynchronously (e.g., duplicate image detection)
      const createdAt = new Date(listing.createdAt);
      const updatedAt = listing.updatedAt ? new Date(listing.updatedAt) : createdAt;
      
      // Include if status is rejected AND (created or updated within last 30 days)
      // This ensures we catch listings rejected asynchronously by MediaProcessor
      return listing.status === 'rejected' && 
             (createdAt > thirtyDaysAgo || updatedAt > thirtyDaysAgo);
    })
    .map((listing: any) => ({
      id: listing.id,
      listingId: listing.id, // Include listing ID
      title: listing.title,
      status: listing.status,
      publishedAt: listing.publishedAt,
      rejectionReason: listing.rejectionReason || listing.rejection_reason || null,
      // Use updatedAt if available (for async rejections), otherwise createdAt
      updatedAt: listing.updatedAt || listing.createdAt,
      createdAt: listing.createdAt,
      // For sorting, use updatedAt for async rejections, createdAt for sync rejections
      sortDate: listing.updatedAt 
        ? new Date(listing.updatedAt).getTime()
        : new Date(listing.createdAt).getTime(),
    }));

  // SIMPLIFIED: Include ALL published/approved listings from API response
  // No date filtering - if it's published/approved and in the API, include it
  const approvedListings = listings
    .filter((listing: any) => {
      // Simply check if status is published or approved
      const isApprovedOrPublished = listing.status === 'approved' || listing.status === 'published';
      
      // Debug for all published listings
      if (isApprovedOrPublished) {
        console.log('✅ Including published listing:', {
          id: listing.id,
          status: listing.status,
          title: listing.title?.substring(0, 30),
          createdAt: listing.createdAt
        });
      }
      
      return isApprovedOrPublished;
    })
    .map((listing: any) => ({
      id: listing.id,
      listingId: listing.id, // Include listing ID
      title: listing.title,
      status: listing.status,
      publishedAt: listing.publishedAt,
      rejectionReason: null,
      // Use publishedAt if available, otherwise updatedAt, otherwise createdAt
      updatedAt: listing.publishedAt || listing.updatedAt || listing.createdAt,
      createdAt: listing.createdAt,
      // For sorting, prefer publishedAt > updatedAt > createdAt
      sortDate: listing.publishedAt 
        ? new Date(listing.publishedAt).getTime()
        : listing.updatedAt 
          ? new Date(listing.updatedAt).getTime()
          : new Date(listing.createdAt).getTime(),
    }));

  // Include pending listings from the last 30 days (recently created)
  // Increased from 7 to 30 days to ensure all pending listings are visible
  const pendingListings = listings
    .filter((listing: any) => {
      const createdAt = new Date(listing.createdAt);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return listing.status === 'pending' && createdAt > thirtyDaysAgo;
    })
    .map((listing: any) => ({
      id: listing.id,
      listingId: listing.id, // Include listing ID
      title: listing.title,
      status: listing.status,
      publishedAt: listing.publishedAt,
      rejectionReason: null,
      updatedAt: listing.createdAt,
      createdAt: listing.createdAt,
      sortDate: new Date(listing.createdAt).getTime(),
    }));

  // Combine and sort: rejected first (by createdAt), then approved (by updatedAt), then pending (by createdAt)
  const allNotifications = [...rejectedListings, ...approvedListings, ...pendingListings];

  // Debug logging
  console.log('🔔 Notification counts:', {
    rejected: rejectedListings.length,
    approved: approvedListings.length,
    pending: pendingListings.length,
    total: allNotifications.length
  });
  if (approvedListings.length > 0) {
    console.log('✅ Approved listings:', approvedListings.map((l: any) => ({
      id: l.id,
      title: l.title?.substring(0, 30),
      status: l.status,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
      sortDate: l.sortDate
    })));
  }
  
  // Check if specific listing is included
  const targetListingId = '62959811-e038-4b99-a1f9-7b50a2e534ac';
  const targetListing = allNotifications.find((n: any) => n.id === targetListingId || n.listingId === targetListingId);
  if (targetListing) {
    console.log('✅ Target listing FOUND in notifications:', targetListing);
  } else {
    console.log('❌ Target listing NOT FOUND in notifications');
    // Check if it's in the raw listings
    const rawListing = listings.find((l: any) => l.id === targetListingId);
    if (rawListing) {
      console.log('📋 Raw listing found in API but filtered out:', {
        id: rawListing.id,
        status: rawListing.status,
        createdAt: rawListing.createdAt,
        updatedAt: rawListing.updatedAt,
        publishedAt: rawListing.publishedAt,
        createdAtDate: new Date(rawListing.createdAt).toISOString(),
        thirtyDaysAgo: thirtyDaysAgo.toISOString(),
        isAfterThirtyDays: new Date(rawListing.createdAt) > thirtyDaysAgo
      });
      // If it's published but filtered out, add it anyway
      if (rawListing.status === 'published' || rawListing.status === 'approved') {
        console.log('⚠️ Adding published listing that was filtered out');
        allNotifications.push({
          id: rawListing.id,
          listingId: rawListing.id,
          title: rawListing.title,
          status: rawListing.status,
          publishedAt: rawListing.publishedAt,
          rejectionReason: null,
          updatedAt: rawListing.publishedAt || rawListing.updatedAt || rawListing.createdAt,
          createdAt: rawListing.createdAt,
          sortDate: rawListing.publishedAt 
            ? new Date(rawListing.publishedAt).getTime()
            : rawListing.updatedAt 
              ? new Date(rawListing.updatedAt).getTime()
              : new Date(rawListing.createdAt).getTime(),
        });
      }
    } else {
      console.log('❌ Target listing NOT in API response at all');
    }
  }

  // Sort by most recent first, regardless of status
  // The last action (success or error) should always appear at the top
  return allNotifications.sort((a: any, b: any) => {
    // Simply sort by sortDate (most recent first) - no status priority
    // This ensures the most recent notification (whether success or error) appears first
    return b.sortDate - a.sortDate;
  });
}

export function getUnreadNotificationsCount(notifications: ListingNotification[]): number {
  // Check localStorage for last viewed timestamp
  if (typeof window === 'undefined') return 0;

  const lastViewed = localStorage.getItem('notificationsLastViewed');
  const lastViewedTime = lastViewed ? new Date(lastViewed) : new Date(0);

  // Count notifications that were created/updated after last viewed
  // Use updatedAt for comparison, but also check createdAt for very recent listings
  // This ensures newly created and immediately published listings are counted as unread
  return notifications.filter(n => {
    const updatedAt = new Date(n.updatedAt);
    const createdAt = new Date(n.createdAt);
    // Consider unread if either updatedAt or createdAt is after lastViewedTime
    return updatedAt > lastViewedTime || createdAt > lastViewedTime;
  }).length;
}

export function markNotificationsAsViewed(): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('notificationsLastViewed', new Date().toISOString());
  }
}

// Join request functions for agents
export async function getMyJoinRequests(): Promise<any[]> {
  console.log('[API] getMyJoinRequests called');
  console.log('[API] Auth token exists:', !!localStorage.getItem('authToken'));
  
  try {
    const response = await api.get('/users/me/join-requests');
    console.log('[API] ✅ Response status:', response.status);
    console.log('[API] ✅ Response data:', response.data);
    return response.data;
  } catch (error: any) {
    console.error('[API] ❌ Error in getMyJoinRequests:', error);
    console.error('[API] Error response:', error.response);
    throw error;
  }
}

export async function approveJoinRequest(requestId: string): Promise<any> {
  const response = await api.post(`/users/me/join-requests/${requestId}/approve`);
  return response.data;
}

export async function rejectJoinRequest(requestId: string): Promise<void> {
  await api.post(`/users/me/join-requests/${requestId}/reject`);
}

export async function getMyAgency(): Promise<any | null> {
  const response = await api.get('/users/me/agency');
  return response.data;
}

// Get current user data from backend (to refresh localStorage)
export async function getCurrentUserFromApi(): Promise<any> {
  const response = await api.get('/users/me');
  const userData = response.data;
  
  // Update localStorage with fresh data
  if (typeof window !== 'undefined') {
    const currentUser = getCurrentUser();
    const updatedUser = {
      ...currentUser,
      ...userData,
      userType: userData.userType || 'owner', // Ensure userType is set
    };
    localStorage.setItem('user', JSON.stringify(updatedUser));
  }
  
  return userData;
}

export async function getAgency(agencyId: string): Promise<any> {
  const response = await api.get(`/agencies/${agencyId}`);
  return response.data;
}

export async function getAgencyListings(agencyId: string, filters?: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get(`/agencies/${agencyId}/listings`, { params: filters });
  return response.data;
}

// Promotion API functions
export interface PromotionPricing {
  price: number;
  durationDays: number;
  name: string;
  nameAz: string;
  description: string;
  descriptionAz: string;
}

export interface PromotionType {
  HIGHLIGHT: 'HIGHLIGHT';
  FEATURED: 'FEATURED';
  TOP_PLACEMENT: 'TOP_PLACEMENT';
}

export interface Promotion {
  id: string;
  listingId: string;
  type: string;
  startAt: string;
  endAt: string;
  status: string;
  meta?: {
    budget: number;
    impressions: number;
    clicks: number;
  };
}

export interface Transaction {
  id: string;
  userId: string;
  listingId?: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  paymentProvider: string;
  createdAt: string;
  completedAt?: string;
  listing?: ListingResponse;
}

export interface PaymentIntentResponse {
  clientSecret?: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: string;
}

// Get promotion pricing
export async function getPromotionPricing(): Promise<Record<string, PromotionPricing>> {
  const response = await api.get('/listings/promotions/pricing');
  return response.data;
}

// Create promotion payment intent
export async function createPromotionPayment(
  listingId: string,
  promotionType: string,
): Promise<PaymentIntentResponse> {
  const response = await api.post(`/listings/${listingId}/promote`, {
    type: promotionType,
  });
  return response.data;
}

// Get user's transaction history
export async function getMyTransactions(): Promise<Transaction[]> {
  const response = await api.get('/listings/my/transactions');
  return response.data;
}

// Get active promotions for a listing
export async function getListingPromotions(listingId: string): Promise<Promotion[]> {
  const response = await api.get(`/listings/${listingId}/promotions`);
  return response.data;
}

// Deactivate a promotion
export async function deactivatePromotion(promotionId: string): Promise<void> {
  await api.delete(`/listings/promotions/${promotionId}`);
}

// Get featured/promoted listings for homepage
export async function getFeaturedListings(limit: number = 12): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    '/listings/featured',
    { limit },
    async () => {
      const response = await api.get('/listings/featured', { params: { limit } });
      return response.data;
    }
  );
}

export async function getVIPListings(limit: number = 12): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    '/listings/vip',
    { limit },
    async () => {
      const response = await api.get('/listings/vip', { params: { limit } });
      return response.data;
    }
  );
}

export async function getPremiumListings(limit: number = 12): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    '/listings/premium',
    { limit },
    async () => {
      const response = await api.get('/listings/premium', { params: { limit } });
      return response.data;
    }
  );
}

// Agency interfaces
export interface TopAgency {
  id: string;
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  isActive: boolean;
  listingCount: number;
  memberCount: number;
}

// Get top agencies by listing count
export async function getTopAgencies(limit: number = 12): Promise<TopAgency[]> {
  const response = await api.get('/agencies/top', { params: { limit } });
  return response.data;
}

// Get all active agencies
export async function getAllAgencies(): Promise<TopAgency[]> {
  const response = await api.get('/agencies');
  return response.data;
}

// Get all listings from all agency members
export async function getAllAgencyListings(): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get('/agencies/listings/all');
  return response.data;
}

// Residential Complexes interfaces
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

// Get all residential complexes
export async function getResidentialComplexes(): Promise<ResidentialComplex[]> {
  const response = await api.get('/residential-complexes');
  return response.data;
}

// Get featured residential complexes
export async function getFeaturedResidentialComplexes(limit: number = 12): Promise<ResidentialComplex[]> {
  const response = await api.get('/residential-complexes/featured', { params: { limit } });
  return response.data;
}

// Get single residential complex
export async function getResidentialComplex(id: string): Promise<ResidentialComplex> {
  const response = await api.get(`/residential-complexes/${id}`);
  return response.data;
}

// Get listings from a residential complex
export async function getResidentialComplexListings(id: string): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get(`/residential-complexes/${id}/listings`);
  return response.data;
}

// Contact form submission
export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactResponse {
  message: string;
  ticketNumber: string;
}

export async function submitContactForm(data: ContactFormData): Promise<ContactResponse> {
  const response = await api.post('/contact', data);
  return response.data;
}

// Health check function to verify API server is running
export async function checkApiHealth(): Promise<{ status: 'ok' | 'error'; message: string }> {
  try {
    const baseUrl = api.defaults.baseURL?.replace('/api', '') || 'http://localhost:9002';
    // Try to access a simple endpoint (Swagger docs endpoint)
    const response = await axios.get(`${baseUrl}/api/docs`, {
      timeout: 5000,
      validateStatus: () => true, // Accept any status code
    });
    
    if (response.status === 200 || response.status === 301 || response.status === 302) {
      return { status: 'ok', message: 'API server is running' };
    }
    
    return { status: 'error', message: `API server returned status ${response.status}` };
  } catch (error: any) {
    const baseUrl = api.defaults.baseURL?.replace('/api', '') || 'http://localhost:9002';
    if (error.code === 'ECONNREFUSED') {
      console.error('[API Health] ❌ Connection refused');
      console.error(`[API Health] Expected API URL: ${baseUrl}`);
      console.error('[API Health] 💡 To start the API server, run: cd apps/api && npm run start:dev');
      return { 
        status: 'error', 
        message: `Cannot connect to API server at ${baseUrl}. Please ensure the API server is running. Run: cd apps/api && npm run start:dev` 
      };
    }
    
    if (error.code === 'ECONNABORTED') {
      console.error('[API Health] ⏱️ Connection timeout');
      console.error(`[API Health] Expected API URL: ${baseUrl}`);
      return { 
        status: 'error', 
        message: `API server at ${baseUrl} is not responding. It may be down or the database connection is hanging.` 
      };
    }
    
    console.error('[API Health] ❌ Health check failed:', error.message);
    return { 
      status: 'error', 
      message: `API health check failed: ${error.message}` 
    };
  }
}

// REMOVED: Health check on page load - was causing pending requests
// Health check is now only called explicitly when needed
