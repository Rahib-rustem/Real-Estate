import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { getResidentialComplex } from '@/shared/libs/api';
import { generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { generateResidentialComplexSchema } from '@/shared/utils/structured-data';

const BASE_URL = publicSiteBaseUrl();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  try {
    const complex = await getResidentialComplex(id);
    const name = complex.nameAz || complex.name;
    const title = `${name} - Yaşayış Kompleksi | Apartments.az`;

    const pricePart = complex.priceRangeMin
      ? `${Math.round(complex.priceRangeMin).toLocaleString()} AZN-dən başlayan qiymətlər.`
      : '';
    const locationPart = [complex.city, complex.district].filter(Boolean).join(', ');
    const description = `${name} yaşayış kompleksi${locationPart ? ` - ${locationPart}` : ''}. ${pricePart} ${complex.totalApartments ? `${complex.totalApartments} mənzil.` : ''}`.trim().substring(0, 160);

    const ogImage = complex.coverImageUrl || (complex.images?.[0]);

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${BASE_URL}/complexes/${id}`,
        type: 'website',
        ...(ogImage && { images: [{ url: ogImage, alt: name }] }),
      },
      twitter: {
        card: ogImage ? 'summary_large_image' : 'summary',
        title,
        description,
        ...(ogImage && { images: [ogImage] }),
      },
      alternates: {
        canonical: `${BASE_URL}/complexes/${id}`,
      },
    };
  } catch {
    return {
      title: 'Yaşayış Kompleksi | Apartments.az',
      description: 'Yaşayış kompleksi haqqında məlumat',
    };
  }
}

export default async function ComplexDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let structuredData = null;
  try {
    const complex = await getResidentialComplex(id);
    structuredData = {
      complex: generateResidentialComplexSchema(complex),
      breadcrumb: generateBreadcrumbSchema([
        { name: 'Ana səhifə', url: '/' },
        { name: 'Yaşayış kompleksləri', url: '/complexes' },
        { name: complex.nameAz || complex.name, url: `/complexes/${id}` },
      ]),
    };
  } catch {
    // Structured data is optional
  }

  return (
    <>
      {structuredData && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData.complex) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData.breadcrumb) }}
          />
        </>
      )}
      {children}
    </>
  );
}
