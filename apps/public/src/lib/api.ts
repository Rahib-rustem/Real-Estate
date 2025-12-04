import axios from 'axios';
import {
  ListingResponse,
  PaginatedResponse,
  ListingFilters,
  CreateListingDto,
  LoginDto,
  RegisterDto,
  AuthResponse,
} from '@apartments/shared';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002/api',
  headers: {
    'Content-Type': 'application/json',
  },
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

export async function getListings(
  filters?: ListingFilters,
): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get('/listings', { params: filters });
  return response.data;
}

export async function getListing(id: string): Promise<ListingResponse> {
  const response = await api.get(`/listings/${id}`);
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

// Auth functions
export async function login(loginDto: LoginDto): Promise<AuthResponse> {
  const response = await api.post('/auth/login', loginDto);
  const authData: AuthResponse = response.data;

  // Store tokens in localStorage
  if (typeof window !== 'undefined') {
    localStorage.setItem('authToken', authData.accessToken);
    localStorage.setItem('refreshToken', authData.refreshToken);
    localStorage.setItem('user', JSON.stringify(authData.user));
  }

  return authData;
}

export async function register(registerDto: RegisterDto): Promise<AuthResponse> {
  const response = await api.post('/auth/register', registerDto);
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

