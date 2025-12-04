import axios from 'axios';
import { ListingResponse, ListingStatus, AuditLog } from '@apartments/shared';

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

