import {
  URL_ENV_DEFAULTS,
  resolveServerApiV1Base,
} from '@apartments/shared';

/**
 * Resolve API base URL for both Next.js (NEXT_PUBLIC_*) and Vite (VITE_*) environments.
 * In browser with proxy: use relative /api/v1.
 * In Node/SSR: use full URL from env.
 */
export function getApiBaseUrl(options?: {
  /** Relative path when in browser (e.g. "/api/v1"). Enables proxy. */
  browserRelative?: string;
  /** Default fallback API origin (no path) when no env is set */
  defaultUrl?: string;
}): string {
  const { browserRelative = '/api/v1', defaultUrl } = options ?? {};

  if (typeof window !== 'undefined') {
    return browserRelative;
  }

  const env =
    typeof process !== 'undefined' ? process.env : ({} as NodeJS.ProcessEnv);
  return resolveServerApiV1Base(env, {
    fallbackOrigin: defaultUrl ?? URL_ENV_DEFAULTS.devApiOrigin,
  });
}

export const DEFAULT_TIMEOUT_MS = 30000;
