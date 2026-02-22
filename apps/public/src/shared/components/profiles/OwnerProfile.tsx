'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ListingResponse, PropertyCategory, ListingType, ListingStatus } from '@/lib/apartments-shared';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingCard } from '@/shared/components/listings';

interface OwnerProfileProps {
  owner: {
    id: string;
    mobileNumber: string;
    profileData?: {
      firstName?: string;
      lastName?: string;
      email?: string;
      avatarUrl?: string;
    };
    userType: 'owner' | 'agent';
    agencyName?: string;
    agencyDescription?: string;
    agencyLogoUrl?: string;
    agencyBannerUrl?: string;
    agencyAddress?: string;
    agencyWorkingHours?: string;
  };
  listings: ListingResponse[];
  displayName: string;
}

const getCategoryName = (category?: PropertyCategory): string => {
  const categoryNames: Record<string, string> = {
    [PropertyCategory.ALL]: 'Bütün bölmələr',
    [PropertyCategory.APARTMENTS]: 'Mənzillər',
    [PropertyCategory.HOUSES]: 'Həyət evləri/Bağ evləri',
    [PropertyCategory.NEW_CONSTRUCTION]: 'Yeni tikililər',
    [PropertyCategory.COMMERCIAL]: 'Kommersiya',
    [PropertyCategory.LAND]: 'Torpaq',
  };
  return categoryNames[category || ''] || 'Digər';
};

