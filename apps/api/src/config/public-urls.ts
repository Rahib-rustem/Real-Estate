/**
 * Origins used in emails, redirects, and absolute API/media URLs.
 * Configure in `apps/api/.env` (see `.env.example`).
 */

import {
  URL_ENV_DEFAULTS,
  readApiOriginFromEnv,
  readBackendPublicSiteOriginFromEnv,
} from "@apartments/shared";

/** Public (customer) web app — links in emails / SMS. */
export function publicSiteOrigin(): string {
  const u = readBackendPublicSiteOriginFromEnv(process.env);
  if (u) return u;
  if (process.env.NODE_ENV !== "production") {
    return URL_ENV_DEFAULTS.devPublicSiteOrigin;
  }
  throw new Error(
    "PUBLIC_URL (or FRONTEND_URL) must be set in apps/api/.env — see .env.example",
  );
}

/** API server origin (no path), e.g. http://localhost:9002 — for absolute media URLs */
export function apiServerOrigin(): string {
  const fromEnv = readApiOriginFromEnv(process.env);
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV !== "production") {
    return URL_ENV_DEFAULTS.devApiOrigin;
  }
  throw new Error("API_URL must be set in apps/api/.env — see .env.example");
}

/** Nest LISTEN origin used in bootstrap logs (already includes host:port). */
export function apiListenOrigin(host: string, port: number): string {
  const h = host === "0.0.0.0" ? "localhost" : host;
  return `http://${h}:${port}`;
}
