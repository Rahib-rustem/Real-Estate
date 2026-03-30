/**
 * Browser-accessible site & API URLs (NEXT_PUBLIC_*).
 * Defaults for local dev live in `.env.development` and `.env.example`.
 */

import {
  URL_ENV_DEFAULTS,
  apiOriginFromRawBaseUrl,
  readNextPublicApiUrlFromEnv,
  readNextPublicBaseUrlFromEnv,
} from '@apartments/shared';

function isNonProduction(): boolean {
  return process.env.NODE_ENV !== 'production';
}

/** Canonical public site origin (metadata, OG URLs, sitemap). */
export function publicSiteBaseUrl(): string {
  const v = readNextPublicBaseUrlFromEnv(process.env);
  if (v) return v;
  if (isNonProduction()) {
    return URL_ENV_DEFAULTS.devPublicSiteOrigin;
  }
  throw new Error(
    'NEXT_PUBLIC_BASE_URL is not set. Set it in the host environment for production (see apps/public/.env.example).',
  );
}

/**
 * Backend API origin only (no path), e.g. http://localhost:9002.
 * Derived from NEXT_PUBLIC_API_URL.
 */
export function publicApiOrigin(): string {
  const v = readNextPublicApiUrlFromEnv(process.env);
  if (v) return apiOriginFromRawBaseUrl(v);
  if (isNonProduction()) {
    return URL_ENV_DEFAULTS.devApiOrigin;
  }
  throw new Error(
    'NEXT_PUBLIC_API_URL is not set. Set it in the host environment for production (see apps/public/.env.example).',
  );
}
