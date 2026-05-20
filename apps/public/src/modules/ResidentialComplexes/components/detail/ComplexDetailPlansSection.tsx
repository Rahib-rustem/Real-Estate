'use client';

import Image from 'next/image';
import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexDetailPlansSectionProps {
  detail: ComplexDetailViewModel;
}

export function ComplexDetailPlansSection({ detail }: ComplexDetailPlansSectionProps) {
  const {
    complex,
    listings,
    allImages,
    selectedImageIndex,
    setSelectedImageIndex,
    mapView,
    setMapView,
    planFilter,
    setPlanFilter,
    listingFilter,
    setListingFilter,
    showFullDescription,
    setShowFullDescription,
    showPhone,
    planPage,
    setPlanPage,
    listingPage,
    setListingPage,
    selectedPlan,
    setSelectedPlan,
    listingSort,
    setListingSort,
    formatPrice,
    formatPriceWithDecimal,
    getRepairTypeText,
    maskPhoneNumber,
    paginatedPlans,
    planTotalPages,
    paginatedListings,
    listingTotalPages,
    filteredListings,
    getMinPriceForPlanRooms,
    availablePlanRoomTypes,
    availableListingRoomTypes,
    mapUrl,
    satelliteMapUrl,
    descriptionPreview,
    scrollToListings,
    handleContactClick,
    t,
  } = detail;

  if (!complex) return null;

  return (
        <div id="plans-section" className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-primary-50 to-primary-100 px-6 py-5 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">Planlar</h2>
            <p className="text-sm text-gray-600 mt-1">Mənzil planları və qiymətləri</p>
          </div>
          
          <div className="p-6">
          {/* Filter Buttons */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => {
                setPlanFilter('all');
                setPlanPage(1);
              }}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                planFilter === 'all'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
              }`}
            >
              Hamısı
            </button>
            {availablePlanRoomTypes.map((rooms) => {
              const minPrice = getMinPriceForPlanRooms(rooms);
              if (!minPrice) return null;
              
              return (
                <button
                  key={rooms}
                  onClick={() => {
                    setPlanFilter(rooms.toString() as any);
                    setPlanPage(1);
                  }}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    planFilter === rooms.toString()
                      ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                  }`}
                >
                  {rooms} otaqlılar
                </button>
              );
            })}
          </div>
    
          {/* Plans Table */}
          {paginatedPlans.length > 0 ? (
            <>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Plan</th>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Sahə</th>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Qiymət</th>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Təmir</th>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Sanitar qovşaq</th>
                      <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 uppercase tracking-wider">Eyvan</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {paginatedPlans.map((plan) => {
                      const areaMin = typeof plan.areaMin === 'string' ? parseFloat(plan.areaMin) : (plan.areaMin || 0);
                      const areaMax = typeof plan.areaMax === 'string' ? parseFloat(plan.areaMax) : (plan.areaMax || 0);
                      const area = typeof plan.area === 'string' ? parseFloat(String(plan.area)) : (plan.area || 0);
                      
                      const areaDisplay = areaMin > 0 && areaMax > 0
                        ? `${areaMin.toFixed(2)} - ${areaMax.toFixed(2)}`
                        : area > 0
                        ? area.toFixed(2)
                        : areaMin > 0
                        ? `${areaMin.toFixed(2)}+`
                        : '0';
                      
                      return (
                        <tr 
                          key={plan.id} 
                          className="hover:bg-primary-50/50 cursor-pointer transition-colors duration-150 group"
                          onClick={() => setSelectedPlan(plan)}
                        >
                          <td className="py-5 px-6">
                            <div className="flex items-center gap-4">
                              {plan.imageUrl ? (
                                <div className="relative overflow-hidden rounded-lg border-2 border-gray-200 group-hover:border-primary-300 transition-colors w-20 h-20">
                                  <Image
                                    src={plan.imageUrl}
                                    alt={`${complex.nameAz || complex.name}, mənzilin planı - ${plan.bedrooms} otaqlı, ${areaDisplay} m²`}
                                    fill
                                    className="object-cover"
                                    sizes="80px"
                                  />
                                </div>
                              ) : (
                                <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg border-2 border-gray-200 flex items-center justify-center group-hover:border-primary-300 transition-colors">
                                  <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-gray-900 text-base">
                                  {plan.bedrooms} otaqlı
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5">Planı görmək üçün klikləyin</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-5 px-6">
                            <span className="text-gray-900 font-medium">{areaDisplay} m²</span>
                          </td>
                          <td className="py-5 px-6">
                            <div className="font-bold text-gray-900 text-base">
                              {formatPriceWithDecimal(plan.price)} AZN-dən
                            </div>
                            {plan.pricePerM2 > 0 && (
                              <div className="text-sm text-gray-600 mt-1">
                                {formatPriceWithDecimal(plan.pricePerM2)} AZN/m²-dən
                              </div>
                            )}
                          </td>
                          <td className="py-5 px-6">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              {getRepairTypeText(undefined, plan)}
                            </span>
                          </td>
                          <td className="py-5 px-6">
                            <span className="text-gray-900 font-medium">{plan.bathrooms || '-'}</span>
                          </td>
                          <td className="py-5 px-6">
                            <span className="text-gray-900 font-medium">{plan.balcony !== undefined ? plan.balcony : '-'}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
    
              {/* Pagination */}
              {planTotalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-8">
                  <button
                    onClick={() => setPlanPage((p) => Math.max(1, p - 1))}
                    disabled={planPage === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  {Array.from({ length: planTotalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setPlanPage(page)}
                      className={`px-4 py-2 min-w-[40px] border rounded-lg font-medium transition-all ${
                        planPage === page
                          ? 'bg-primary-600 text-white border-primary-600 shadow-md shadow-primary-500/30'
                          : 'border-gray-300 hover:bg-gray-50 hover:border-gray-400'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setPlanPage((p) => Math.min(planTotalPages, p + 1))}
                    disabled={planPage === planTotalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-gray-500 text-lg">Bu filtr üçün plan tapılmadı</p>
            </div>
          )}
          </div>
        </div>
  );
}
