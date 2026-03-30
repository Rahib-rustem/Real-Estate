import { URL_ENV_DEFAULTS, resolveServerApiV1Base } from '@apartments/shared';

export const env = {
  publicBaseUrl:
    process.env.E2E_PUBLIC_URL || URL_ENV_DEFAULTS.devPublicSiteOrigin,
  adminBaseUrl:
    process.env.E2E_ADMIN_URL || URL_ENV_DEFAULTS.devAdminOrigin,
  apiBaseUrl:
    process.env.E2E_API_URL ||
    resolveServerApiV1Base(process.env, {
      fallbackOrigin: URL_ENV_DEFAULTS.devApiOrigin,
    }),
  adminMobile: process.env.E2E_ADMIN_MOBILE || '',
  adminPassword: process.env.E2E_ADMIN_PASSWORD || '',
  adminToken: process.env.E2E_ADMIN_TOKEN || '',
  agencyToken: process.env.E2E_AGENCY_TOKEN || '',
  complexToken: process.env.E2E_COMPLEX_TOKEN || '',
  existingListingId: process.env.E2E_EXISTING_LISTING_ID || '',
  agencyMobile: process.env.E2E_AGENCY_MOBILE || '',
  complexMobile: process.env.E2E_COMPLEX_MOBILE || '',
};

export const origins = {
  publicOrigin: new URL(env.publicBaseUrl).origin,
  adminOrigin: new URL(env.adminBaseUrl).origin,
};

export function requireEnv(name: keyof typeof env) {
  if (!env[name]) {
    throw new Error(`Missing required env var for E2E: ${name}`);
  }
}
