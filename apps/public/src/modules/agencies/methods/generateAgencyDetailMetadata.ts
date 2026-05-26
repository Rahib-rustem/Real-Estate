import type { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { getAgency } from '@/shared/libs/api';

const BASE_URL = publicSiteBaseUrl();

export async function generateAgencyDetailMetadata({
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
