'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ListingResponse, PropertyCategory } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface AgencyProfileProps {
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
}

export function AgencyProfile({ owner, listings }: AgencyProfileProps) {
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

  const publishedListings = listings.filter((l) => l.status === 'published');
  const totalListings = publishedListings.length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Agency Banner */}
      {owner.agencyBannerUrl && (
        <div className="relative h-64 md:h-80 bg-gradient-to-r from-blue-600 to-blue-800 overflow-hidden">
          <OptimizedImage
            src={owner.agencyBannerUrl}
            alt={owner.agencyName || t('cabinet.agencyBanner')}
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/20" />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Agency Information Section */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left Side - Logo and Stats */}
            <div className="flex-shrink-0">
              <div className="relative w-24 h-24 bg-black rounded-lg flex items-center justify-center mb-4 shadow-md overflow-hidden">
                {owner.agencyLogoUrl ? (
                  <OptimizedImage
                    src={owner.agencyLogoUrl}
                    alt={owner.agencyName || t('cabinet.agencyLogo')}
                    fill
                    className="object-contain p-2"
                  />
                ) : (
                  <span className="text-white text-2xl font-bold">
                    {owner.agencyName ? owner.agencyName.slice(0, 2).toUpperCase() : 'AG'}
                  </span>
                )}
              </div>
              <div className="text-center">
                <Link
                  href={`/agency/${owner.id}`}
                  className="block w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold"
                >
                  {t('agencies.listingsCount').replace('{{count}}', String(totalListings))}
                </Link>
              </div>
            </div>

            {/* Center - Agency Info */}
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {owner.agencyName || t('cabinet.realEstateAgency')}
              </h1>
              <p className="text-sm text-gray-600 mb-4">{t('cabinet.realEstateAgency')}</p>
              
              {owner.agencyDescription && (
                <p className="text-gray-700 mb-4 leading-relaxed">{owner.agencyDescription}</p>
              )}

              <div className="space-y-2">
                {owner.agencyWorkingHours && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{owner.agencyWorkingHours}</span>
                  </div>
                )}

                {owner.agencyAddress && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <Link
                      href={`https://maps.google.com/?q=${encodeURIComponent(owner.agencyAddress)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-600 underline"
                    >
                      {owner.agencyAddress}
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Contact */}
            <div className="flex-shrink-0">
              <Button type="button" variant="success" className="w-full px-6 py-3 flex items-center justify-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                {t('agencies.showPhone')}
              </Button>
            </div>
          </div>
        </div>

        {/* Category Navigation */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">
              {listingTypeFilter === 'rent' ? t('nav.rent') : listingTypeFilter === 'sale' ? t('listings.sale') : t('listings.allListings')}
            </h2>
            {filteredListings.length > 0 && (
              <Link
                href={`/agency/${owner.id}`}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {t('agencies.viewAllOffers').replace('{{count}}', String(totalListings))}
              </Link>
            )}
          </div>

          {/* Category Filter Buttons */}
          <div className="flex gap-2 flex-wrap mb-4">
            <Button
              type="button"
              variant={categoryFilter === 'all' ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('agencies.allSections')}
            </Button>
            <Button
              type="button"
              variant={listingTypeFilter === 'rent' ? 'primary' : 'outline'}
              onClick={() => setListingTypeFilter(listingTypeFilter === 'rent' ? 'all' : 'rent')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                listingTypeFilter === 'rent'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('nav.rent')}
            </Button>
            <Button
              type="button"
              variant={listingTypeFilter === 'sale' ? 'primary' : 'outline'}
              onClick={() => setListingTypeFilter(listingTypeFilter === 'sale' ? 'all' : 'sale')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                listingTypeFilter === 'sale'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('listings.sale')}
            </Button>
            <Button
              type="button"
              variant={categoryFilter === PropertyCategory.NEW_CONSTRUCTION ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.NEW_CONSTRUCTION ? 'all' : PropertyCategory.NEW_CONSTRUCTION)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.NEW_CONSTRUCTION
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('nav.newConstruction')}
            </Button>
            <Button
              type="button"
              variant={categoryFilter === PropertyCategory.APARTMENTS ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.APARTMENTS ? 'all' : PropertyCategory.APARTMENTS)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.APARTMENTS
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('agencies.oldConstructions')}
            </Button>
            <Button
              type="button"
              variant={categoryFilter === PropertyCategory.HOUSES ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.HOUSES ? 'all' : PropertyCategory.HOUSES)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.HOUSES
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('agencies.housesGardens')}
            </Button>
            <Button
              type="button"
              variant={categoryFilter === PropertyCategory.COMMERCIAL ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.COMMERCIAL ? 'all' : PropertyCategory.COMMERCIAL)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.COMMERCIAL
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('agencies.offices')}
            </Button>
            <Button
              type="button"
              variant={categoryFilter === PropertyCategory.LAND ? 'primary' : 'outline'}
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.LAND ? 'all' : PropertyCategory.LAND)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.LAND
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {t('filter.land')}
            </Button>
          </div>
        </div>

        {/* Listings Grid */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          {filteredListings.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">{t('agencies.noListings')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

