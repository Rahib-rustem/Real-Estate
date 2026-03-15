import axios from "axios";
import {
  ListingResponse,
  PaginatedResponse,
  ListingFilters,
  CreateListingDto,
  AuthResponse,
  MediaType,
  MediaUploadResponse,
  CompleteMediaUploadDto,
} from "@/lib/apartments-shared";

// Re-export types used by consumers
export type { ListingResponse };
import { requestCache } from "./request-cache";

// Safe JSON parse - prevents "Unexpected end of JSON input" during build when API returns empty body
function safeParseJson(data: unknown): unknown {
  if (data == null || data === "") return {};
  if (typeof data !== "string") return data;
  const trimmed = String(data).trim();
  if (trimmed === "") return {};
  try {
    return JSON.parse(data as string);
  } catch {
    return {};
  }
}

// In browser use relative /api/v1 so Next.js rewrites proxy to backend (avoids CORS/preflight).
const api = axios.create({
  baseURL:
    typeof window !== "undefined"
      ? "/api/v1"
      : (process.env.NEXT_PUBLIC_API_URL || "http://localhost:9002").replace(
          /\/api\/?.*$/,
          "",
        ) + "/api/v1",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 seconds - increased for slow API responses
  // Enable HTTP keep-alive for connection reuse
  maxRedirects: 5,
  validateStatus: (status) => status < 500, // Don't throw on 4xx errors
  transformResponse: [(data) => safeParseJson(data)],
});

