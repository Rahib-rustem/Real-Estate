import axios from 'axios';
import { ListingResponse, ListingStatus, AuditLog, AuthResponse, OtpRequestDto, OtpVerifyDto, User } from '@apartments/shared';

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
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export async function requestOtp(mobileNumber: string): Promise<{ message: string; otp?: string }> {
  const response = await api.post('/auth/otp/request', { mobileNumber });
  return response.data;
}

export async function verifyOtp(mobileNumber: string, code: string): Promise<AuthResponse> {
  const response = await api.post('/auth/otp/verify', { mobileNumber, code });
  return response.data;
}

export async function checkIsAdmin(): Promise<{ isAdmin: boolean }> {
  const response = await api.get('/admin/me/is-admin');
  return response.data;
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get('/users/me');
  return response.data;
}

export async function getModerationQueue(
  status?: ListingStatus,
): Promise<ListingResponse[]> {
  const response = await api.get('/admin/moderation-queue', {
    params: status ? { status } : {},
  });
  return response.data;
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

