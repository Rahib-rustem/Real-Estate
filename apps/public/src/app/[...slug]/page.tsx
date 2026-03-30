// Catch-all route to handle:
// 1. Single-segment CMS pages (e.g., /special-offers)
// 2. Multi-segment pathname-based filtering (e.g., /baki/alqi-satqi/menziller)
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { getCMSPageBySlug, CMSPage } from '@/shared/libs/api';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import type { Metadata } from 'next';
import sanitizeHtml from 'sanitize-html';

// Sanitize CMS content to prevent XSS attacks
function sanitizeCmsContent(content: string): string {
  return sanitizeHtml(content, {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 'b', 'i',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote',
      'a', 'img', 'figure', 'figcaption',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'div', 'span', 'pre', 'code',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      div: ['class'],
      span: ['class'],
      p: ['class'],
      '*': ['style'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedStyles: {
      '*': {
        'color': [/^#[0-9a-f]{3,6}$/i, /^rgb\(/],
        'background-color': [/^#[0-9a-f]{3,6}$/i, /^rgb\(/],
        'text-align': [/^left$/, /^right$/, /^center$/, /^justify$/],
        'font-size': [/^\d+(?:px|em|rem|%)$/],
        'font-weight': [/^bold$/, /^normal$/, /^\d{3}$/],
      },
    },
    disallowedTagsMode: 'discard',
  });
}

// Disable caching to ensure fresh content
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const baseUrl = publicSiteBaseUrl();

// List of reserved routes that should not be treated as CMS pages
const RESERVED_ROUTES = [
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

// Common static file extensions that should not be treated as CMS pages
const STATIC_FILE_EXTENSIONS = ['.ico', '.json', '.xml', '.txt', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.css', '.js', '.woff', '.woff2', '.ttf', '.eot'];

// Check if a slug looks like a static file
function isStaticFile(slug: string): boolean {
  return STATIC_FILE_EXTENSIONS.some(ext => slug.toLowerCase().endsWith(ext));
}

export default async function CatchAllRoute({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  
  // If it's a single segment, try to fetch as CMS page
  if (slug.length === 1) {
    const singleSlug = slug[0];
    
    // Skip reserved routes
    if (RESERVED_ROUTES.includes(singleSlug)) {
      // Re-export home page for reserved routes
      const HomePageWrapper = (await import('./HomePageWrapper')).default;
      return <HomePageWrapper />;
    }
    
    // Skip static files (favicon.ico, manifest.json, etc.)
    if (isStaticFile(singleSlug)) {
      // Return 404 for static files that don't exist
      notFound();
    }
    
    // Try to fetch as CMS page
    let page: CMSPage | null = null;
    try {
      page = await getCMSPageBySlug(singleSlug);
      
      // If page found and published, render it
      if (page && page.status === 'PUBLISHED') {
        // Generate structured data (JSON-LD) for SEO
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
            url: baseUrl,
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': `${baseUrl}/${singleSlug}`,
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
              item: baseUrl,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: page.title,
              item: `${baseUrl}/${singleSlug}`,
            },
          ],
        };

        return (
          <>
            {/* Structured Data - JSON-LD for SEO */}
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
                {/* Breadcrumbs */}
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
                  {/* Featured Image */}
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

                  {/* Article Meta */}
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
    } catch (err: any) {
      // If CMS page not found, fall through to home page with filtering
      // Don't show 404 for single segments - let home page handle it
      console.log(`[CatchAll] CMS page not found for "${singleSlug}", using home page`);
    }
  }
  
  // For multi-segment paths or if CMS page not found, use home page with filtering
  // The Home component will handle pathname parsing via usePathname()
  const HomePageWrapper = (await import('./HomePageWrapper')).default;
  return <HomePageWrapper />;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  
  // Only generate metadata for single-segment paths (potential CMS pages)
  // Skip reserved routes and static files
  if (slug.length === 1 && !RESERVED_ROUTES.includes(slug[0]) && !isStaticFile(slug[0])) {
    try {
      const page = await getCMSPageBySlug(slug[0]);
      
      if (page && page.status === 'PUBLISHED') {
        return {
          title: page.metaTitle || page.title,
          description: page.metaDescription || page.excerpt || '',
          keywords: page.metaKeywords?.split(',').map(k => k.trim()) || [],
          openGraph: {
            title: page.metaTitle || page.title,
            description: page.metaDescription || page.excerpt || '',
            images: page.featuredImage ? [page.featuredImage] : [],
            url: `${baseUrl}/${slug[0]}`,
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

