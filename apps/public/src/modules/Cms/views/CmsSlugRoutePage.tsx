import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCMSPageBySlug, CMSPage } from '@/shared/libs/api';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import HomePage from '@/modules/homepage/views/HomePage';
import { sanitizeCmsContent } from '../methods/sanitizeCmsContent';
import {
  cmsBaseUrl,
  RESERVED_ROUTES,
  isStaticFile,
} from '../methods/cmsRouteConstants';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CmsSlugRoutePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;

  if (slug.length === 1) {
    const singleSlug = slug[0];

    if (RESERVED_ROUTES.includes(singleSlug)) {
      return <HomePage />;
    }

    if (isStaticFile(singleSlug)) {
      notFound();
    }

    let page: CMSPage | null = null;
    try {
      page = await getCMSPageBySlug(singleSlug);

      if (page && page.status === 'PUBLISHED') {
        const articleSchema = {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: page.metaTitle || page.title,
          description: page.metaDescription || page.excerpt || page.content.substring(0, 160),
          image: page.featuredImage || undefined,
          datePublished: page.publishedAt || page.createdAt,
          dateModified: page.updatedAt,
          author: {
            '@type': 'Person',
            name: page.author?.profileData?.firstName && page.author?.profileData?.lastName
              ? `${page.author.profileData.firstName} ${page.author.profileData.lastName}`
              : page.author?.mobileNumber || 'Admin',
          },
          publisher: {
            '@type': 'Organization',
            name: 'Apartments.az',
            url: cmsBaseUrl,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${cmsBaseUrl}/${singleSlug}`,
          },
        };

        const breadcrumbSchema = {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Ana səhifə',
              item: cmsBaseUrl,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: page.title,
              item: `${cmsBaseUrl}/${singleSlug}`,
            },
          ],
        };

        return (
          <>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
            />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <div className="min-h-screen bg-gray-50 py-12">
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <nav className="mb-6 text-sm text-gray-600">
                  <ol className="flex items-center space-x-2">
                    <li>
                      <Link href="/" className="hover:text-gray-900">Ana səhifə</Link>
                    </li>
                    <li>/</li>
                    <li className="text-gray-900">{page.title}</li>
                  </ol>
                </nav>

                <article className="bg-white rounded-lg shadow-sm p-8">
                  {page.featuredImage && (
                    <div className="mb-6 relative w-full aspect-video">
                      <OptimizedImage
                        src={page.featuredImage}
                        alt={page.title}
                        fill
                        className="rounded-lg object-cover"
                      />
                    </div>
                  )}

                  <h1 className="text-4xl font-bold text-gray-900 mb-6">{page.title}</h1>

                  {page.excerpt && (
                    <p className="text-lg text-gray-600 mb-6 italic border-l-4 border-blue-500 pl-4">
                      {page.excerpt}
                    </p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-6 pb-6 border-b">
                    {page.publishedAt && (
                      <time dateTime={new Date(page.publishedAt).toISOString()}>
                        {new Date(page.publishedAt).toLocaleDateString('az-AZ', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </time>
                    )}
                    {page.viewCount > 0 && (
                      <span>👁️ {page.viewCount} baxış</span>
                    )}
                  </div>

                  <div
                    className="prose prose-blue max-w-none space-y-6 text-gray-700"
                    dangerouslySetInnerHTML={{ __html: sanitizeCmsContent(page.content) }}
                  />
                </article>
              </div>
            </div>
          </>
        );
      }
    } catch {
      console.log(`[CatchAll] CMS page not found for "${singleSlug}", using home page`);
    }
  }

  return <HomePage />;
}

export async function generateCmsSlugMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (slug.length === 1 && !RESERVED_ROUTES.includes(slug[0]) && !isStaticFile(slug[0])) {
    try {
      const page = await getCMSPageBySlug(slug[0]);

      if (page && page.status === 'PUBLISHED') {
        return {
          title: page.metaTitle || page.title,
          description: page.metaDescription || page.excerpt || '',
          keywords: page.metaKeywords?.split(',').map((k) => k.trim()) || [],
          openGraph: {
            title: page.metaTitle || page.title,
            description: page.metaDescription || page.excerpt || '',
            images: page.featuredImage ? [page.featuredImage] : [],
            url: `${cmsBaseUrl}/${slug[0]}`,
          },
        };
      }
    } catch {
      // Fall through to default metadata
    }
  }

  return {
    title: 'Apartments.az - Daşınmaz Əmlak Platforması',
  };
}
