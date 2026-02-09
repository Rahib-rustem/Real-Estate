import type { APIRequestContext } from '@playwright/test';
import { env, origins } from './env';

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user?: unknown;
}

export async function loginPublicWithOtp(
  request: APIRequestContext,
  mobileNumber: string,
) {
  const otp = await requestOtpWithRetry(request, mobileNumber);

  const verifyResponse = await request.post(`${env.apiBaseUrl}/auth/otp/verify`, {
    data: { mobileNumber, code: otp },
  });
  if (!verifyResponse.ok()) {
    if (verifyResponse.status() === 401) {
      // OTP can be invalidated by throttling or parallel requests; retry once.
      const retryOtp = await requestOtpWithRetry(request, mobileNumber);
      const retryResponse = await request.post(`${env.apiBaseUrl}/auth/otp/verify`, {
        data: { mobileNumber, code: retryOtp },
      });
      if (!retryResponse.ok()) {
        throw new Error(`Failed to verify OTP for ${mobileNumber}: ${retryResponse.status()}`);
      }
      return retryResponse.json() as Promise<AuthResponse>;
    }
    throw new Error(`Failed to verify OTP for ${mobileNumber}: ${verifyResponse.status()}`);
  }
  return verifyResponse.json() as Promise<AuthResponse>;
}

export async function loginAdmin(
  request: APIRequestContext,
  mobileNumber: string,
  password: string,
) {
  if (env.adminToken) {
    return { accessToken: env.adminToken, refreshToken: '' } as AuthResponse;
  }
  let lastStatus = 0;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await request.post(`${env.apiBaseUrl}/auth/admin/login`, {
      data: { mobileNumber, password },
    });
    lastStatus = response.status();
    if (response.ok()) {
      return response.json() as Promise<AuthResponse>;
    }
    if (lastStatus === 429) {
      const delay = 3000 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }
    throw new Error(`Failed to login admin: ${lastStatus}`);
  }
  throw new Error(`Failed to login admin: ${lastStatus}`);
}

let adminAuthPromise: Promise<AuthResponse> | null = null;
const publicAuthPromises = new Map<string, Promise<AuthResponse>>();

export async function getAdminAuth(
  request: APIRequestContext,
  mobileNumber: string,
  password: string,
) {
  if (!adminAuthPromise) {
    adminAuthPromise = loginAdmin(request, mobileNumber, password);
  }
  return adminAuthPromise;
}

export async function getPublicAuth(
  request: APIRequestContext,
  mobileNumber: string,
) {
  if (mobileNumber === env.agencyMobile && env.agencyToken) {
    return { accessToken: env.agencyToken, refreshToken: '' } as AuthResponse;
  }
  if (mobileNumber === env.complexMobile && env.complexToken) {
    return { accessToken: env.complexToken, refreshToken: '' } as AuthResponse;
  }
  if (!publicAuthPromises.has(mobileNumber)) {
    publicAuthPromises.set(mobileNumber, loginPublicWithOtp(request, mobileNumber));
  }
  return publicAuthPromises.get(mobileNumber)!;
}

export function buildStorageState(
  auth: AuthResponse,
  origin: string,
) {
  const localStorage = [
    { name: 'authToken', value: auth.accessToken },
    { name: 'refreshToken', value: auth.refreshToken || '' },
  ];
  if (auth.user) {
    localStorage.push({ name: 'user', value: JSON.stringify(auth.user) });
  }
  return {
    origins: [
      {
        origin,
        localStorage,
      },
    ],
  };
}

export function publicStorageState(auth: AuthResponse) {
  return buildStorageState(auth, origins.publicOrigin);
}

export function adminStorageState(auth: AuthResponse) {
  return buildStorageState(auth, origins.adminOrigin);
}

/**
 * Request OTP from API. In dev env the API returns { message, otp } so we use otp from response.
 * No SMS required when NODE_ENV !== 'production' and SMS_ENABLED !== 'true'.
 */
async function requestOtpWithRetry(
  request: APIRequestContext,
  mobileNumber: string,
  maxRetries: number = 5,
) {
  let lastStatus = 0;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await request.post(`${env.apiBaseUrl}/auth/otp/request`, {
      data: { mobileNumber },
    });
    lastStatus = response.status();
    if (response.ok()) {
      const payload = await response.json();
      const otp = payload?.otp;
      if (!otp) {
        throw new Error('OTP not returned from API. Ensure SMS is disabled in dev (NODE_ENV !== production, SMS_ENABLED !== true).');
      }
      return otp as string;
    }

    if (lastStatus === 429) {
      const delay = 5000 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, delay));
      continue;
    }

    throw new Error(`Failed to request OTP for ${mobileNumber}: ${lastStatus}`);
  }
  throw new Error(`Failed to request OTP for ${mobileNumber}: ${lastStatus}`);
}
