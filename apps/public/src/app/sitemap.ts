import { MetadataRoute } from 'next';
import { getListings, getAllPublishedCMSPages } from '@/shared/libs/api';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

  try {
    // Fetch up to 10,000 listings (increase limit for comprehensive sitemap)
    const response = await getListings({ limit: 10000 });
    const listings = response.data;

    // Map listings to sitemap entries with images
    const listingUrls: MetadataRoute.Sitemap = listings.map((listing) => ({
      url: `${baseUrl}/listings/${listing.id}`,
      lastModified: listing.updatedAt ? new Date(listing.updatedAt) : new Date(),
      changeFrequency: 'weekly' as const,
      priority: listing.status === 'published' ? 0.8 : 0.5,
      // Include images for better SEO (Google uses this for image search)
      images: listing.media?.map((media) => media.url) || [],
    }));

    // Static pages
    const staticPages: MetadataRoute.Sitemap = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 1,
      },
      {
        url: `${baseUrl}/create`,
        lastModified: new Date(),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      },
      {
        url: `${baseUrl}/login`,
        lastModified: new Date(),
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      },
      {
        url: `${baseUrl}/register`,
        lastModified: new Date(),
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      },
      // TODO: Add category landing pages when created
      // {
      //   url: `${baseUrl}/menzil-satisi`,
      //   lastModified: new Date(),
      //   changeFrequency: 'daily' as const,
      //   priority: 0.9,
      // },
    ];

    // Fetch published CMS pages
    let cmsPages: MetadataRoute.Sitemap = [];
    try {
      const pages = await getAllPublishedCMSPages();
      cmsPages = pages.map((page) => ({
        url: `${baseUrl}/${page.slug}`,
        lastModified: page.updatedAt ? new Date(page.updatedAt) : new Date(),
        changeFrequency: 'weekly' as const,
        priority: page.isFeatured ? 0.9 : 0.7,
        images: page.featuredImage ? [{ url: page.featuredImage }] : [],
      }));
    } catch (error) {
      console.error('Error fetching CMS pages for sitemap:', error);
    }

    return [...staticPages, ...listingUrls, ...cmsPages];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return minimal sitemap on error
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 1,
      },
    ];
  }
}

