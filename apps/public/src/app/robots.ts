import { MetadataRoute } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = publicSiteBaseUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/admin/',
        '/cabinet/',
        '/account/',
        '/favorites/',
        '/dashboard/',
        '/promotions/',
        '/business/apply/',
        '/create/',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

