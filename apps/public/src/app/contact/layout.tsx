import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { generateContactPageSchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Əlaqə',
  description: 'Apartments.az ilə əlaqə saxlayın. Suallarınız, təklifləriniz və şikayətləriniz üçün bizimlə əlaqə saxlayın.',
  openGraph: {
    title: 'Əlaqə | Apartments.az',
    description: 'Apartments.az ilə əlaqə saxlayın.',
    url: `${baseUrl}/contact`,
  },
  alternates: {
    canonical: `${baseUrl}/contact`,
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  const contactSchema = generateContactPageSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Ana səhifə', url: '/' },
    { name: 'Əlaqə', url: '/contact' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  );
}
