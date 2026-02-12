/**
 * Batch API Requests
 * Groups multiple API calls into parallel requests for better performance
 */

import axios from 'axios';
import { requestCache } from './request-cache';

const api = axios.create({
  baseURL: (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002').replace(/\/api\/?.*$/, '') + '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds - increased for slow API responses
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

/**
 * Batch multiple API requests in parallel
 */
export async function batchRequests<T extends Record<string, () => Promise<any>>>(
  requests: T
): Promise<{ [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const keys = Object.keys(requests) as Array<keyof T>;
  const promises = keys.map((key) => requests[key]());
  
  const results = await Promise.allSettled(promises);
  
  const output = {} as { [K in keyof T]: Awaited<ReturnType<T[K]>> };
  
  results.forEach((result, index) => {
    const key = keys[index];
    if (result.status === 'fulfilled') {
      output[key] = result.value;
    } else {
      // Return null for failed requests (components should handle this)
      output[key] = null as any;
      console.error(`[Batch] Request failed for ${String(key)}:`, result.reason);
    }
  });
  
  return output;
}

/**
 * Cached API request with deduplication
 */
export async function cachedRequest<T>(
  url: string,
  params?: any,
  fetcher?: () => Promise<T>
): Promise<T> {
  // Check cache first
  const cached = requestCache.get(url, params);
  if (cached !== null) {
    return cached;
  }

  // Use provided fetcher or default axios get
  const fetchFn = fetcher || (() => api.get(url, { params }).then(res => res.data));
  
  // Get or create promise (deduplication)
  return requestCache.getOrCreatePromise(url, params, fetchFn);
}

/**
 * Homepage data fetcher - loads all homepage data in parallel
 */
export async function fetchHomepageData() {
  return batchRequests({
    vip: () => cachedRequest('/listings/vip', { limit: 12 }),
    premium: () => cachedRequest('/listings/premium', { limit: 12 }),
    featured: () => cachedRequest('/listings/featured', { limit: 12 }),
    cities: () => cachedRequest('/locations/cities'),
    metroStations: () => cachedRequest('/locations/metro-stations'),
    landmarks: () => cachedRequest('/locations/landmarks'),
  });
}

