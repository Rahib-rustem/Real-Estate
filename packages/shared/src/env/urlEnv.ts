/**
 * Single place for URL-related env resolution and dev defaults.
 * Apps read `process.env` at the edge and pass it here, or use helpers with `process.env` inside app-specific wrappers.
 */

export const URL_ENV_DEFAULTS = {
  /** Local public Next app (metadata, sitemap) */
  devPublicSiteOrigin: 'http://localhost:9004',
  /** API server origin (no path) */
  devApiOrigin: 'http://localhost:9002',
  /** Default NEXT_PUBLIC_API_URL-style value (includes /api, may omit /v1) */
  devPublicApiUrlWithApiPath: 'http://localhost:9002/api',
  /** Local admin Vite app */
  devAdminOrigin: 'http://localhost:9000',
  /** MinIO / S3 public URL used in dev (.env.example) */
  devMinioPublicOrigin: 'http://localhost:9010',
} as const;

export type UrlEnv = Record<string, string | undefined>;

export function trimTrailingSlash(s: string): string {
  return s.replace(/\/$/, '');
}

/** Strip /api/... suffix from a configured base URL → origin only. */
export function apiOriginFromRawBaseUrl(raw: string): string {
  return trimTrailingSlash(String(raw).replace(/\/api\/?.*$/i, ''));
}

/**
 * API origin from API_URL / NEXT_PUBLIC_API_URL / VITE_API_URL (first hit wins).
 */
export function readApiOriginFromEnv(env: UrlEnv): string | undefined {
  const raw = env.API_URL ?? env.NEXT_PUBLIC_API_URL ?? env.VITE_API_URL;
  if (!raw) return undefined;
  return apiOriginFromRawBaseUrl(String(raw));
}

/**
 * Admin Vite dev proxy: historical order is VITE_API_URL then API_URL (not API before Vite).
 */
export function readAdminViteProxyApiOriginFromEnv(env: UrlEnv): string | undefined {
  const raw = env.VITE_API_URL ?? env.API_URL;
  if (!raw) return undefined;
  return apiOriginFromRawBaseUrl(String(raw));
}

/**
 * Customer site origin for links in emails (API process: FRONTEND_URL | PUBLIC_URL).
 */
export function readBackendPublicSiteOriginFromEnv(env: UrlEnv): string | undefined {
  const u = env.FRONTEND_URL || env.PUBLIC_URL;
  if (!u) return undefined;
  return trimTrailingSlash(u);
}

export function readNextPublicBaseUrlFromEnv(env: UrlEnv): string | undefined {
  const v = env.NEXT_PUBLIC_BASE_URL;
  if (!v) return undefined;
  return trimTrailingSlash(v);
}

export function readNextPublicApiUrlFromEnv(env: UrlEnv): string | undefined {
  const v = env.NEXT_PUBLIC_API_URL;
  return v ? String(v) : undefined;
}

/**
 * Absolute .../api/v1 base for Node/SSR (Next server, scripts, api-client).
 */
export function resolveServerApiV1Base(
  env: UrlEnv,
  options?: { fallbackOrigin?: string },
): string {
  const fallbackOrigin = trimTrailingSlash(
    options?.fallbackOrigin ?? URL_ENV_DEFAULTS.devApiOrigin,
  );
  const raw =
    env.NEXT_PUBLIC_API_URL ??
    env.VITE_API_URL ??
    env.API_URL ??
    `${fallbackOrigin}/api`;
  const base = apiOriginFromRawBaseUrl(String(raw));
  return `${base}/api/v1`;
}
