import { store } from '@/store';
import { mediaApi } from '@/api/mediaApi';

/** Image item can be a platform URL (string) or pending upload (File) or external URL (string starting with http) */
export type ImageItem = string | File;

function isFile(item: ImageItem): item is File {
  return item instanceof File;
}

/** Check if a URL string is external (user-pasted) vs our platform URL */
function isExternalUrl(url: string): boolean {
  if (typeof url !== 'string' || !url.trim()) return false;
  if (url.startsWith('/')) return false; // relative path = ours
  try {
    const u = new URL(url);
    const apiBase = (import.meta.env.VITE_API_URL as string) || '';
    if (apiBase) {
      try {
        const apiHost = new URL(apiBase).host;
        return u.host !== apiHost;
      } catch {
        return u.origin !== window.location.origin;
      }
    }
    return u.origin !== window.location.origin;
  } catch {
    return false;
  }
}

/** Resolve a single image item to a platform URL */
async function resolveImageItem(item: ImageItem): Promise<string> {
  if (isFile(item)) {
    const result = await store.dispatch(mediaApi.endpoints.uploadEntityImage.initiate(item));
    if ('data' in result && result.data) {
      return result.data.url;
    }
    throw new Error('Upload failed');
  }
  if (isExternalUrl(item)) {
    const result = await store.dispatch(mediaApi.endpoints.importImageFromUrl.initiate(item));
    if ('data' in result && result.data) {
      return result.data.url;
    }
    throw new Error('Import failed');
  }
  return item; // already our platform URL
}

/** Resolve an array of image items to platform URLs */
async function resolveImageItems(items: ImageItem[]): Promise<string[]> {
  if (!items?.length) return [];
  const urls = await Promise.all(items.map(resolveImageItem));
  return urls;
}

/** Resolve a single image (string | File) to URL */
async function resolveSingleImage(item: ImageItem | undefined): Promise<string> {
  if (!item) return '';
  return resolveImageItem(item);
}

export interface ResidentialComplexImageFields {
  logoUrl?: ImageItem | string;
  coverImageUrl?: ImageItem | string;
  images?: ImageItem[];
  apartmentTypes?: Array<{ imageUrl?: ImageItem | string; [key: string]: any }>;
}

export interface AgencyImageFields {
  logoUrl?: ImageItem | string;
  bannerUrl?: ImageItem | string;
}

export interface SettingsBrandingFields {
  logo?: ImageItem[];
  favicon?: ImageItem[];
  loginBackground?: ImageItem[];
}

/** Prepare residential complex form data: upload Files, import external URLs, return final URLs */
export async function prepareResidentialComplexImages(
  data: ResidentialComplexImageFields
): Promise<{
  logoUrl: string;
  coverImageUrl: string;
  images: string[];
  apartmentTypes: Array<{ imageUrl: string; [key: string]: any }>;
}> {
  const [logoUrl, coverImageUrl, images, apartmentTypes] = await Promise.all([
    resolveSingleImage(data.logoUrl as ImageItem),
    resolveSingleImage(data.coverImageUrl as ImageItem),
    resolveImageItems((data.images || []) as ImageItem[]),
    Promise.all(
      (data.apartmentTypes || []).map(async (plan) => ({
        ...plan,
        imageUrl: await resolveSingleImage(plan.imageUrl as ImageItem),
      }))
    ),
  ]);

  return {
    logoUrl,
    coverImageUrl,
    images,
    apartmentTypes,
  };
}

/** Prepare agency form data: upload Files, import external URLs, return final URLs */
export async function prepareAgencyImages(
  data: AgencyImageFields
): Promise<{
  logoUrl: string;
  bannerUrl: string;
}> {
  const [logoUrl, bannerUrl] = await Promise.all([
    resolveSingleImage(data.logoUrl as ImageItem),
    resolveSingleImage(data.bannerUrl as ImageItem),
  ]);
  return { logoUrl, bannerUrl };
}

/** Prepare settings branding: upload Files, import external URLs, return final branding object */
export async function prepareSettingsBrandingImages(
  data: SettingsBrandingFields & { brandPrimary?: string; brandAccent?: string }
): Promise<{ logo: string[]; favicon: string[]; loginBackground: string[]; brandPrimary: string; brandAccent: string }> {
  const [logo, favicon, loginBackground] = await Promise.all([
    resolveImageItems((data.logo || []) as ImageItem[]),
    resolveImageItems((data.favicon || []) as ImageItem[]),
    resolveImageItems((data.loginBackground || []) as ImageItem[]),
  ]);
  return {
    logo,
    favicon,
    loginBackground,
    brandPrimary: data.brandPrimary || '#1d4ed8',
    brandAccent: data.brandAccent || '#f97316',
  };
}
