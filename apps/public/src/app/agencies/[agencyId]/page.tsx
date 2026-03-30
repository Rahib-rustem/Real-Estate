import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { getAgency, getAgencyListings } from '@/shared/libs/api';
import { generateAgencySchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { AgencyView } from '@/modules/agencies';

const BASE_URL = publicSiteBaseUrl();

export async function generateMetadata({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}): Promise<Metadata> {
  const { agencyId } = await params;

  try {
    const agency = await getAgency(agencyId);
    const title = `${agency.name} - Əmlak Agentliyi | Apartments.az`;
    const description = agency.description
      ? agency.description.substring(0, 160)
      : `${agency.name} agentliyinin əmlak elanları. ${agency.listingCount || 0} aktiv elan.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${BASE_URL}/agencies/${agencyId}`,
        type: 'profile',
        ...(agency.logoUrl && { images: [{ url: agency.logoUrl, alt: agency.name }] }),
      },
      twitter: {
        card: 'summary',
        title,
        description,
        ...(agency.logoUrl && { images: [agency.logoUrl] }),
      },
      alternates: {
        canonical: `${BASE_URL}/agencies/${agencyId}`,
      },
    };
  } catch {
    return {
      title: 'Agentlik | Apartments.az',
      description: 'Əmlak agentliyi məlumatları',
    };
  }
}

export default async function AgencyPage({
  params,
}: {
  params: Promise<{ agencyId: string }>;
}) {
  const { agencyId } = await params;

  let agency = null;
  let listings: any[] = [];
  let structuredData = null;

  try {
    const [agencyData, listingsResponse] = await Promise.all([
      getAgency(agencyId),
      getAgencyListings(agencyId),
    ]);
    agency = agencyData;
    listings = listingsResponse?.data || [];

    structuredData = {
      agency: generateAgencySchema({
        id: agencyId,
        name: agency.name,
        description: agency.description,
        address: agency.address,
        phone: agency.phone,
        workingHours: agency.workingHours,
        logo: agency.logoUrl,
        banner: agency.bannerUrl,
      }),
      breadcrumb: generateBreadcrumbSchema([
        { name: 'Ana səhifə', url: '/' },
        { name: 'Agentliklər', url: '/agencies' },
        { name: agency.name, url: `/agencies/${agencyId}` },
      ]),
    };
  } catch {
    // Structured data is optional — page still renders
  }

  return (
    <>
      {structuredData && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData.agency) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData.breadcrumb) }}
          />
        </>
      )}
      <AgencyView initialAgency={agency} initialListings={listings} />
    </>
  );
}
