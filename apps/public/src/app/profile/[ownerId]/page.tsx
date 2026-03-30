import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingStatus } from '@/lib/apartments-shared';
import { OwnerProfile } from '@/shared/components/profiles';
import { generatePersonSchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { publicSiteBaseUrl } from '@/config/public-urls';

const BASE_URL = publicSiteBaseUrl();

async function getOwnerListings(ownerId: string): Promise<{ listings: ListingResponse[]; owner: any; displayName: string }> {
  try {
    // Fetch all published listings and filter by ownerId
    const response = await getListings({
      ownerId,
      status: ListingStatus.PUBLISHED,
      page: 1,
      limit: 1000
    });
    const ownerListings = response.data;

    if (ownerListings.length === 0) {
      // Try to get any listing to get owner info
      const allListings = await getListings({ page: 1, limit: 1000 });
      const foundListing = allListings.data.find((l) => l.ownerId === ownerId);

      if (!foundListing || !foundListing.owner) {
        return { listings: [], owner: null, displayName: '' };
      }

      const owner = foundListing.owner;

    // Determine user type - check both owner.userType and listing.ownerType
    // Priority: If listing has ownerType === 'agent', treat as agent (even without agency info)
    let isAgent = owner.userType === 'agent';

    // If listing was created as agent listing, treat user as agent
    // This is the primary indicator - user selected "Mən vasitəçiyəm" when creating listing
    if (foundListing.ownerType === 'agent') {
      isAgent = true;
    }

      // Determine display name
      let displayName = owner.mobileNumber;
      if (isAgent) {
        // For agent, use agencyName if exists
        if (owner.agencyName) {
          displayName = owner.agencyName;
        }
      } else {
        // For owner, try to get name from listing's contactName
        if (foundListing.propertyDetails?.contactName) {
          displayName = foundListing.propertyDetails.contactName;
        } else {
          // Try other listings
          const nameListing = allListings.data.find((l) =>
            l.ownerId === ownerId && l.propertyDetails?.contactName
          );
          if (nameListing?.propertyDetails?.contactName) {
            displayName = nameListing.propertyDetails.contactName;
          }
        }
      }

      // Ensure owner object has correct userType for display
      const ownerWithType = {
        ...owner,
        userType: isAgent ? 'agent' : 'owner',
      };

      return { listings: [], owner: ownerWithType, displayName };
    }

    // Get owner info from first listing
    const owner = ownerListings[0]?.owner;

    if (!owner) {
      return { listings: [], owner: null, displayName: '' };
    }

    // Determine user type - check both owner.userType and listing.ownerType
    // Priority: If user has agent listings, treat as agent (primary indicator)
    // This ensures consistency with ListingDetail which checks listing.ownerType === 'agent'
    let isAgent = owner.userType === 'agent';

    // Check if they have any agent listings (listing.ownerType === 'agent')
    // If they created listings as agent, they ARE an agent (even if userType in DB wasn't updated yet)
    const hasAgentListings = ownerListings.some(l => l.ownerType === 'agent');
    if (hasAgentListings) {
      isAgent = true;
    }

    // Determine display name
    let displayName = owner.mobileNumber;
    if (isAgent) {
      // For agent, use agencyName if exists
      if (owner.agencyName) {
        displayName = owner.agencyName;
      }
    } else {
      // For owner, try to get name from listing's contactName
      const nameListing = ownerListings.find((l) => l.propertyDetails?.contactName);
      if (nameListing?.propertyDetails?.contactName) {
        displayName = nameListing.propertyDetails.contactName;
      }
    }

    // Ensure owner object has correct userType for display
    const ownerWithType = {
      ...owner,
      userType: isAgent ? 'agent' : 'owner',
    };

    return { listings: ownerListings, owner: ownerWithType, displayName };
  } catch (err) {
    console.error('Error fetching owner listings:', err);
    return { listings: [], owner: null, displayName: '' };
  }
}

export async function generateMetadata({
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

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ ownerId: string }>;
}) {
  const { ownerId } = await params;
  const { listings, owner, displayName } = await getOwnerListings(ownerId);

  if (!owner) {
    notFound();
  }

  const personSchema = generatePersonSchema({
    id: ownerId,
    name: displayName,
    phone: owner.mobileNumber,
    userType: owner.userType,
    agencyName: owner.agencyName,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Ana səhifə', url: '/' },
    { name: displayName, url: `/profile/${ownerId}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <OwnerProfile owner={owner} listings={listings} displayName={displayName} />
    </>
  );
}