// Add auth token to requests
api.interceptors.request.use(
  (config) => {
    // FormData: must NOT set Content-Type - browser sets multipart/form-data with boundary.
    // Default Content-Type: application/json breaks file upload parsing on server.
    if (config.data instanceof FormData) {
      delete (config.headers as Record<string, unknown>)["Content-Type"];
    }

    if (typeof window !== "undefined") {
      const token = localStorage.getItem("authToken");
      // Only add token if it exists and is not 'undefined' or 'null' string
      if (
        token &&
        token !== "undefined" &&
        token !== "null" &&
        token.trim() !== ""
      ) {
        config.headers.Authorization = `Bearer ${token}`;
        // Log token info in dev for debugging
        if (process.env.NODE_ENV === "development") {
          console.log(
            `[API] 🔐 Adding auth token (length: ${token.length}) to ${config.method?.toUpperCase()} ${config.url}`,
          );
        }
      } else {
        // No valid token
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[API] 🔓 No valid token for ${config.method?.toUpperCase()} ${config.url}`,
            {
              tokenExists: !!token,
              tokenValue: token ? `"${token.substring(0, 20)}..."` : "null",
            },
          );
        }
        if (token && (token === "undefined" || token === "null")) {
          // Clean up invalid token
          console.warn("[API] Invalid token found, removing from localStorage");
          localStorage.removeItem("authToken");
          localStorage.removeItem("refreshToken");
          localStorage.removeItem("user");
        }
      }
    }

    // Log request for debugging (only in dev)
    if (process.env.NODE_ENV === "development") {
      const hasAuth = config.headers.Authorization ? "🔐" : "🔓";
      console.log(
        `[API] ${hasAuth} ${config.method?.toUpperCase()} ${config.url}`,
        config.params || "",
      );
    }
    return config;
  },
  (error) => {
    console.error("[API] Request error:", error);
    return Promise.reject(error);
  },
);

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    // Log successful responses in development
    if (process.env.NODE_ENV === "development") {
      console.log(
        `[API] ✅ ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`,
      );
    }
    return response;
  },
  (error) => {
    const config = error.config as typeof error.config & {
      __retryCount?: number;
    };
    const method = config?.method?.toUpperCase() || "GET";
    const isNetworkError = error.message === "Network Error" || !error.response;
    const shouldRetry = isNetworkError && method === "GET";

    if (config && shouldRetry) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < 1) {
        config.__retryCount += 1;
        return new Promise((resolve) => setTimeout(resolve, 800)).then(() =>
          api.request(config),
        );
      }
    }

    const url = error.config?.url || "unknown";
    const baseUrl =
      api.defaults.baseURL?.replace("/api", "") || "http://localhost:9002";
    const fullUrl = `${api.defaults.baseURL}${url}`;

    // Handle aborted requests (timeout or cancellation)
    if (
      error.code === "ECONNABORTED" ||
      error.name === "AbortError" ||
      error.message === "canceled"
    ) {
      console.error(`[API] ⏱️ Request aborted/timeout: ${method} ${fullUrl}`);
      return Promise.reject(
        new Error(
          `Request timeout: API server at ${baseUrl} is not responding. Please ensure the API server is running.`,
        ),
      );
    }

    if (error.code === "ECONNABORTED") {
      console.error(`[API] ⏱️ Request timeout: ${method} ${fullUrl}`);
      console.error("[API] Base URL:", api.defaults.baseURL);
      console.error("[API] Full URL:", fullUrl);
      console.error("[API] ⚠️ This usually means:");
      console.error("  1. API server is not running");
      console.error("  2. Database connection is hanging");
      console.error("  3. Network connectivity issues");
      console.error(`[API] 🔍 Please check: ${baseUrl}/api/docs`);
      console.error(`[API] 🔍 Or verify API is running: ${baseUrl}`);
      console.error(
        "[API] 💡 To start the API server, run: cd apps/api && npm run start:dev",
      );
      return Promise.reject(
        new Error(
          `Request timeout: API server at ${baseUrl} is not responding. Please ensure the API server is running.`,
        ),
      );
    }

    if (error.message === "Network Error" || !error.response) {
      // Check if it's a connection refused error
      if (
        error.code === "ECONNREFUSED" ||
        error.message.includes("Failed to fetch") ||
        error.message.includes("NetworkError")
      ) {
        console.error(`[API] 🌐 Connection refused: ${method} ${fullUrl}`);
        console.error("[API] Base URL:", api.defaults.baseURL);
        console.error("[API] Full URL:", fullUrl);
        console.error(
          "[API] ⚠️ The API server is not running or not accessible",
        );
        console.error(`[API] 🔍 Expected API URL: ${baseUrl}`);
        console.error(
          "[API] 💡 To start the API server, run: cd apps/api && npm run start:dev",
        );
        return Promise.reject(
          new Error(
            `Cannot connect to API server at ${baseUrl}. Please ensure the API server is running.`,
          ),
        );
      }

      console.error(`[API] 🌐 Network error: ${method} ${fullUrl}`);
      console.error("[API] Base URL:", api.defaults.baseURL);
      console.error("[API] Full URL:", fullUrl);
      console.error(
        "[API] ⚠️ This can mean: (1) API server is not running, (2) CORS blocking the request – ensure the API allows your app origin (e.g. CORS_ORIGIN_DEV in apps/api .env)",
      );
      console.error(`[API] 🔍 Verify API is running: ${baseUrl}/api/docs`);
      console.error("[API] 💡 Start API: cd apps/api && npm run start:dev");
      return Promise.reject(
        new Error(
          `Network error: Cannot reach API at ${baseUrl}. Check the API is running and CORS allows your app origin (see console).`,
        ),
      );
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      const url = error.config?.url || "unknown";
      const method = error.config?.method?.toUpperCase() || "GET";
      console.warn(`[API] 401 Unauthorized for ${method} ${url}`);

      // Only clear auth if it's not an auth endpoint (to avoid clearing during OTP verification)
      // Also don't clear for /users/me if we just logged in (might be a new user setup issue)
      // Don't clear for /auth/otp/verify - OTP errors are expected and shouldn't clear existing auth
      const isAuthEndpoint = url.includes("/auth/");
      const isOtpVerifyEndpoint = url.includes("/auth/otp/verify");
      const isUserMeEndpoint = url.includes("/users/me");
      const shouldClearAuth = !isAuthEndpoint && !isUserMeEndpoint;

      // Special handling for OTP verify endpoint - never clear auth on 401
      // This endpoint returns 401 for expired/wrong OTP, but user might already be logged in
      if (isOtpVerifyEndpoint) {
        console.warn(
          `[API] 401 for /auth/otp/verify - OTP expired/wrong, but not clearing existing auth`,
        );
        return Promise.reject(error);
      }

      if (shouldClearAuth && typeof window !== "undefined") {
        const token = localStorage.getItem("authToken");
        console.warn(
          `[API] Clearing auth data due to 401. Token was: ${token ? `present (length: ${token.length})` : "missing"}`,
        );
        localStorage.removeItem("authToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
      } else if (isUserMeEndpoint) {
        console.warn(
          `[API] 401 for /users/me - might be new user, keeping token`,
        );
      }
    }

    // Log other errors
    if (error.response) {
      console.error(
        `[API] ❌ ${method} ${fullUrl} - ${error.response.status}:`,
        error.response.data,
      );
    } else {
      console.error(`[API] ❌ ${method} ${fullUrl}:`, error.message);
      console.error("[API] Error code:", error.code);
      console.error("[API] Error stack:", error.stack);
    }

    return Promise.reject(error);
  },
);

export async function getListings(
  filters?: ListingFilters,
): Promise<PaginatedResponse<ListingResponse>> {
  // Use cached request for deduplication
  return requestCache.getOrCreatePromise("/listings", filters, async () => {
    const response = await api.get("/listings", { params: filters });
    const data = response.data as
      | PaginatedResponse<ListingResponse>
      | Record<string, unknown>;
    return Array.isArray(data?.data)
      ? (data as PaginatedResponse<ListingResponse>)
      : { data: [], total: 0, page: 1, limit: 0, totalPages: 0 };
  });
}

export async function getListing(
  id: string,
  skipViewCount: boolean = false,
): Promise<ListingResponse> {
  const response = await api.get<ListingResponse>(`/listings/${id}`, {
    params: skipViewCount ? { skipViewCount: "true" } : undefined,
  });
  if (response.status === 404 || !response.data?.id) {
    const err = new Error("Listing not found") as Error & {
      response?: { status: number };
    };
    err.response = { status: response.status };
    throw err;
  }
  return response.data;
}

export async function createListing(
  dto: CreateListingDto,
): Promise<ListingResponse> {
  // Verify token is available before making request
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("authToken");
    if (
      !token ||
      token === "undefined" ||
      token === "null" ||
      token.trim() === ""
    ) {
      console.error("[createListing] No valid token found in localStorage");
      const error: any = new Error(
        "Autentifikasiya tokeni tapılmadı. Zəhmət olmasa yenidən giriş edin.",
      );
      error.response = {
        data: {
          message:
            "Autentifikasiya tokeni tapılmadı. Zəhmət olmasa yenidən giriş edin.",
          messageAz:
            "Autentifikasiya tokeni tapılmadı. Zəhmət olmasa yenidən giriş edin.",
        },
        status: 401,
        statusText: "Unauthorized",
      };
      throw error;
    }
    console.log("[createListing] Token found, making authenticated request");
  }

  const response = await api.post("/listings", dto);

  // Check if the response is an error (4xx or 5xx)
  // Since validateStatus allows < 500, we need to manually check for error statuses
  if (response.status >= 400) {
    // Create an error object that matches axios error structure
    const error: any = new Error(
      response.data?.message || "Failed to create listing",
    );
    error.response = {
      data: response.data,
      status: response.status,
      statusText: response.statusText,
    };
    throw error;
  }

  const listing = response.data;

  // Note: Listings are created with final status (PENDING/PUBLISHED/REJECTED) based on validation and user tier
  // No need to call submitForApproval - that's only for DRAFT listings
  // The listing is already in the correct state for moderation queue

  return listing;
}

// Listing Payment API functions (bina.az model)
export interface ListingPaymentCheck {
  requiresPayment: boolean;
  reason:
    | "free_listing"
    | "agency_package"
    | "individual_agent_package"
    | "trial"
    | "payment_required"
    | "blocked";
  price?: number;
  canPayFromBalance?: boolean;
  currentBalance?: number;
  agencyListingQuota?: number;
  /** Fərdi agent: qalan elan sayı */
  individualAgentListingQuota?: number;
  freeListingExpiresAt?: string;
  trialEndsAt?: string;
  trialRemaining?: number;
  trialQuota?: number;
  blockedReason?: string;
  blockedReasonAz?: string;
}

/** Event dispatched after listing creation to refresh balance/quota displays */
export const REFRESH_BALANCE_EVENT = "refreshBalance";

export interface ListingPaymentResult {
  success: boolean;
  paymentMethod:
    | "free"
    | "personal_balance"
    | "agency_package"
    | "direct_payment";
  amountPaid?: number;
  transactionId?: string;
}

export interface ListingPaymentStats {
  totalListings: number;
  paidListings: number;
  freeListingsUsed: number;
  lastFreeListingAt: string | null;
  nextFreeListingAt: string | null;
  canUseFreeNow: boolean;
}

export interface ListingPricing {
  freeListingPeriodDays: number;
  listingPrice: number;
  description: string;
  descriptionEn: string;
}

export async function checkListingPaymentStatus(): Promise<ListingPaymentCheck> {
  const response = await api.get<ListingPaymentCheck>(
    "/listings/my/listing-payment-status",
    {
      params: { _t: Date.now() }, // Cache-bust to ensure fresh data after listing creation
    },
  );
  if (response.status >= 400) {
    throw new Error(
      (response.data as any)?.message || "Failed to check payment status",
    );
  }
  return response.data;
}

export async function getListingPaymentStats(): Promise<ListingPaymentStats> {
  const response = await api.get<ListingPaymentStats>(
    "/listings/my/listing-payment-stats",
  );
  if (response.status >= 400) {
    throw new Error(
      (response.data as any)?.message || "Failed to get payment stats",
    );
  }
  return response.data;
}

export async function getListingPricing(): Promise<ListingPricing> {
  const response = await api.get<ListingPricing>("/listings/listing-pricing");
  if (response.status >= 400) {
    throw new Error((response.data as any)?.message || "Failed to get pricing");
  }
  return response.data;
}

export async function processListingPayment(
  paymentMethod: "free" | "personal_balance" | "agency_package",
): Promise<ListingPaymentResult> {
  const response = await api.post<ListingPaymentResult>(
    "/listings/my/process-listing-payment",
    {
      paymentMethod,
    },
  );
  if (response.status >= 400) {
    const error: any = new Error(
      (response.data as any)?.message || "Payment processing failed",
    );
    error.response = response;
    throw error;
  }
  return response.data;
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
  return requestCache.getOrCreatePromise("/locations/cities", {}, async () => {
    const response = await api.get("/locations/cities");
    return response.data;
  });
}

export async function getDistrictsByCity(cityId: string): Promise<District[]> {
  return requestCache.getOrCreatePromise(
    `/locations/cities/${cityId}/districts`,
    {},
    async () => {
      const response = await api.get(`/locations/cities/${cityId}/districts`);
      return response.data;
    },
  );
}

export async function getTownshipsByDistrict(
  districtId: string,
): Promise<Township[]> {
  return requestCache.getOrCreatePromise(
    `/locations/districts/${districtId}/townships`,
    {},
    async () => {
      const response = await api.get(
        `/locations/districts/${districtId}/townships`,
      );
      return response.data;
    },
  );
}

export async function getTownshipsByCity(cityId: string): Promise<Township[]> {
  return requestCache.getOrCreatePromise(
    `/locations/cities/${cityId}/townships`,
    {},
    async () => {
      const response = await api.get(`/locations/cities/${cityId}/townships`);
      return response.data;
    },
  );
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
    "/locations/metro-stations",
    {},
    async () => {
      const response = await api.get("/locations/metro-stations");
      return response.data;
    },
  );
}

export async function getAllLandmarks(): Promise<Landmark[]> {
  return requestCache.getOrCreatePromise(
    "/locations/landmarks",
    {},
    async () => {
      const response = await api.get("/locations/landmarks");
      return response.data;
    },
  );
}

export async function cityHasDistrictsOrTownships(
  cityId: string,
): Promise<boolean> {
  const response = await api.get(`/locations/cities/${cityId}/has-locations`);
  return response.data.hasLocations;
}

// Auth functions
export async function requestOtp(
  mobileNumber: string,
): Promise<{ message: string; otp?: string }> {
  const response = await api.post("/auth/otp/request", { mobileNumber });
  return response.data;
}

export async function verifyOtp(
  mobileNumber: string,
  code: string,
  userType?: "owner" | "agent",
  firstName?: string,
  lastName?: string,
  email?: string,
): Promise<AuthResponse> {
  try {
    const response = await api.post("/auth/otp/verify", {
      mobileNumber,
      code,
      userType,
      firstName,
      lastName,
      email,
    });
    const authData: AuthResponse = response.data;

    // Only store tokens if we have valid data
    if (authData.accessToken && authData.user) {
      if (typeof window !== "undefined") {
        // Validate token before saving
        if (
          authData.accessToken &&
          authData.accessToken !== "undefined" &&
          authData.accessToken !== "null"
        ) {
          localStorage.setItem("authToken", authData.accessToken);
          localStorage.setItem("refreshToken", authData.refreshToken || "");
          localStorage.setItem("user", JSON.stringify(authData.user));

          // Verify it was saved correctly
          const savedToken = localStorage.getItem("authToken");
          if (!savedToken || savedToken !== authData.accessToken) {
            console.error("[verifyOtp] Failed to save token to localStorage");
            throw new Error("Failed to save authentication token");
          }
          console.log("[verifyOtp] Token saved successfully");

          // Dispatch custom event to notify components (like Header) of auth state change
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("authStateChanged"));
          }
        } else {
          console.error("[verifyOtp] Invalid token received from server");
          throw new Error("Invalid authentication token received");
        }
      }
    } else {
      // Invalid response - clear any existing auth data
      if (typeof window !== "undefined") {
        localStorage.removeItem("authToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
      }
      throw new Error(
        "Invalid authentication response: missing token or user data",
      );
    }

    return authData;
  } catch (error: any) {
    // On error, clear any partial/invalid localStorage data
    if (typeof window !== "undefined") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
    }
    throw error;
  }
}

export function logout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");

    // Dispatch custom event to notify components (like Header) of auth state change
    window.dispatchEvent(new Event("authStateChanged"));
  }
}

export function isLoggedIn(): boolean {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("authToken");
    // Check if token exists and is not 'undefined' string
    if (!token || token === "undefined" || token === "null") {
      // Clean up invalid localStorage entries
      if (
        localStorage.getItem("user") ||
        localStorage.getItem("refreshToken")
      ) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
      }
      return false;
    }
    return true;
  }
  return false;
}

export function getCurrentUser() {
  if (typeof window !== "undefined") {
    const userStr = localStorage.getItem("user");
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

export async function getMyListings(filters?: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get("/listings/my/listings", { params: filters });
  return response.data;
}

/** Pay for a PAYMENT_PENDING listing (deduct balance and publish). */
export async function payForListing(
  listingId: string,
): Promise<ListingResponse> {
  const response = await api.post(`/listings/${listingId}/pay`);
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Ödəniş həyata keçirilə bilmədi";
    throw new Error(message);
  }
  return response.data;
}

// Media upload functions
export async function generateUploadUrl(
  listingId: string,
  type: MediaType,
  mimeType: string,
): Promise<MediaUploadResponse> {
  const response = await api.post("/media/upload-url", {
    listingId,
    type,
    mimeType,
  });
  return response.data;
}

export async function uploadFileToS3(
  uploadUrl: string,
  file: File,
): Promise<void> {
  await axios.put(uploadUrl, file, {
    headers: {
      "Content-Type": file.type,
    },
  });
}

/**
 * Upload image via API proxy (avoids CORS with direct MinIO uploads).
 * Use this instead of generateUploadUrl + uploadFileToS3 + completeMediaUpload.
 */
export async function uploadImageViaApi(
  listingId: string,
  file: File,
  isPrimary: boolean,
): Promise<{ mediaId: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("listingId", listingId);
  formData.append("isPrimary", String(isPrimary));

  const response = await api.post("/media/upload", formData, {
    timeout: 60000,
  });

  if (response.status >= 400) {
    const msg =
      (response.data as any)?.messageAz ||
      (response.data as any)?.message ||
      "Upload failed";
    throw new Error(msg);
  }
  return response.data;
}

export async function completeMediaUpload(
  dto: CompleteMediaUploadDto,
): Promise<void> {
  console.log("[Frontend] Calling completeMediaUpload:", dto);
  try {
    const response = await api.post("/media/complete", dto);
    console.log("[Frontend] completeMediaUpload succeeded:", response.data);
    return response.data;
  } catch (error: any) {
    console.error(
      "[Frontend] completeMediaUpload failed:",
      error?.response?.data || error,
    );
    throw error;
  }
}

// TUS Resumable Upload functions for large videos
export interface TusUploadResult {
  uploadId: string;
  uploadUrl: string;
  mediaId: string;
}

export interface TusUploadProgress {
  bytesUploaded: number;
  bytesTotal: number;
  percentage: number;
}

/**
 * Video edit options for server-side processing
 */
export interface VideoEditsPayload {
  trimStart?: number;
  trimEnd?: number;
  overlayText?: string;
  textPosition?: string;
  textStyle?: string;
  textColor?: string;
  effect?: string;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  muteOriginal?: boolean;
  musicVolume?: number;
  addMusic?: boolean;
  musicUrl?: string;
  rotate?: number;
  flip?: string;
  speed?: number;
  aspectRatio?: string;
  crop?: { x: number; y: number; width: number; height: number };
  overlayElements?: {
    id: string;
    type: "text" | "drawing" | "icon" | "emoji";
    x: number;
    y: number;
    text?: string;
    fontSize?: number;
    color?: string;
    bold?: boolean;
    italic?: boolean;
    pathData?: string;
    strokeColor?: string;
    strokeWidth?: number;
    iconId?: string;
    scale?: number;
    emoji?: string;
    emojiUnified?: string;
  }[];
  overlayCanvasWidth?: number;
  overlayCanvasHeight?: number;
}

/**
 * Base64 encode UTF-8 string (btoa only supports Latin1, fails on Unicode)
 */
function base64EncodeUtf8(str: string): string {
  return btoa(unescape(encodeURIComponent(str)));
}

/**
 * Create a TUS upload for large video files
 */
export async function createTusUpload(
  listingId: string,
  file: File,
  mediaType: MediaType = MediaType.VIDEO,
  videoEdits?: VideoEditsPayload,
): Promise<TusUploadResult> {
  const metadataItems = [
    `listingId ${base64EncodeUtf8(listingId)}`,
    `mediaType ${base64EncodeUtf8(mediaType)}`,
    `mimeType ${base64EncodeUtf8(file.type)}`,
    `filename ${base64EncodeUtf8(file.name)}`,
  ];

  const metadataHeader = metadataItems.join(",");

  console.log("[TUS] Creating upload:", {
    listingId,
    mediaType,
    mimeType: file.type,
    filename: file.name,
    size: file.size,
    hasVideoEdits: !!videoEdits,
  });

  // Send videoEdits in the POST body (not header) to avoid 431 header-too-large errors
  const response = await api.post(
    "/media/tus",
    videoEdits ? { videoEdits } : undefined,
    {
      headers: {
        "Content-Type": "application/json",
        "Tus-Resumable": "1.0.0",
        "Upload-Length": file.size.toString(),
        "Upload-Metadata": metadataHeader,
      },
    },
  );

  if (response.status !== 201) {
    const errMsg =
      (response.data as any)?.error ||
      response.statusText ||
      "TUS create failed";
    throw new Error(errMsg);
  }

  const data = response.data as {
    uploadId?: string;
    uploadUrl?: string;
    mediaId?: string;
  };
  const uploadId =
    data?.uploadId ??
    (data?.uploadUrl ? data.uploadUrl.split("/").pop() : null);
  if (!uploadId || uploadId === "undefined") {
    throw new Error("TUS create did not return uploadId");
  }

  return {
    uploadId,
    uploadUrl: data.uploadUrl || `/api/v1/media/tus/${uploadId}`,
    mediaId: data.mediaId || uploadId,
  };
}

/**
 * Upload video using TUS protocol with progress tracking
 * Supports pause/resume on network failure
 */
export async function uploadVideoWithTus(
  listingId: string,
  file: File,
  onProgress?: (progress: TusUploadProgress) => void,
  signal?: AbortSignal,
  videoEdits?: VideoEditsPayload,
): Promise<{ mediaId: string }> {
  const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks

  // Create upload with video edits
  const result = await createTusUpload(
    listingId,
    file,
    MediaType.VIDEO,
    videoEdits,
  );
  const { uploadId, mediaId } = result;
  if (!uploadId) {
    throw new Error("TUS create failed: no uploadId returned");
  }
  console.log(`[TUS] Created upload: ${uploadId}, mediaId: ${mediaId}`);

  let offset = 0;

  while (offset < file.size) {
    if (signal?.aborted) {
      throw new Error("Upload cancelled");
    }

    const chunk = file.slice(offset, offset + CHUNK_SIZE);
    const chunkBuffer = await chunk.arrayBuffer();

    const response = await fetch(
      `${api.defaults.baseURL}/media/tus/${uploadId}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
          "Tus-Resumable": "1.0.0",
          "Upload-Offset": offset.toString(),
          "Content-Type": "application/offset+octet-stream",
        },
        body: chunkBuffer,
        signal,
      },
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || "Upload failed");
    }

    const newOffset = response.headers.get("Upload-Offset");
    offset = newOffset
      ? parseInt(newOffset, 10)
      : offset + chunkBuffer.byteLength;

    onProgress?.({
      bytesUploaded: offset,
      bytesTotal: file.size,
      percentage: Math.round((offset / file.size) * 100),
    });

    console.log(`[TUS] Progress: ${Math.round((offset / file.size) * 100)}%`);
  }

  console.log(`[TUS] Upload complete: ${mediaId}`);
  return { mediaId };
}

