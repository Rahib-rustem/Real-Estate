import { getAgency, getAgencyListings } from '@/shared/libs/api';
import {
  generateAgencySchema,
  generateBreadcrumbSchema,
} from '@/shared/utils/structured-data';

export async function fetchAgencyDetailData(agencyId: string) {
  let agency = null;
  let listings: Awaited<ReturnType<typeof getAgencyListings>>['data'] = [];
  let structuredData: { agency: object; breadcrumb: object } | null = null;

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

  return { agency, listings, structuredData };
}
