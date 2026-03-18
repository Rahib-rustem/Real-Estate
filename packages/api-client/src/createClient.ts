import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { getApiBaseUrl, DEFAULT_TIMEOUT_MS } from './config.js';
import { safeParseJson } from './safeParseJson.js';

export interface CreateApiClientOptions {
  /** Override base URL. Default: from env (Next.js/Vite) */
  baseURL?: string;
  /** Request timeout in ms. Default: 30000 */
  timeout?: number;
  /** Get auth token. Return null/undefined to skip. */
  getToken?: () => string | null | undefined;
  /** Storage key for token (used by default getToken). Default: 'authToken' */
  tokenKey?: string;
  /** Enable retry on network errors for GET. Default: true */
  retryOnNetworkError?: boolean;
  /** Max retries. Default: 1 */
  maxRetries?: number;
  /** Don't throw on 4xx. Default: true (validateStatus) */
  validateStatus?: (status: number) => boolean;
}

/**
 * Create a configured Axios instance with auth, retry, and error handling.
 * Use in both public (Next.js) and admin (Vite) apps.
 */
export function createApiClient(options: CreateApiClientOptions = {}): AxiosInstance {
  const {
    baseURL = getApiBaseUrl(),
    timeout = DEFAULT_TIMEOUT_MS,
    tokenKey = 'authToken',
    getToken = typeof window !== 'undefined'
      ? () => {
          const t = localStorage.getItem(tokenKey);
          if (t && t !== 'undefined' && t !== 'null' && t.trim() !== '') return t;
          return null;
        }
      : () => null,
    retryOnNetworkError = true,
    maxRetries = 1,
    validateStatus = (status) => status < 500,
  } = options;

  const client = axios.create({
    baseURL,
    headers: { 'Content-Type': 'application/json' },
    timeout,
    maxRedirects: 5,
    validateStatus,
    transformResponse: [(data) => safeParseJson(data)],
  });

  // Auth interceptor
  client.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      if (config.data instanceof FormData) {
        delete (config.headers as Record<string, unknown>)['Content-Type'];
      }
      const token = getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error),
  );

  // Response interceptor: retry on network error
  if (retryOnNetworkError) {
    client.interceptors.response.use(
      (response) => response,
      (error) => {
        const config = error.config as typeof error.config & { __retryCount?: number };
        const isNetworkError = error.message === 'Network Error' || !error.response;
        const isGet = (config?.method?.toUpperCase() || '') === 'GET';

        if (config && isNetworkError && isGet) {
          config.__retryCount = config.__retryCount ?? 0;
          if (config.__retryCount < maxRetries) {
            config.__retryCount += 1;
            return new Promise((resolve) => setTimeout(resolve, 800)).then(() =>
              client.request(config),
            );
          }
        }
        return Promise.reject(error);
      },
    );
  }

  return client;
}
