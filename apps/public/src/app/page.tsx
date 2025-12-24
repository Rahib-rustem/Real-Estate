'use client';

import HomeView from '@/modules/listings/views/HomeView';
import {
  generateWebSiteSchema,
  generateOrganizationSchema,
} from '@/shared/utils/structured-data';

export default function Home() {
  // Generate structured data for homepage
  const websiteSchema = generateWebSiteSchema('az');
  const organizationSchema = generateOrganizationSchema();

  return (
    <>
      {/* Structured Data - JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />

      <HomeView />
    </>
  );
}
