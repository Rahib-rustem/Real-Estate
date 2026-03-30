import { MetadataRoute } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import {
  getListings,
  getAllPublishedCMSPages,
  getAllAgencies,
  getResidentialComplexes,
} from '@/shared/libs/api';

const baseUrl = publicSiteBaseUrl();

const SITEMAP_IDS = ['0', '1', '2', '3', '4'] as const;
const ID_STATIC = '0';
const ID_LISTINGS = '1';
const ID_AGENCIES = '2';
const ID_COMPLEXES = '3';
const ID_CMS = '4';

/**
 * Generate sitemap index - splits URLs across sub-sitemaps for better crawlability.
 * Google limit: 50,000 URLs per sitemap. Sub-sitemaps available at /sitemap/[id].xml
 */
export async function generateSitemaps() {
  return SITEMAP_IDS.map((id) => ({ id }));
}

async function getStaticPages(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily' as const, priority: 1 },
    { url: `${baseUrl}/agencies`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 },
    { url: `${baseUrl}/complexes`, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.8 },
    { url: `${baseUrl}/create`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.7 },
    { url: `${baseUrl}/faq`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${baseUrl}/privacy`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 },
    { url: `${baseUrl}/packages`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
    { url: `${baseUrl}/login`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
    { url: `${baseUrl}/register`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.5 },
  ];
}

async function getListingUrls(): Promise<MetadataRoute.Sitemap> {
  try {
    const response = await getListings({ limit: 10000 });
    const listings = Array.isArray(response?.data) ? response.data : [];
    return listings.map((listing) => ({
      url: `${baseUrl}/listings/${listing.id}`,
      lastModified: listing.updatedAt ? new Date(listing.updatedAt) : new Date(),
      changeFrequency: 'weekly' as const,
      priority: listing.status === 'published' ? 0.8 : 0.5,
      images: listing.media?.map((media) => media.url) || [],
    }));
  } catch (error) {
    console.error('Error fetching listings for sitemap:', error);
    return [];
  }
}

async function getAgencyUrls(): Promise<MetadataRoute.Sitemap> {
  try {
    const agencies = await getAllAgencies();
    return agencies.map((agency) => ({
      url: `${baseUrl}/agencies/${agency.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
  } catch (error) {
    console.error('Error fetching agencies for sitemap:', error);
    return [];
  }
}

async function getComplexUrls(): Promise<MetadataRoute.Sitemap> {
  try {
    const complexes = await getResidentialComplexes();
    return complexes.map((complex) => ({
      url: `${baseUrl}/complexes/${complex.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
  } catch (error) {
    console.error('Error fetching complexes for sitemap:', error);
    return [];
  }
}

async function getCmsUrls(): Promise<MetadataRoute.Sitemap> {
  try {
    const pages = await getAllPublishedCMSPages();
    return pages.map((page) => ({
      url: `${baseUrl}/${page.slug}`,
      lastModified: page.updatedAt ? new Date(page.updatedAt) : new Date(),
      changeFrequency: 'weekly' as const,
      priority: page.isFeatured ? 0.9 : 0.7,
      images: page.featuredImage ? [page.featuredImage] : [],
    }));
  } catch (error) {
    console.error('Error fetching CMS pages for sitemap:', error);
    return [];
  }
}

export default async function sitemap(props: {
  id: string | Promise<string>;
}): Promise<MetadataRoute.Sitemap> {
  const id = typeof props.id === 'string' ? props.id : await props.id;
  switch (id) {
    case ID_STATIC:
      return getStaticPages();
    case ID_LISTINGS:
      return getListingUrls();
    case ID_AGENCIES:
      return getAgencyUrls();
    case ID_COMPLEXES:
      return getComplexUrls();
    case ID_CMS:
      return getCmsUrls();
    default:
      return [];
  }
}
