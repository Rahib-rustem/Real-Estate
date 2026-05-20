'use client';

import type { ComplexDetailViewModel } from '../../hooks/useComplexDetail';

interface ComplexDetailAboutColumnProps {
  detail: ComplexDetailViewModel;
}

export function ComplexDetailAboutColumn({ detail }: ComplexDetailAboutColumnProps) {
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
    <div className="lg:col-span-2 space-y-8">
      <div className="space-y-6">
          {/* Project Overview */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 px-6 py-5 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">
                {complex.developerName && `${complex.developerName} tikinti şirkətinə məxsus yaşayış kompleksi`}
              </h3>
            </div>
            <div className="p-6">
              <div className="text-gray-700 text-base">
                {complex.totalBuildings && <span>Korpus sayı: {complex.totalBuildings}</span>}
                {complex.totalFloors && <span>Mərtəbə sayı: {complex.totalFloors}</span>}
                {complex.totalApartments && <span>Mənzil sayı: {complex.totalApartments}</span>}
              </div>
              {complex.financing?.available && (
                <div className="mt-4 p-4 bg-primary-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    <p className="font-semibold text-gray-900">Daxili kredit</p>
                  </div>
                  <p className="text-sm text-gray-700">
                    {complex.financing.durationMonths || 48} ayadək hissəli ödəniş planı
                  </p>
                  {complex.financing.description && (
                    <p className="text-sm text-gray-600 mt-1">{complex.financing.description}</p>
                  )}
                </div>
              )}
            </div>
          </div>
    
          {/* Parameters Grid */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-6 py-5 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">Parametrlər</h2>
              <p className="text-sm text-gray-600 mt-1">Bina və kompleks xüsusiyyətləri</p>
            </div>
            <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {complex.completionYear && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">{t('complexDetail.completionDate')}</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.completionYear}</div>
              </div>
            )}
            {complex.totalBuildings && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Korpus sayı</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.totalBuildings}</div>
              </div>
            )}
            {complex.totalApartments && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Mənzil sayı</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.totalApartments}</div>
              </div>
            )}
            {complex.elevatorsPerBlock && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Hər blokda lift sayı</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.elevatorsPerBlock}</div>
              </div>
            )}
            {complex.totalFloors && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Binada mərtəbələr</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.totalFloors}</div>
              </div>
            )}
            {complex.apartmentsPerFloor && (
                <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Hər mərtəbədə mənzil sayı</div>
                  <div className="text-2xl font-bold text-gray-900">{complex.apartmentsPerFloor}</div>
                </div>
              )}
            </div>
            <button className="mt-6 text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-2 group">
              Bütün parametrlər
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            </div>
          </div>
    
          {/* General Information - Toggle Section */}
          {complex.descriptionAz && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-6 py-5 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Ümumi məlumat</h2>
              </div>
              <div className="p-6">
                <div className="text-gray-700 leading-relaxed">
                  {!showFullDescription ? (
                    <>
                      <p>{descriptionPreview}</p>
                      {complex.descriptionAz.length > 300 && (
                        <button
                          onClick={() => setShowFullDescription(true)}
                          className="mt-2 text-primary-600 hover:text-primary-700 font-medium inline-flex items-center gap-1"
                        >
                          Davamını oxu
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="space-y-4">
                      {/* Developer Company Info - FROM API */}
                      {complex.developerName && complex.developerDescriptionAz && (
                        <div>
                          <p className="font-bold text-gray-900 mb-2">&ldquo;{complex.developerName}&rdquo; haqqında</p>
                          <p className="text-gray-700 whitespace-pre-line">
                            {complex.developerDescriptionAz}
                          </p>
                        </div>
                      )}
    
                      {/* Complex Description - FROM API */}
                      {complex.descriptionAz && (
                        <div>
                          <p className="font-bold text-gray-900 mb-2">&ldquo;{complex.nameAz || complex.name}&rdquo; haqqında</p>
                          <p className="text-gray-700 whitespace-pre-line">{complex.descriptionAz}</p>
                        </div>
                      )}
    
                      {/* Location Description - FROM API */}
                      {complex.locationDescriptionAz && (
                        <div>
                          <p className="font-bold text-gray-900 mb-2">Yerləşmə</p>
                          <p className="text-gray-700 whitespace-pre-line">
                            {complex.locationDescriptionAz}
                          </p>
                        </div>
                      )}
    
                      {/* Mənzillər List */}
                      {complex.apartmentTypes && complex.apartmentTypes.length > 0 && (
                        <div>
                          <p className="font-bold text-gray-900 mb-2">Mənzillər</p>
                          <ul className="list-disc list-inside space-y-1 text-gray-700">
                            {complex.apartmentTypes.map((aptType, index) => {
                              const sizeMin = typeof aptType.sizeMin === 'string' ? parseFloat(aptType.sizeMin) : (aptType.sizeMin || 0);
                              const sizeMax = typeof aptType.sizeMax === 'string' ? parseFloat(aptType.sizeMax) : (aptType.sizeMax || 0);
                              
                              const areaDisplay = sizeMin > 0 && sizeMax > 0
                                ? `${sizeMin.toFixed(1)} - ${sizeMax.toFixed(1)} m²-dən`
                                : sizeMin > 0
                                ? `${sizeMin.toFixed(1)} m²-dən`
                                : sizeMax > 0
                                ? `${sizeMax.toFixed(1)} m²-dən`
                                : '';
                              
                              return (
                                <li key={index}>
                                  {aptType.bedrooms} otaqlı{areaDisplay && ` – ${areaDisplay}`};
                                </li>
                              );
                            })}
                            {complex.apartmentTypes.some((at) => at.bedrooms === 0) && (
                              <li>Mansard mənzillər mövcuddur.</li>
                            )}
                          </ul>
                        </div>
                      )}
    
                      {/* Collapse Button */}
                      <button
                        onClick={() => setShowFullDescription(false)}
                        className="mt-4 text-primary-600 hover:text-primary-700 font-medium inline-flex items-center gap-1"
                      >
                        Daha az göstər
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
      </div>

      {/* Location Map Section */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-primary-50 to-primary-100 px-6 py-5 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">Yerləşmə</h2>
            <p className="text-sm text-gray-600 mt-1">Kompleksin yerləşdiyi ərazi</p>
          </div>
          <div className="p-6">
          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setMapView('map')}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mapView === 'map'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Xəritə
            </button>
            <button
              onClick={() => setMapView('satellite')}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mapView === 'satellite'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Peyk
            </button>
          </div>
          <div className="w-full h-96 bg-gray-100 rounded-xl overflow-hidden border-2 border-gray-200 shadow-inner">
            {mapUrl ? (
              <iframe
                src={mapView === 'satellite' && satelliteMapUrl ? satelliteMapUrl : mapUrl}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                Xəritə məlumatı mövcud deyil
              </div>
            )}
          </div>
          </div>
        </div>
      </div>
  );
}
