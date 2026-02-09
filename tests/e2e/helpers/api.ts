import type { APIRequestContext } from '@playwright/test';
import { env } from './env';

export async function apiGet<T>(
  request: APIRequestContext,
  path: string,
  token?: string,
): Promise<T> {
  const response = await request.get(`${env.apiBaseUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok()) {
    const message = await readErrorMessage(response);
    throw new Error(`GET ${path} failed: ${response.status()} ${message}`);
  }
  return readJson<T>(response);
}

export async function apiPost<T>(
  request: APIRequestContext,
  path: string,
  data: unknown,
  token?: string,
): Promise<T> {
  const response = await request.post(`${env.apiBaseUrl}${path}`, {
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok()) {
    const message = await readErrorMessage(response);
    throw new Error(`POST ${path} failed: ${response.status()} ${message}`);
  }
  return readJson<T>(response);
}

export async function apiPatch<T>(
  request: APIRequestContext,
  path: string,
  data: unknown,
  token?: string,
): Promise<T> {
  const response = await request.patch(`${env.apiBaseUrl}${path}`, {
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok()) {
    const message = await readErrorMessage(response);
    throw new Error(`PATCH ${path} failed: ${response.status()} ${message}`);
  }
  return readJson<T>(response);
}

async function readErrorMessage(response: any) {
  try {
    const payload = await response.json();
    const msg =
      payload?.messageAz ||
      payload?.message ||
      payload?.error ||
      '';
    return msg ? `- ${msg}` : `- ${JSON.stringify(payload)}`;
  } catch {
    return '';
  }
}

async function readJson<T>(response: any): Promise<T> {
  if (response.status() === 204) {
    return null as T;
  }
  const text = await response.text();
  if (!text) {
    return null as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return null as T;
  }
}
