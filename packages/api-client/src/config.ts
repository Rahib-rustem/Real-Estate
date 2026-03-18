/**
 * Resolve API base URL for both Next.js (NEXT_PUBLIC_*) and Vite (VITE_*) environments.
 * In browser with proxy: use relative /api/v1.
 * In Node/SSR: use full URL from env.
 */
export function getApiBaseUrl(options?: {
  /** Relative path when in browser (e.g. "/api/v1"). Enables proxy. */
  browserRelative?: string;
  /** Default fallback URL for server-side */
  defaultUrl?: string;
}): string {
  const {
    browserRelative = '/api/v1',
    defaultUrl = 'http://localhost:9002',
  } = options ?? {};

  if (typeof window !== 'undefined') {
    return browserRelative;
  }

  const env = typeof process !== 'undefined' ? (process as any).env : {};
  const raw = env.NEXT_PUBLIC_API_URL ?? env.VITE_API_URL ?? defaultUrl;
  const base = String(raw).replace(/\/api\/?.*$/i, '');
  return `${base}/api/v1`;
}

export const DEFAULT_TIMEOUT_MS = 30000;