export function OwnerProfile({ owner, listings, displayName }: OwnerProfileProps) {
  const { t } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [listingTypeFilter, setListingTypeFilter] = useState<string>('all');

  const filteredListings = listings.filter((listing) => {
    if (categoryFilter !== 'all' && listing.propertyCategory !== categoryFilter) {
      return false;
    }
    if (listingTypeFilter !== 'all' && listing.listingType !== listingTypeFilter) {
      return false;
    }
    return true;
  });

  const publishedListings = listings.filter((l) => l.status === ListingStatus.PUBLISHED);
  const totalListings = publishedListings.length;

  // Determine if this is an agent - check owner.userType first
  // The profile page already sets owner.userType correctly, but we add fallback check for consistency
  let isAgent = owner.userType === 'agent';
  
  // Additional check: if userType is not clearly 'agent', check if they have agent listings
  // If they created listings as agent (ownerType === 'agent'), they ARE an agent
  // This ensures consistency even if the owner object wasn't properly updated
  if (!isAgent && listings.length > 0) {
    const hasAgentListings = listings.some(l => l.ownerType === 'agent');
    if (hasAgentListings) {
      isAgent = true;
    }
  }
  
  // Get profile photo - for agent: agencyLogoUrl, for owner: avatarUrl or profileData.avatarUrl or default
  const profilePhoto = isAgent 
    ? owner.agencyLogoUrl 
    : (owner.profileData?.avatarUrl || null);
  
  // Get initials for default avatar
  const getInitials = () => {
    if (isAgent) {
      return owner.agencyName?.slice(0, 2).toUpperCase() || displayName.slice(0, 2).toUpperCase() || 'AG';
    } else {
      // For owner, try to get initials from name or mobile number
      if (displayName && displayName !== owner.mobileNumber) {
        return displayName.slice(0, 2).toUpperCase();
      }
      return owner.mobileNumber.slice(-2).toUpperCase() || 'U';
    }
  };

  const openGoogleMaps = (address: string) => {
    const encodedAddress = encodeURIComponent(address);
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Banner */}
      {(isAgent && owner.agencyBannerUrl) && (
        <div className="relative h-64 md:h-80 bg-gradient-to-r from-blue-600 to-blue-800 overflow-hidden">
          <OptimizedImage
            src={owner.agencyBannerUrl}
            alt={displayName || t('cabinet.agencyBanner')}
            fill
            className="object-cover"
            unoptimized
          />
          <div className="absolute inset-0 bg-black opacity-30" />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Info Card */}
        <div className={`bg-white rounded-2xl shadow-lg p-6 md:p-8 ${(isAgent && owner.agencyBannerUrl) ? '-mt-24 relative z-10' : ''}`}>
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Profile Photo/Logo */}
            <div className="flex-shrink-0 text-center md:text-left">
              {profilePhoto ? (
                <OptimizedImage
                  src={profilePhoto}
                  alt={displayName}
                  width={isAgent ? 96 : 128}
                  height={isAgent ? 96 : 128}
                  className={`${isAgent ? 'w-24 h-24' : 'w-32 h-32'} rounded-full object-cover border-4 border-white shadow-md mx-auto md:mx-0`}
                  unoptimized
                />
              ) : (
                <div className={`${isAgent ? 'w-24 h-24' : 'w-32 h-32'} bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center ${isAgent ? 'text-3xl' : 'text-4xl'} font-bold text-white border-4 border-white shadow-md mx-auto md:mx-0`}>
                  {getInitials()}
                </div>
              )}
              <h1 className="text-3xl font-bold text-gray-900 mt-4">{displayName}</h1>
              <p className="text-md text-gray-600">
                {isAgent ? t('cabinet.realEstateAgency') : t('listingDetail.ownerDefault')}
              </p>
              {totalListings > 0 && (
                <div className="mt-2">
                  <span className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold">
                    {t('agencies.listingsCount').replace('{{count}}', String(totalListings))}
                  </span>
                </div>
              )}
            </div>

            {/* Description and Contact */}
            <div className="flex-1 mt-6 md:mt-0">
              {isAgent && owner.agencyDescription && (
                <p className="text-gray-700 leading-relaxed mb-4">{owner.agencyDescription}</p>
              )}

              {!isAgent && (
                <p className="text-gray-700 leading-relaxed mb-4">
                  {owner.profileData?.firstName || owner.profileData?.lastName 
                    ? `${owner.profileData.firstName || ''} ${owner.profileData.lastName || ''}`.trim()
                    : 'Mülkiyyətçi profil səhifəsi'
                  }
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-gray-700">
                {isAgent && owner.agencyWorkingHours && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{owner.agencyWorkingHours}</span>
                  </div>
                )}
                {(isAgent && owner.agencyAddress) && (
                  <button
                    onClick={() => openGoogleMaps(owner.agencyAddress || '')}
                    className="flex items-center gap-2 text-left hover:underline text-blue-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>{owner.agencyAddress}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Category Navigation */}
        {totalListings > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mt-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Elanlar</h2>
            <div className="flex gap-2 flex-wrap mb-4">
              <button
                onClick={() => { setCategoryFilter('all'); setListingTypeFilter('all'); }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  categoryFilter === 'all' && listingTypeFilter === 'all'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Bütün bölmələr ({listings.length})
              </button>
              {Object.values(PropertyCategory)
                .filter(c => c !== PropertyCategory.ALL)
                .map((category) => {
                  const count = listings.filter(l => l.propertyCategory === category).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={category}
                      onClick={() => { setCategoryFilter(category); setListingTypeFilter('all'); }}
                      className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                        categoryFilter === category && listingTypeFilter === 'all'
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {getCategoryName(category)} ({count})
                    </button>
                  );
                })}
              <button
                onClick={() => { setListingTypeFilter(ListingType.RENT); setCategoryFilter('all'); }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  listingTypeFilter === ListingType.RENT && categoryFilter === 'all'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Kirayə ({listings.filter(l => l.listingType === ListingType.RENT).length})
              </button>
              <button
                onClick={() => { setListingTypeFilter(ListingType.SALE); setCategoryFilter('all'); }}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  listingTypeFilter === ListingType.SALE && categoryFilter === 'all'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Satış ({listings.filter(l => l.listingType === ListingType.SALE).length})
              </button>
            </div>

            {/* Listings Grid */}
            {filteredListings.length === 0 ? (
              <div className="text-center py-12 text-gray-600">
                Bu {isAgent ? 'agentliyə' : 'mülkiyyətçiyə'} aid heç bir elan tapılmadı.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredListings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

