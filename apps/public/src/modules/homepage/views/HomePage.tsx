import { HomeClientWrapper } from '../components/HomeClientWrapper';
import { getHomeJsonLdSchemas } from '../methods/getHomeJsonLdSchemas';

/**
 * Homepage - Server component for SEO.
 * Structured data (JSON-LD) is rendered server-side so crawlers see it in the initial HTML.
 * HomeView is loaded via client wrapper for code splitting and interactivity.
 */
export default function HomePage() {
  const { websiteSchema, organizationSchema } = getHomeJsonLdSchemas();

  return (
    <>
      {/* Structured Data - JSON-LD rendered server-side for crawlers */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />

      <HomeClientWrapper />
    </>
  );
}