/**
 * Get random background music options for video editor
 */
export async function getBackgroundMusicOptions(
  count = 6,
  category?: string,
): Promise<{
  tracks: {
    id: string;
    url: string;
    name: string;
    durationSeconds: number | null;
    category: string;
  }[];
}> {
  const params: any = { count };
  if (category) params.category = category;
  const response = await api.get("/media/background-music/options", { params });
  return response.data;
}

export async function getBackgroundMusicCategories(): Promise<{
  categories: { category: string; count: number }[];
}> {
  const response = await api.get("/media/background-music/categories");
  return response.data;
}

/**
 * Cancel a TUS upload
 */
export async function cancelTusUpload(uploadId: string): Promise<void> {
  await api.delete(`/media/tus/${uploadId}`, {
    headers: {
      "Tus-Resumable": "1.0.0",
    },
  });
}

// Profile functions
export async function updateProfile(profileData: {
  firstName?: string;
  lastName?: string;
  email?: string;
}): Promise<any> {
  const response = await api.put("/users/me/profile", profileData);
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
  sortDate?: number; // Timestamp for sorting notifications
}

export async function getListingNotifications(): Promise<
  ListingNotification[]
> {
  // Get user's listings that were recently approved or rejected
  // Increase limit and don't filter by status to get all listings
  const response = await api.get("/listings/my/listings", {
    params: { page: 1, limit: 100 }, // API max is 100, use that to get all recent listings
  });
  const listings = response.data.data || [];

  // Calculate date threshold once (reused for rejected and pending listings)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Process listings in a single pass for better performance
  const rejectedListings: ListingNotification[] = [];
  const approvedListings: ListingNotification[] = [];
  const pendingListings: ListingNotification[] = [];

  for (const listing of listings) {
    const status = listing.status;

    if (status === "rejected") {
      // Include rejected listings from the last 30 days (sync or async rejections)
      const createdAt = new Date(listing.createdAt);
      const updatedAt = listing.updatedAt
        ? new Date(listing.updatedAt)
        : createdAt;

      if (createdAt > thirtyDaysAgo || updatedAt > thirtyDaysAgo) {
        rejectedListings.push({
          id: listing.id,
          listingId: listing.id,
          title: listing.title,
          status: listing.status,
          publishedAt: listing.publishedAt,
          rejectionReason:
            listing.rejectionReason || listing.rejection_reason || null,
          updatedAt: listing.updatedAt || listing.createdAt,
          createdAt: listing.createdAt,
          sortDate: listing.updatedAt
            ? new Date(listing.updatedAt).getTime()
            : new Date(listing.createdAt).getTime(),
        });
      }
    } else if (status === "approved" || status === "published") {
      // Include ALL published/approved listings
      approvedListings.push({
        id: listing.id,
        listingId: listing.id,
        title: listing.title,
        status: listing.status,
        publishedAt: listing.publishedAt,
        rejectionReason: null,
        updatedAt:
          listing.publishedAt || listing.updatedAt || listing.createdAt,
        createdAt: listing.createdAt,
        sortDate: listing.publishedAt
          ? new Date(listing.publishedAt).getTime()
          : listing.updatedAt
            ? new Date(listing.updatedAt).getTime()
            : new Date(listing.createdAt).getTime(),
      });
    } else if (status === "payment_pending") {
      // Approved but awaiting payment - show in notifications with link to cabinet Ödəniş gözləyir
      const updatedAt = listing.updatedAt || listing.createdAt;
      pendingListings.push({
        id: listing.id,
        listingId: listing.id,
        title: listing.title,
        status: "payment_pending",
        publishedAt: null,
        rejectionReason: null,
        updatedAt,
        createdAt: listing.createdAt,
        sortDate: new Date(updatedAt).getTime(),
      });
    } else if (status === "pending") {
      // Include pending listings from the last 30 days
      const createdAt = new Date(listing.createdAt);
      if (createdAt > thirtyDaysAgo) {
        pendingListings.push({
          id: listing.id,
          listingId: listing.id,
          title: listing.title,
          status: listing.status,
          publishedAt: listing.publishedAt,
          rejectionReason: null,
          updatedAt: listing.createdAt,
          createdAt: listing.createdAt,
          sortDate: new Date(listing.createdAt).getTime(),
        });
      }
    }
  }

  // Combine all notifications (payment_pending is in pendingListings with status 'payment_pending')
  const allNotifications = [
    ...rejectedListings,
    ...approvedListings,
    ...pendingListings,
  ];

  // Sort by most recent first, regardless of status
  // The last action (success or error) should always appear at the top
  return allNotifications.sort((a: any, b: any) => {
    // Simply sort by sortDate (most recent first) - no status priority
    // This ensures the most recent notification (whether success or error) appears first
    return b.sortDate - a.sortDate;
  });
}

