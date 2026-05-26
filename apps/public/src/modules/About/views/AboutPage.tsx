import { Metadata } from 'next';
import { generateOrganizationSchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { AboutPageClient } from '../components/AboutPageClient';

export const metadata: Metadata = {
  title: 'Haqqımızda | Apartments.az',
  description: 'Apartments.az - Azərbaycanın ən böyük və etibarlı daşınmaz əmlak platforması. Missiyamız, viziyamız və üstünlüklərimiz haqqında məlumat.',
  openGraph: {
    title: 'Haqqımızda | Apartments.az',
    description: 'Azərbaycanın ən böyük və etibarlı daşınmaz əmlak platforması haqqında məlumat.',
    type: 'website',
  },
};

export default function AboutPage() {
  const organizationSchema = generateOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Ana səhifə', url: '/' },
    { name: 'Haqqımızda', url: '/about' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <AboutPageClient />
    </>
  );
}
