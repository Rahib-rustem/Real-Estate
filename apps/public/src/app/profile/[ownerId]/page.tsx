import { notFound } from 'next/navigation';
import { getListings } from '@/lib/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { OwnerProfile } from '@/components/OwnerProfile';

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
      // Priority: If listing has ownerType === 'agent' AND user has agency info, treat as agent
      let isAgent = owner.userType === 'agent';
      
      // Check if listing was created as agent listing and if user has agency info
      const hasAgencyInfo = owner.agencyName || owner.agencyDescription || owner.agencyLogoUrl || owner.agencyBannerUrl;
      if (foundListing.ownerType === 'agent' && hasAgencyInfo) {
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
    const owner = ownerListings[0].owner;
    
    // Determine user type - check both owner.userType and listing.ownerType
    // Priority: If user has agent listings AND agency info, treat as agent
    // This ensures consistency with ListingDetail which checks listing.ownerType === 'agent'
    let isAgent = owner.userType === 'agent';
    
    // Check if they have any agent listings (listing.ownerType === 'agent')
    const hasAgentListings = ownerListings.some(l => l.ownerType === 'agent');
    const hasAgencyInfo = owner.agencyName || owner.agencyDescription || owner.agencyLogoUrl || owner.agencyBannerUrl;
    
    // If they have agent listings and agency info, treat as agent (even if userType is 'owner')
    if (hasAgentListings && hasAgencyInfo) {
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

export default async function ProfilePage({
  params,
}: {
  params: { ownerId: string };
}) {
  const { listings, owner, displayName } = await getOwnerListings(params.ownerId);

  if (!owner) {
    notFound();
  }

  // Debug: Log owner type to verify it's being set correctly
  console.log('ProfilePage - owner.userType:', owner.userType, 'owner.agencyName:', owner.agencyName);

  return <OwnerProfile owner={owner} listings={listings} displayName={displayName} />;
}