export function getUnreadNotificationsCount(
  notifications: ListingNotification[],
): number {
  // Check localStorage for last viewed timestamp
  if (typeof window === "undefined") return 0;

  const lastViewed = localStorage.getItem("notificationsLastViewed");
  const lastViewedTime = lastViewed ? new Date(lastViewed) : new Date(0);

  // Count notifications that were created/updated after last viewed
  // Use updatedAt for comparison, but also check createdAt for very recent listings
  // This ensures newly created and immediately published listings are counted as unread
  return notifications.filter((n) => {
    const updatedAt = new Date(n.updatedAt);
    const createdAt = new Date(n.createdAt);
    // Consider unread if either updatedAt or createdAt is after lastViewedTime
    return updatedAt > lastViewedTime || createdAt > lastViewedTime;
  }).length;
}

export function markNotificationsAsViewed(): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("notificationsLastViewed", new Date().toISOString());
  }
}

// Join request functions for agents
export async function getMyJoinRequests(): Promise<any[]> {
  console.log("[API] getMyJoinRequests called");
  console.log("[API] Auth token exists:", !!localStorage.getItem("authToken"));

  try {
    const response = await api.get("/users/me/join-requests");
    console.log("[API] ✅ Response status:", response.status);
    console.log("[API] ✅ Response data:", response.data);
    return response.data;
  } catch (error: any) {
    console.error("[API] ❌ Error in getMyJoinRequests:", error);
    console.error("[API] Error response:", error.response);
    throw error;
  }
}

export async function approveJoinRequest(requestId: string): Promise<any> {
  const response = await api.post(
    `/users/me/join-requests/${requestId}/approve`,
  );
  return response.data;
}

export async function rejectJoinRequest(requestId: string): Promise<void> {
  await api.post(`/users/me/join-requests/${requestId}/reject`);
}

export async function getMyAgency(): Promise<any | null> {
  const response = await api.get("/users/me/agency");
  return response.data;
}

