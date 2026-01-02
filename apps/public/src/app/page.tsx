'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import {
  generateWebSiteSchema,
  generateOrganizationSchema,
} from '@/shared/utils/structured-data';

// Dynamically import HomeView for code splitting and better initial load
const HomeView = dynamic(() => import('@/modules/listings/views/HomeView'), {
  loading: () => (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-gray-400">Yüklənir...</div>
    </div>
  ),
  ssr: true, // Keep SSR for SEO
});

export default function Home() {
  // Generate structured data for homepage
  const websiteSchema = generateWebSiteSchema('az');
  const organizationSchema = generateOrganizationSchema();

  return (
    <>
      {/* Structured Data - JSON-LD for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />

      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-pulse text-gray-400">Yüklənir...</div>
        </div>
      }>
        <HomeView />
      </Suspense>
    </>
  );
}
