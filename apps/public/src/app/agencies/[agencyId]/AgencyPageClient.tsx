'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ListingCard } from '@/shared/components/listings';
import { ListingResponse, ListingType, PropertyCategory } from '@/lib/apartments-shared';

interface AgencyPageClientProps {
  agency: any;
  initialListings: ListingResponse[];
}

export function AgencyPageClient({ agency, initialListings }: AgencyPageClientProps) {
  const [selectedFilter, setSelectedFilter] = useState<'all' | ListingType | PropertyCategory>('all');
  const [showPhone, setShowPhone] = useState(false);

  // Filter listings based on selected filter
  const filteredListings = initialListings.filter((listing) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === ListingType.SALE) return listing.listingType === ListingType.SALE;
    if (selectedFilter === ListingType.RENT) return listing.listingType === ListingType.RENT;
    if (selectedFilter === PropertyCategory.NEW_CONSTRUCTION) return listing.propertyCategory === PropertyCategory.NEW_CONSTRUCTION;
    if (selectedFilter === PropertyCategory.HOUSES) return listing.propertyCategory === PropertyCategory.HOUSES;
    return true;
  });

  // Group listings by type
  const saleListings = filteredListings.filter(l => l.listingType === ListingType.SALE);
  const rentListings = filteredListings.filter(l => l.listingType === ListingType.RENT);

  // Check if agency is not active (preview mode)
  const isPreviewMode = !agency.isActive || agency.entityStatus !== 'active';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Preview Banner */}
      {isPreviewMode && (
        <div className="bg-yellow-500 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-center gap-3">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span className="font-medium">
                Önizləmə rejimi - Bu səhifə hələ dərc olunmayıb və yalnız sizə görünür
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Banner Section */}
      {agency.bannerUrl && (
        <div className="relative w-full h-64 md:h-80 lg:h-96">
          <Image
            src={agency.bannerUrl}
            alt={agency.name}
            fill
            className="object-cover"
            priority
            unoptimized
          />
          {/* Logo overlay on banner */}
          {agency.logoUrl && (
            <div className="absolute top-4 right-4 md:top-6 md:right-6">
              <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg">
                <div className="text-lg font-bold text-gray-900">{agency.name.toUpperCase()}</div>
              </div>
            </div>
          )}
          {/* Services text overlay */}
          <div className="absolute bottom-4 right-4 md:bottom-6 md:right-6 text-white text-sm md:text-base space-y-1">
            <div>Mənzillərin və evlərin satışı / icarəsi</div>
            <div>Yatırım / investisiya / hüqüq üzrə məsləhətləşmə və müşayiət</div>
            <div>Gəlirli daşınmaz əmlak</div>
            <div>0% komissiya alıcılar üçün</div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Agency Information Card */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-6">
          <div className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Left Panel - Agency Details */}
              <div className="flex-1">
                <div className="flex items-start gap-4 mb-4">
                  {agency.logoUrl ? (
                    <div className="w-20 h-20 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Image
                        src={agency.logoUrl}
                        alt={agency.name}
                        width={80}
                        height={80}
                        className="w-full h-full object-contain p-2"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-bold text-sm text-center px-2">
                        {agency.name.substring(0, 2).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h1 className="text-2xl font-bold text-gray-900">
                        {agency.name} daşınmaz əmlak agentliyi
                      </h1>
                      <span className="text-sm text-gray-500">7073 baxış</span>
                    </div>
                    {agency.description && (
                      <p className="text-gray-700 mb-4 text-sm">{agency.description}</p>
                    )}
                    {agency.workingHours && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{agency.workingHours}</span>
                      </div>
                    )}
                    <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
                      {initialListings.length} təklif
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Panel - Contact & Location */}
              <div className="md:w-64 space-y-4">
                <button
                  onClick={() => setShowPhone(!showPhone)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span>{showPhone ? (agency.phone || 'Nömrə yoxdur') : 'Nömrəni göstər'}</span>
                </button>
                {agency.address && (
                  <div className="flex items-start gap-2 text-sm text-gray-700">
                    <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span>{agency.address}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Property Type Navigation/Filters */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === 'all'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Bütün bölmələr
            </button>
            <button
              onClick={() => setSelectedFilter(ListingType.RENT)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === ListingType.RENT
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Kirayə
            </button>
            <button
              onClick={() => setSelectedFilter(ListingType.SALE)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === ListingType.SALE
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Satış
            </button>
            <button
              onClick={() => setSelectedFilter(PropertyCategory.NEW_CONSTRUCTION)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === PropertyCategory.NEW_CONSTRUCTION
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Yeni tikililər
            </button>
            <button
              onClick={() => setSelectedFilter(PropertyCategory.HOUSES)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedFilter === PropertyCategory.HOUSES
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Həyət evləri/Bağ evləri
            </button>
          </div>
        </div>

        {/* Listings Section */}
        {selectedFilter === 'all' || selectedFilter === ListingType.SALE ? (
          saleListings.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Satış</h2>
                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  Bütün {saleListings.length} təklifə baxmaq
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {saleListings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </div>
          )
        ) : null}

        {selectedFilter === 'all' || selectedFilter === ListingType.RENT ? (
          rentListings.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Kirayə</h2>
                <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                  Bütün {rentListings.length} təklifə baxmaq
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {rentListings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            </div>
          )
        ) : null}

        {filteredListings.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm p-12 text-center">
            <p className="text-gray-600">Bu agentlikdən hələ elan yoxdur.</p>
          </div>
        )}
      </div>
    </div>
  );
}