export async function getMyComplex(): Promise<any | null> {
  try {
    const response = await api.get("/business/my-complex");
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// Get current user data from backend (to refresh localStorage)
export async function getCurrentUserFromApi(): Promise<any> {
  // Verify token exists before making request
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("authToken");
    if (!token || token === "undefined" || token === "null") {
      console.warn(
        "[getCurrentUserFromApi] No token available, skipping API call",
      );
      return null;
    }
  }

  try {
    const response = await api.get("/users/me");
    const userData = response.data;

    // Verify token is still there after API call (in case interceptor cleared it)
    if (typeof window !== "undefined") {
      const tokenAfterCall = localStorage.getItem("authToken");
      if (
        !tokenAfterCall ||
        tokenAfterCall === "undefined" ||
        tokenAfterCall === "null"
      ) {
        console.error(
          "[getCurrentUserFromApi] Token was cleared during API call! This should not happen.",
        );
        // Don't update user if token was lost
        return null;
      }
    }

    // Update localStorage with fresh data
    if (typeof window !== "undefined") {
      const currentUser = getCurrentUser();
      const updatedUser = {
        ...currentUser,
        ...userData,
        userType: userData.userType || "owner", // Ensure userType is set
      };
      localStorage.setItem("user", JSON.stringify(updatedUser));

      // Dispatch custom event to notify components (like Header) of auth state change
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("authStateChanged"));
      }
    }

    return userData;
  } catch (error: any) {
    // If we get 401, check if token is still there
    if (error.response?.status === 401) {
      console.warn(
        "[getCurrentUserFromApi] Got 401, but this might be expected for new users",
      );
      // Don't clear token here - let the caller handle it
      // The response interceptor will handle clearing if needed
    }
    console.error("[getCurrentUserFromApi] Error fetching user:", error);
    throw error;
  }
}

export async function getAgency(agencyId: string): Promise<any> {
  const response = await api.get(`/agencies/${agencyId}`);
  return response.data;
}

export async function getAgencyListings(
  agencyId: string,
  filters?: ListingFilters,
): Promise<PaginatedResponse<ListingResponse>> {
  const response = await api.get(`/agencies/${agencyId}/listings`, {
    params: filters,
  });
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
  HIGHLIGHT: "HIGHLIGHT";
  FEATURED: "FEATURED";
  TOP_PLACEMENT: "TOP_PLACEMENT";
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
export async function getPromotionPricing(): Promise<
  Record<string, PromotionPricing>
> {
  const response = await api.get("/listings/promotions/pricing");
  return response.data;
}

// Create promotion payment intent
export async function createPromotionPayment(
  listingId: string,
  promotionType: string,
  options?: {
    paymentMethod?: "bank_card" | "portmanat" | "personal_balance";
  },
): Promise<
  PaymentIntentResponse & {
    paidWithServiceBalance?: boolean;
    paidWithPersonalBalance?: boolean;
    promotion?: any;
  }
> {
  const normalizedType =
    promotionType === "HIGHLIGHT"
      ? "highlight"
      : promotionType === "FEATURED"
        ? "featured"
        : promotionType === "TOP_PLACEMENT"
          ? "top_placement"
          : promotionType;
  const response = await api.post(`/listings/${listingId}/promote`, {
    type: normalizedType,
    paymentMethod: options?.paymentMethod,
  });
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Promosyon üçün ödəniş mümkün olmadı";
    throw new Error(message);
  }
  return response.data;
}

// Get user's transaction history
export async function getMyTransactions(
  signal?: AbortSignal,
): Promise<Transaction[]> {
  const response = await api.get("/listings/my/transactions", { signal });
  return response.data;
}

// Get active promotions for a listing
export async function getListingPromotions(
  listingId: string,
): Promise<Promotion[]> {
  const response = await api.get(`/listings/${listingId}/promotions`);
  return response.data;
}

// Deactivate a promotion
export async function deactivatePromotion(promotionId: string): Promise<void> {
  await api.delete(`/listings/promotions/${promotionId}`);
}

/** Record promotion impression (when promoted listing is shown in viewport). Fire-and-forget. */
export function recordPromotionImpression(promotionId: string): void {
  api.post(`/listings/promotions/${promotionId}/impression`).catch(() => {});
}

/** Record promotion click (when user clicks promoted listing). Fire-and-forget. */
export function recordPromotionClick(promotionId: string): void {
  api.post(`/listings/promotions/${promotionId}/click`).catch(() => {});
}

// Get featured/promoted listings for homepage
export async function getFeaturedListings(
  limit: number = 12,
): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    "/listings/featured",
    { limit },
    async () => {
      const response = await api.get("/listings/featured", {
        params: { limit },
      });
      return response.data;
    },
  );
}

export async function getVIPListings(
  limit: number = 12,
): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    "/listings/vip",
    { limit },
    async () => {
      const response = await api.get("/listings/vip", { params: { limit } });
      return response.data;
    },
  );
}

export async function getPremiumListings(
  limit: number = 12,
): Promise<ListingResponse[]> {
  return requestCache.getOrCreatePromise(
    "/listings/premium",
    { limit },
    async () => {
      const response = await api.get("/listings/premium", {
        params: { limit },
      });
      return response.data;
    },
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
  const response = await api.get("/agencies/top", { params: { limit } });
  return response.data;
}

// Get all active agencies
export async function getAllAgencies(): Promise<TopAgency[]> {
  const response = await api.get("/agencies");
  return Array.isArray(response.data) ? response.data : [];
}

// Get all listings from all agency members
export async function getAllAgencyListings(): Promise<
  PaginatedResponse<ListingResponse>
> {
  const response = await api.get("/agencies/listings/all");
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
  status: "active" | "inactive" | "upcoming" | "completed";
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
  const response = await api.get("/residential-complexes");
  return Array.isArray(response.data) ? response.data : [];
}

// Get featured residential complexes (dynamic count, random order; optional cap)
export async function getFeaturedResidentialComplexes(
  limit?: number,
): Promise<ResidentialComplex[]> {
  const response = await api.get<ResidentialComplex[]>(
    "/residential-complexes/featured",
    {
      params: limit != null ? { limit } : {},
    },
  );
  return response.data;
}

// Get single residential complex
export async function getResidentialComplex(
  id: string,
): Promise<ResidentialComplex> {
  const response = await api.get(`/residential-complexes/${id}`);
  return response.data;
}

// Get listings from a residential complex
export async function getResidentialComplexListings(
  id: string,
): Promise<PaginatedResponse<ListingResponse>> {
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

export async function submitContactForm(
  data: ContactFormData,
): Promise<ContactResponse> {
  const response = await api.post("/contact", data);
  return response.data;
}

// Health check function to verify API server is running
export async function checkApiHealth(): Promise<{
  status: "ok" | "error";
  message: string;
}> {
  try {
    const baseUrl =
      api.defaults.baseURL?.replace("/api", "") || "http://localhost:9002";
    // Try to access a simple endpoint (Swagger docs endpoint)
    const response = await axios.get(`${baseUrl}/api/docs`, {
      timeout: 5000,
      validateStatus: () => true, // Accept any status code
    });

    if (
      response.status === 200 ||
      response.status === 301 ||
      response.status === 302
    ) {
      return { status: "ok", message: "API server is running" };
    }

    return {
      status: "error",
      message: `API server returned status ${response.status}`,
    };
  } catch (error: any) {
    const baseUrl =
      api.defaults.baseURL?.replace("/api", "") || "http://localhost:9002";
    if (error.code === "ECONNREFUSED") {
      console.error("[API Health] ❌ Connection refused");
      console.error(`[API Health] Expected API URL: ${baseUrl}`);
      console.error(
        "[API Health] 💡 To start the API server, run: cd apps/api && npm run start:dev",
      );
      return {
        status: "error",
        message: `Cannot connect to API server at ${baseUrl}. Please ensure the API server is running. Run: cd apps/api && npm run start:dev`,
      };
    }

    if (error.code === "ECONNABORTED") {
      console.error("[API Health] ⏱️ Connection timeout");
      console.error(`[API Health] Expected API URL: ${baseUrl}`);
      return {
        status: "error",
        message: `API server at ${baseUrl} is not responding. It may be down or the database connection is hanging.`,
      };
    }

    console.error("[API Health] ❌ Health check failed:", error.message);
    return {
      status: "error",
      message: `API health check failed: ${error.message}`,
    };
  }
}

// Newsletter functions
export interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  isVerified: boolean;
  subscriptionSource?: string;
  createdAt: string;
  updatedAt: string;
}

export async function subscribeNewsletter(
  email: string,
  source?: string,
): Promise<NewsletterSubscriber> {
  const response = await api.post("/newsletter/subscribe", { email, source });
  return response.data;
}

export async function unsubscribeNewsletter(token: string): Promise<void> {
  await api.post("/newsletter/unsubscribe", { token });
}

export async function verifyNewsletterEmail(token: string): Promise<void> {
  await api.get(`/newsletter/verify/${token}`);
}

// CMS Page functions
export interface CMSPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  excerpt?: string;
  status: string;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  featuredImage?: string;
  viewCount: number;
  isFeatured: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  author?: {
    mobileNumber?: string;
    profileData?: {
      firstName?: string;
      lastName?: string;
    };
  };
}

