import type { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import { getOwnerListings } from './getOwnerListings';

const BASE_URL = publicSiteBaseUrl();

export async function generateProfileMetadata({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}): Promise<Metadata> {
  const { ownerId } = await params;

  try {
    const { owner, displayName, listings } = await getOwnerListings(ownerId);
    if (!owner) {
      return { title: 'Profil tapılmadı | Apartments.az' };
    }

    const isAgent = owner.userType === 'agent';
    const typeName = isAgent ? 'Əmlak agenti' : 'Mülk sahibi';
    const title = `${displayName} - ${typeName} | Apartments.az`;
    const description = `${displayName} - ${listings.length} aktiv elan. Apartments.az platformasında əmlak elanlarına baxın.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `${BASE_URL}/profile/${ownerId}`,
        type: 'profile',
      },
      twitter: {
        card: 'summary',
        title,
        description,
      },
      alternates: {
        canonical: `${BASE_URL}/profile/${ownerId}`,
      },
    };
  } catch {
    return {
      title: 'Profil | Apartments.az',
    };
  }
}
