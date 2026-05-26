import { getListings } from '@/shared/libs/api';
import { ListingResponse, ListingStatus } from '@/lib/apartments-shared';

export async function getOwnerListings(
  ownerId: string,
): Promise<{ listings: ListingResponse[]; owner: any; displayName: string }> {
  try {
    const response = await getListings({
      ownerId,
      status: ListingStatus.PUBLISHED,
      page: 1,
      limit: 1000,
    });
    const ownerListings = response.data;

    if (ownerListings.length === 0) {
      const allListings = await getListings({ page: 1, limit: 1000 });
      const foundListing = allListings.data.find((l) => l.ownerId === ownerId);

      if (!foundListing || !foundListing.owner) {
        return { listings: [], owner: null, displayName: '' };
      }

      const owner = foundListing.owner;
      let isAgent = owner.userType === 'agent';

      if (foundListing.ownerType === 'agent') {
        isAgent = true;
      }

      let displayName = owner.mobileNumber;
      if (isAgent) {
        if (owner.agencyName) {
          displayName = owner.agencyName;
        }
      } else {
        if (foundListing.propertyDetails?.contactName) {
          displayName = foundListing.propertyDetails.contactName;
        } else {
          const nameListing = allListings.data.find(
            (l) => l.ownerId === ownerId && l.propertyDetails?.contactName,
          );
          if (nameListing?.propertyDetails?.contactName) {
            displayName = nameListing.propertyDetails.contactName;
          }
        }
      }

      const ownerWithType = {
        ...owner,
        userType: isAgent ? 'agent' : 'owner',
      };

      return { listings: [], owner: ownerWithType, displayName };
    }

    const owner = ownerListings[0]?.owner;

    if (!owner) {
      return { listings: [], owner: null, displayName: '' };
    }

    let isAgent = owner.userType === 'agent';
    const hasAgentListings = ownerListings.some((l) => l.ownerType === 'agent');
    if (hasAgentListings) {
      isAgent = true;
    }

    let displayName = owner.mobileNumber;
    if (isAgent) {
      if (owner.agencyName) {
        displayName = owner.agencyName;
      }
    } else {
      const nameListing = ownerListings.find((l) => l.propertyDetails?.contactName);
      if (nameListing?.propertyDetails?.contactName) {
        displayName = nameListing.propertyDetails.contactName;
      }
    }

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