export async function getCMSPageBySlug(slug: string): Promise<CMSPage> {
  const response = await api.get(`/cms/pages/${slug}`);
  return response.data;
}

// Get all published CMS pages (for sitemap)
export async function getAllPublishedCMSPages(): Promise<CMSPage[]> {
  try {
    const response = await api.get("/cms/pages");
    return response.data || [];
  } catch (error) {
    console.warn("Could not fetch CMS pages for sitemap:", error);
    return [];
  }
}

// Package functions
export interface Package {
  id: string;
  type: "residential_complex" | "agency";
  tier: "basic" | "silver" | "gold" | "platinum";
  name: string;
  nameAz: string;
  price: string;
  durationDays: number;
  serviceBalance: string;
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
  package?: Package;
  entityType: "residential_complex" | "agency";
  entityId: string;
  startDate: string;
  endDate: string;
  status: "pending" | "active" | "expired" | "cancelled";
  serviceBalanceInitial: string;
  listingBalanceInitial?: number;
  paymentRef?: string;
  activatedAt?: string;
  expiredAt?: string;
  autoRenew?: boolean;
  autoRenewFailedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceBalance {
  id: string;
  userId: string;
  entityType: "residential_complex" | "agency";
  entityId: string;
  balance: string;
  lastUpdated: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListingBalance {
  id: string;
  agencyId: string;
  quota: number;
  used: number;
  lastUpdated: string;
  createdAt: string;
  updatedAt: string;
}

// Get all packages (public)
export async function getPackages(
  type?: "residential_complex" | "agency" | "individual_agent",
): Promise<Package[]> {
  const response = await api.get("/packages", { params: type ? { type } : {} });
  return response.data;
}

// Get package by ID (public)
export async function getPackageById(id: string): Promise<Package> {
  const response = await api.get(`/packages/${id}`);
  return response.data;
}

// Purchase package (authenticated)
export async function purchasePackage(data: {
  packageId: string;
  entityType: "residential_complex" | "agency" | "individual_agent";
  entityId: string;
  paymentRef?: string;
}): Promise<UserPackage> {
  const response = await api.post("/packages/purchase", data);
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Paket alışı uğursuz oldu";
    throw new Error(message);
  }
  return response.data;
}

// Get user's packages (authenticated)
export async function getMyPackages(
  entityType?: "residential_complex" | "agency" | "individual_agent",
  entityId?: string,
): Promise<UserPackage[]> {
  const response = await api.get("/packages/my-packages/all", {
    params: { entityType, entityId },
  });
  return response.data;
}

// Get active package (authenticated) - ACTIVE status only
export async function getActivePackage(
  entityType: "residential_complex" | "agency" | "individual_agent",
  entityId: string,
): Promise<UserPackage | null> {
  try {
    const response = await api.get("/packages/my-packages/active", {
      params: { entityType, entityId },
    });
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// Get current package for cabinet (active OR pending) - shows what user sees in Paketlər tab
export async function getCurrentPackage(
  entityType: "residential_complex" | "agency" | "individual_agent",
  entityId: string,
): Promise<UserPackage | null> {
  try {
    const response = await api.get("/packages/my-packages/current", {
      params: { entityType, entityId },
    });
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// Toggle auto-renewal for a package (authenticated)
export async function togglePackageAutoRenewal(
  packageId: string,
  autoRenew: boolean,
): Promise<UserPackage> {
  const response = await api.patch(
    `/packages/my-packages/${packageId}/auto-renew`,
    {
      autoRenew,
    },
  );
  return response.data;
}

// Cancel a pending package (refund to personal account)
export async function cancelPendingPackage(
  packageId: string,
): Promise<UserPackage> {
  const response = await api.post(
    `/packages/my-packages/${packageId}/cancel`,
  );
  return response.data;
}

// Package upgrade types
export interface ProRatedCredit {
  daysRemaining: number;
  totalDays: number;
  percentRemaining: number;
  creditAmount: number;
  serviceBalanceCredit: number;
  listingBalanceCredit: number;
}

export interface UpgradeOption {
  package: Package;
  originalPrice: number;
  upgradePrice: number;
  savings: number;
}

export interface PackageUpgradeOptions {
  currentPackage: UserPackage;
  proRatedCredit: ProRatedCredit;
  upgradeOptions: UpgradeOption[];
}

// Get upgrade options for a package (authenticated)
export async function getPackageUpgradeOptions(
  packageId: string,
): Promise<PackageUpgradeOptions> {
  const response = await api.get(
    `/packages/my-packages/${packageId}/upgrade-options`,
  );
  return response.data;
}

// Upgrade package to a higher tier (authenticated)
export async function upgradePackage(
  currentPackageId: string,
  newPackageId: string,
): Promise<UserPackage> {
  const response = await api.post(
    `/packages/my-packages/${currentPackageId}/upgrade`,
    {
      newPackageId,
    },
  );
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Paket yüksəltmə alınmadı";
    throw new Error(message);
  }
  return response.data;
}

// Top up service balance directly (deducts from personal account)
export async function topUpServiceBalance(
  entityType: "residential_complex" | "agency",
  entityId: string,
  amount: number,
): Promise<ServiceBalance> {
  const response = await api.post("/packages/balance/service/top-up", {
    entityType,
    entityId,
    amount,
  });
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Balans artırıla bilmədi";
    throw new Error(message);
  }
  return response.data;
}

// Get service balance (authenticated)
export async function getServiceBalance(
  entityType: "residential_complex" | "agency",
  entityId: string,
): Promise<ServiceBalance> {
  const response = await api.get("/packages/balance/service", {
    params: { entityType, entityId },
  });
  return response.data;
}

// Get listing balance (authenticated, for agencies)
export async function getListingBalance(
  agencyId: string,
): Promise<ListingBalance> {
  const response = await api.get("/packages/balance/listing", {
    params: { agencyId },
  });
  return response.data;
}

// Listing quota status with warning level (for agencies)
export interface ListingQuotaStatus {
  quota: number;
  used: number;
  remaining: number;
  percentUsed: number;
  warningLevel: "normal" | "warning" | "critical" | "exhausted" | "unlimited";
  message?: string;
  messageAz?: string;
}

export async function getListingQuotaStatus(
  agencyId: string,
): Promise<ListingQuotaStatus> {
  const response = await api.get("/packages/balance/listing/status", {
    params: { agencyId },
  });
  return response.data;
}

// Fərdi agent listing quota (no agency)
export interface IndividualAgentListingQuota {
  quota: number;
  used: number;
  remaining: number;
}
export async function getIndividualAgentListingQuota(): Promise<IndividualAgentListingQuota> {
  const response = await api.get("/packages/balance/listing/individual-agent", {
    params: { _t: Date.now() }, // Cache-bust to ensure fresh data after listing creation
  });
  return response.data;
}

// Personal Account functions
export interface PersonalAccount {
  id: string;
  userId: string;
  balance: string;
  lastUpdated: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersonalAccountTransaction {
  id: string;
  userId: string;
  type: "top_up" | "purchase" | "refund";
  amount: string;
  status: "pending" | "completed" | "failed" | "cancelled";
  paymentMethod?: "bank_card" | "terminal" | "portmanat";
  paymentRef?: string;
  description?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Get personal account balance (authenticated)
export async function getPersonalAccountBalance(): Promise<{
  balance: number;
  lastUpdated: string;
}> {
  const response = await api.get("/personal-account/balance");
  if (response.status >= 400) {
    const msg = (response.data as any)?.message || "Balans yüklənə bilmədi";
    throw new Error(msg);
  }
  return response.data;
}

// Top up personal account (authenticated)
export async function topUpPersonalAccount(data: {
  amount: number;
  paymentMethod: "bank_card" | "terminal" | "portmanat";
  paymentRef?: string;
}): Promise<PersonalAccountTransaction> {
  const response = await api.post("/personal-account/top-up", data);
  if (response.status >= 400) {
    const msg = (response.data as any)?.message || "Balans artırıla bilmədi";
    throw new Error(msg);
  }
  return response.data;
}

// Create payment order for personal account top-up (authenticated)
// Returns a paymentUrl to redirect the user to the bank's hosted payment page
export async function createPersonalAccountTopUpIntent(data: {
  amount: number;
  paymentMethod: "bank_card" | "terminal" | "portmanat";
}): Promise<{
  transaction: PersonalAccountTransaction;
  paymentUrl: string;
  orderId: string;
  orderSecret: string;
  paymentProvider: string;
}> {
  const response = await api.post("/personal-account/top-up/intent", data);
  if (response.status >= 400) {
    const msg =
      (response.data as any)?.message || "Ödəniş intenti yaradıla bilmədi";
    throw new Error(msg);
  }
  return response.data;
}

// Get personal account transactions (authenticated)
export async function getPersonalAccountTransactions(
  filters?: {
    type?: "top_up" | "purchase" | "refund";
    limit?: number;
    offset?: number;
  },
  signal?: AbortSignal,
): Promise<{ transactions: PersonalAccountTransaction[]; total: number }> {
  const response = await api.get("/personal-account/transactions", {
    params: filters,
    signal,
  });
  return response.data;
}

// Complete transaction (authenticated, after payment confirmation)
export async function completePersonalAccountTransaction(
  transactionId: string,
): Promise<PersonalAccountTransaction> {
  const response = await api.post(
    `/personal-account/transactions/${transactionId}/complete`,
  );
  return response.data;
}

// Receipt/invoice data structure
export interface TransactionReceipt {
  receiptNumber: string;
  transactionId: string;
  date: string;
  time: string;
  type: string;
  typeAz: string;
  amount: number;
  status: string;
  statusAz: string;
  paymentMethod?: string;
  paymentMethodAz?: string;
  description?: string;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  html?: string;
}

// Get receipt for a transaction (authenticated)
export async function getTransactionReceipt(
  transactionId: string,
): Promise<TransactionReceipt> {
  const response = await api.get(
    `/personal-account/transactions/${transactionId}/receipt`,
  );
  return response.data;
}

// Business Application functions
export interface BusinessApplication {
  id: string;
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: "agency" | "residential_complex" | "individual_agent";
  companyName?: string; // Optional for individual_agent (Fərdi agent)
  status: "pending" | "approved" | "rejected";
  entityId?: string; // Set after admin approval: agency/complex id or userId for individual_agent
  createdAt: string;
  updatedAt: string;
}

// Submit business application
export async function submitBusinessApplication(data: {
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: "agency" | "residential_complex" | "individual_agent";
  companyName?: string; // Optional for individual_agent (Fərdi agent)
}): Promise<BusinessApplication> {
  const response = await api.post("/business/apply", data);
  if (response.status >= 400) {
    const msg = response.data?.message;
    const err = Array.isArray(msg)
      ? msg.join(". ")
      : msg || "Müraciət göndərilə bilmədi";
    throw new Error(err);
  }
  return response.data;
}

// Get current user's business applications
export async function getMyBusinessApplications(): Promise<
  BusinessApplication[]
> {
  const response = await api.get("/business/my-applications");
  return response.data;
}

// Get approved Fərdi agent application for current user (if any)
export async function getMyIndividualAgent(): Promise<BusinessApplication | null> {
  try {
    const response = await api.get("/business/my-individual-agent");
    return response.data ?? null;
  } catch (e: any) {
    if (e?.response?.status === 404) return null;
    throw e;
  }
}

// Get business dashboard (entity, package, balances)
export async function getBusinessDashboard(): Promise<any> {
  const response = await api.get("/business/dashboard");
  return response.data;
}

// Activate free trial for an entity
export async function activateTrial(
  entityType: string,
  entityId: string
): Promise<any> {
  const response = await api.post("/business/activate-trial", {
    entityType,
    entityId,
  });
  return response.data;
}

// Publish agency page
export async function publishMyAgency(): Promise<any> {
  const response = await api.patch("/business/my-agency/publish");
  if (response.status >= 400) {
    const errorData = response.data;
    const err: any = new Error(
      errorData?.messageAz || errorData?.message || "Dərc etmək mümkün olmadı"
    );
    err.code = errorData?.code;
    err.hasTrialAvailable = errorData?.hasTrialAvailable;
    err.hasPendingPackage = errorData?.hasPendingPackage;
    err.response = { data: errorData };
    throw err;
  }
  return response.data;
}

// Publish complex page
export async function publishMyComplex(): Promise<any> {
  const response = await api.patch("/business/my-complex/publish");
  if (response.status >= 400) {
    const errorData = response.data;
    const err: any = new Error(
      errorData?.messageAz || errorData?.message || "Dərc etmək mümkün olmadı"
    );
    err.code = errorData?.code;
    err.hasTrialAvailable = errorData?.hasTrialAvailable;
    err.hasPendingPackage = errorData?.hasPendingPackage;
    err.response = { data: errorData };
    throw err;
  }
  return response.data;
}

// Unpublish agency page
export async function unpublishMyAgency(): Promise<any> {
  const response = await api.patch("/business/my-agency/unpublish");
  return response.data;
}

// Unpublish complex page
export async function unpublishMyComplex(): Promise<any> {
  const response = await api.patch("/business/my-complex/unpublish");
  return response.data;
}

// Get entity status history (publish/unpublish events)
export interface EntityStatusEvent {
  id: string;
  action: "published" | "unpublished";
  actorType: "admin" | "customer" | "system";
  actorName: string;
  createdAt: string;
  changes?: any;
}

export async function getEntityStatusHistory(): Promise<{
  events: EntityStatusEvent[];
  total: number;
}> {
  const response = await api.get("/business/my-entity/status-history");
  return response.data;
}

// REMOVED: Health check on page load - was causing pending requests
// Health check is now only called explicitly when needed

// ============================================
// USER PROMOTIONS API
// ============================================

// Extended Promotion interface with listing info
export interface UserPromotion extends Promotion {
  listing?: {
    id: string;
    title: string;
    images?: string[];
    price?: number;
    location?: { city?: string; district?: string };
  };
  daysRemaining?: number;
}

// Get user's promotions across all listings
export async function getMyPromotions(
  status?: "active" | "inactive" | "expired",
): Promise<UserPromotion[]> {
  const response = await api.get("/listings/my/promotions", {
    params: status ? { status } : {},
  });
  // Add daysRemaining calculation
  const promotions = response.data || [];
  return promotions.map((p: UserPromotion) => ({
    ...p,
    daysRemaining: p.endAt
      ? Math.max(
          0,
          Math.ceil(
            (new Date(p.endAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
          ),
        )
      : 0,
  }));
}

// Get promotion pricing for a specific listing (with package discount applied)
export interface PromotionPricingWithDiscount {
  type: string;
  basePrice: number;
  discount: number;
  finalPrice: number;
}

export async function getPromotionPricingForListing(
  listingId: string,
): Promise<PromotionPricingWithDiscount[]> {
  const response = await api.get(`/listings/${listingId}/promotions/pricing`);
  return response.data;
}

// Renew a promotion
export async function renewPromotion(
  listingId: string,
  type: string,
): Promise<{
  promotion?: Promotion;
  paidWithServiceBalance?: boolean;
  transactionId?: string;
}> {
  const response = await api.post(`/listings/${listingId}/promotions/renew`, {
    type,
  });
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Promosyon yenilənə bilmədi";
    throw new Error(message);
  }
  return response.data;
}

// Promotion analytics types
export interface PromotionAnalytics {
  totalPromotions: number;
  activePromotions: number;
  expiredPromotions: number;
  totalSpent: number;
  totalImpressions: number;
  totalClicks: number;
  averageCTR: number;
  byType: Record<
    string,
    { count: number; impressions: number; clicks: number; spent: number }
  >;
  recentPerformance: Array<{
    date: string;
    impressions: number;
    clicks: number;
  }>;
}

// Get promotion analytics
export async function getMyPromotionAnalytics(): Promise<PromotionAnalytics> {
  const response = await api.get("/listings/promotions/my/analytics");
  return response.data;
}

// Bulk promotion types
export interface BulkPromotionItem {
  listingId: string;
  type: "highlight" | "featured" | "top_placement";
}

export interface BulkPromotionPriceResult {
  items: Array<{
    listingId: string;
    type: string;
    basePrice: number;
    discount: number;
    finalPrice: number;
  }>;
  totalBasePrice: number;
  totalDiscount: number;
  totalFinalPrice: number;
}

export interface BulkPromotionResult {
  successful: Promotion[];
  failed: Array<{
    listingId: string;
    type: string;
    error: string;
  }>;
}

// Calculate bulk promotion prices
export async function calculateBulkPromotionPrice(
  items: BulkPromotionItem[],
): Promise<BulkPromotionPriceResult> {
  const response = await api.post("/listings/promotions/bulk-calculate", {
    items,
  });
  return response.data;
}

// Purchase promotions in bulk
export async function bulkPurchasePromotions(
  items: BulkPromotionItem[],
  paymentSource: "service_balance" | "personal_balance",
): Promise<BulkPromotionResult> {
  const response = await api.post("/listings/promotions/bulk-purchase", {
    items,
    paymentSource,
  });
  if (response.status >= 400) {
    const message =
      response.data?.messageAz ||
      response.data?.message ||
      "Toplu promosyon alışı uğursuz oldu";
    throw new Error(message);
  }
  return response.data;
}

// Scheduled promotion types (extends Promotion with optional meta override)
export interface ScheduledPromotion extends Omit<Promotion, "meta"> {
  meta?: {
    budget?: number;
    impressions?: number;
    clicks?: number;
    scheduledAt?: string;
    activatedAt?: string;
    cancelledAt?: string;
    cancelledBy?: string;
  };
}

// Schedule a promotion to start at a future date
export async function schedulePromotion(
  listingId: string,
  type: "highlight" | "featured" | "top_placement",
  scheduledStartDate: Date,
  paymentMethod?: "service_balance" | "personal_balance" | "bank_card",
): Promise<ScheduledPromotion | PaymentIntentResponse> {
  const response = await api.post("/listings/promotions/schedule", {
    listingId,
    type,
    scheduledStartDate: scheduledStartDate.toISOString(),
    paymentMethod,
  });
  return response.data;
}

// Get all scheduled promotions for the current user
export async function getMyScheduledPromotions(): Promise<
  ScheduledPromotion[]
> {
  const response = await api.get("/listings/promotions/my/scheduled");
  return response.data;
}

// Cancel a scheduled promotion (refunds payment)
export async function cancelScheduledPromotion(
  promotionId: string,
): Promise<{ success: boolean; message: string }> {
  const response = await api.delete(
    `/listings/promotions/scheduled/${promotionId}`,
  );
  return response.data;
}

// Get my listings (for promotion selection)
export async function getMyListingsForPromotion(): Promise<ListingResponse[]> {
  const response = await api.get("/listings/my/listings", {
    params: { limit: 500, page: 1 },
  });
  // Filter to only published listings
  const listings = response.data?.data || response.data || [];
  return Array.isArray(listings)
    ? listings.filter((l: ListingResponse) => l.status === "published")
    : [];
}

// ============================================
// AGENCY MEMBER MANAGEMENT API
// ============================================

export interface AgencyMember {
  id: string;
  customerId: string;
  agencyId: string;
  isActive: boolean;
  customer?: {
    id: string;
    mobileNumber: string;
    profileData?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      avatarUrl?: string;
    };
  };
}

export interface AgencyJoinRequest {
  id: string;
  agencyId: string;
  customerId: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  requestType: "invitation" | "request";
  message?: string;
  createdAt: string;
  agency?: {
    id: string;
    name: string;
    logoUrl?: string;
  };
  customer?: {
    id: string;
    mobileNumber: string;
    profileData?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      avatarUrl?: string;
    };
  };
}

// Agency Owner APIs

// Get my agency (as owner)
export async function getMyOwnedAgency(): Promise<any | null> {
  const response = await api.get("/agencies/my");
  return response.data;
}

// Get members of my agency
export async function getMyAgencyMembers(): Promise<AgencyMember[]> {
  const response = await api.get("/agencies/my/members");
  return response.data;
}

// Invite user to my agency by phone number
export async function inviteUserToAgency(
  mobileNumber: string,
  message?: string,
): Promise<AgencyJoinRequest> {
  const response = await api.post("/agencies/my/members/invite", {
    mobileNumber,
    message,
  });
  return response.data;
}

// Remove member from my agency
export async function removeMemberFromAgency(memberId: string): Promise<void> {
  await api.delete(`/agencies/my/members/${memberId}`);
}

// Get pending invitations sent by my agency
export async function getMyAgencyPendingInvites(): Promise<
  AgencyJoinRequest[]
> {
  const response = await api.get("/agencies/my/pending-invites");
  return response.data;
}

// Cancel a pending invitation
export async function cancelAgencyInvite(inviteId: string): Promise<void> {
  await api.delete(`/agencies/my/pending-invites/${inviteId}`);
}

// Get join requests from users wanting to join my agency
export async function getMyAgencyJoinRequests(): Promise<AgencyJoinRequest[]> {
  const response = await api.get("/agencies/my/join-requests");
  return response.data;
}

// Approve a user's join request
export async function approveAgencyJoinRequest(
  requestId: string,
): Promise<AgencyMember> {
  const response = await api.post(
    `/agencies/my/join-requests/${requestId}/approve`,
  );
  return response.data;
}

// Reject a user's join request
export async function rejectAgencyJoinRequest(
  requestId: string,
): Promise<void> {
  await api.post(`/agencies/my/join-requests/${requestId}/reject`);
}

// User Agency Request APIs

export interface AvailableAgency {
  id: string;
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  memberCount: number;
  hasPendingRequest: boolean;
  isCurrentAgency: boolean;
}

// Get available agencies to join
export async function getAvailableAgencies(
  search?: string,
): Promise<AvailableAgency[]> {
  const response = await api.get(
    "/users/me/agency-requests/available-agencies",
    {
      params: search ? { search } : {},
    },
  );
  return response.data;
}

// Request to join an agency
export async function requestToJoinAgency(
  agencyId: string,
  message?: string,
): Promise<AgencyJoinRequest> {
  const response = await api.post("/users/me/agency-requests", {
    agencyId,
    message,
  });
  return response.data;
}

// Get my pending requests to join agencies (as a user)
export async function getMyPendingJoinRequests(): Promise<AgencyJoinRequest[]> {
  const response = await api.get("/users/me/agency-requests/my-requests");
  return response.data;
}

// Cancel my join request
export async function cancelMyAgencyJoinRequest(
  requestId: string,
): Promise<void> {
  await api.delete(`/users/me/agency-requests/${requestId}`);
}

// Leave current agency
export async function leaveAgency(): Promise<void> {
  await api.post("/users/me/agency-requests/leave");
}

// Get pending invitations from agencies (for user to accept/reject)
export async function getMyAgencyInvitations(): Promise<AgencyJoinRequest[]> {
  const response = await api.get("/users/me/join-requests");
  return response.data;
}

// Accept invitation from agency
export async function acceptAgencyInvitation(
  requestId: string,
): Promise<AgencyMember> {
  const response = await api.post(
    `/users/me/join-requests/${requestId}/approve`,
  );
  return response.data;
}

// Reject invitation from agency
export async function rejectAgencyInvitation(requestId: string): Promise<void> {
  await api.post(`/users/me/join-requests/${requestId}/reject`);
}
