import { publicSiteBaseUrl } from '@/config/public-urls';

export const CMS_DYNAMIC = 'force-dynamic' as const;
export const CMS_REVALIDATE = 0;

export const cmsBaseUrl = publicSiteBaseUrl();

export const RESERVED_ROUTES = [
  'api',
  'admin',
  'listings',
  'agencies',
  'agency',
  'complexes',
  'profile',
  'account',
  'dashboard',
  'cabinet',
  'favorites',
  'create',
  'login',
  'register',
  'contact',
  'about',
  'privacy',
  'terms',
  'faq',
  'promotions',
  'newsletter',
];

const STATIC_FILE_EXTENSIONS = [
  '.ico', '.json', '.xml', '.txt', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp',
  '.css', '.js', '.woff', '.woff2', '.ttf', '.eot',
];

export function isStaticFile(slug: string): boolean {
  return STATIC_FILE_EXTENSIONS.some((ext) => slug.toLowerCase().endsWith(ext));
}
