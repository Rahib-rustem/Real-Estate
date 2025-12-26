'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getResidentialComplex, getResidentialComplexListings, ResidentialComplex, ListingResponse } from '@/shared/libs/api';
import { ListingCard } from '@/shared/components/listings';

export default function ComplexDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [complex, setComplex] = useState<ResidentialComplex | null>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadComplexData() {
      try {
        setLoading(true);
        const [complexData, listingsData] = await Promise.all([
          getResidentialComplex(id),
          getResidentialComplexListings(id),
        ]);
        setComplex(complexData);
        setListings(listingsData.data);
      } catch (error) {
        console.error('Failed to load complex data:', error);
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      loadComplexData();
    }
  }, [id]);

  const formatPrice = (price: number) => {
    return Math.round(price)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₼';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-96 bg-white rounded-lg animate-pulse mb-8"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-64 bg-white rounded-lg animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!complex) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Kompleks tapılmadı</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Complex Header */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
          {/* Cover Image */}
          {complex.coverImageUrl && (
            <div className="w-full h-96 bg-gray-100">
              <img
                src={complex.coverImageUrl}
                alt={complex.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Complex Info */}
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {complex.nameAz || complex.name}
                </h1>
                {complex.address && (
                  <div className="text-lg text-gray-600 mb-2">
                    {complex.city && `${complex.city}, `}
                    {complex.district && `${complex.district}, `}
                    {complex.address}
                  </div>
                )}
              </div>
              {complex.logoUrl && (
                <img
                  src={complex.logoUrl}
                  alt={`${complex.name} logo`}
                  className="w-24 h-24 object-contain ml-4"
                />
              )}
            </div>

            {/* Price Range */}
            {complex.priceRangeMin && (
              <div className="mb-4">
                <span className="text-2xl font-bold text-primary-900">
                  {formatPrice(complex.priceRangeMin)}
                  {complex.priceRangeMax && ` - ${formatPrice(complex.priceRangeMax)}`}
                </span>
              </div>
            )}

            {/* Parametrlər Section */}
            <div className="mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Parametrlər</h2>
              <div className="space-y-3 bg-gray-50 p-6 rounded-lg">
                {complex.completionYear && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Təhvil tarixi</span>
                    <span className="font-semibold text-gray-900">{complex.completionYear}</span>
                  </div>
                )}
                {complex.totalBuildings && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Korpus sayı</span>
                    <span className="font-semibold text-gray-900">{complex.totalBuildings}</span>
                  </div>
                )}
                {complex.totalApartments && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Mənzil sayı</span>
                    <span className="font-semibold text-gray-900">{complex.totalApartments}</span>
                  </div>
                )}
                {complex.elevatorsPerBlock && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Hər blokda lift sayı</span>
                    <span className="font-semibold text-gray-900">{complex.elevatorsPerBlock}</span>
                  </div>
                )}
                {complex.totalFloors && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Mərtəbə sayı</span>
                    <span className="font-semibold text-gray-900">{complex.totalFloors}</span>
                  </div>
                )}
                {complex.apartmentsPerFloor && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Hər mərtəbədə mənzil sayı</span>
                    <span className="font-semibold text-gray-900">{complex.apartmentsPerFloor}</span>
                  </div>
                )}
                {complex.developerName && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Tikinti şirkəti</span>
                    <span className="font-semibold text-gray-900">{complex.developerName}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            {complex.descriptionAz && (
              <div className="mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Haqqında</h2>
                <p className="text-gray-700 whitespace-pre-line">{complex.descriptionAz}</p>
              </div>
            )}

            {/* Kompleksdə şərait (Amenities Grid) */}
            {complex.amenities && complex.amenities.length > 0 && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Kompleksdə şərait</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {complex.amenities.map((amenity, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 bg-white border border-gray-200 rounded-lg hover:border-blue-500 transition-colors"
                    >
                      {/* Checkmark Icon */}
                      <div className="flex-shrink-0 mt-0.5">
                        <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <span className="text-sm text-gray-700 leading-tight">{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Listings Section */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Elanlar ({listings.length})
          </h2>
          {listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-lg">
              <p className="text-gray-500">Bu kompleksdə hələlik elan yoxdur</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
