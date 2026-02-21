import {
  generateWebSiteSchema,
  generateOrganizationSchema,
} from '@/shared/utils/structured-data';
import { HomeClientWrapper } from './HomeClientWrapper';

/**
 * Homepage - Server component for SEO.
 * Structured data (JSON-LD) is rendered server-side so crawlers see it in the initial HTML.
 * HomeView is loaded via client wrapper for code splitting and interactivity.
 */
export default function Home() {
  const websiteSchema = generateWebSiteSchema('az');
  const organizationSchema = generateOrganizationSchema();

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
