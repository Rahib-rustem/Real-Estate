'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getResidentialComplex, getResidentialComplexListings, ResidentialComplex } from '@/shared/libs/api';
import { ListingCard } from '@/shared/components/listings';
import { MediaType, ListingResponse } from '@/lib/apartments-shared';
import { Select } from '@/design-system';

export default function ComplexDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [complex, setComplex] = useState<ResidentialComplex | null>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [mapView, setMapView] = useState<'map' | 'satellite'>('map');
  const [planFilter, setPlanFilter] = useState<'all' | '1' | '2' | '3' | '4' | '5' | '6'>('all');
  const [listingFilter, setListingFilter] = useState<'all' | '1' | '2' | '3' | '4' | '5' | '6'>('all');
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [planPage, setPlanPage] = useState(1);
  const [listingPage, setListingPage] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [listingSort, setListingSort] = useState<string>('date');
  const itemsPerPage = 6;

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

  const formatPrice = (price: number | string | undefined | null) => {
    if (price === undefined || price === null) return '0';
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice)) return '0';
    return Math.round(numPrice)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const formatPriceWithDecimal = (price: number | string | undefined | null) => {
    if (price === undefined || price === null) return '0.00';
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice)) return '0.00';
    return numPrice.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const getRepairTypeText = (listing?: ListingResponse, planItem?: PlanItem) => {
    const renovationStatus = listing?.propertyDetails?.renovationStatus;
    const finishType = complex?.finishType;
    
    // For plan items from apartmentTypes, use complex finishType
    if (planItem?.isFromApartmentType) {
      if (finishType === 'qara_suvaq') return 'Qara suvaq';
      if (finishType === 'fully_finished') return 'Tam təmirli';
      if (finishType === 'raw') return 'Xam';
      // Default for White Garden type complexes
      return 'Ağ suvaq';
    }
    
    // For listings
    if (renovationStatus === 'renovated') return 'Təmirli';
    if (renovationStatus === 'not_renovated') {
      if (finishType === 'qara_suvaq') return 'Qara suvaq';
      return 'Ağ suvaq';
    }
    
    if (finishType === 'rough' || finishType === 'qara_suvaq') return 'Qara suvaq';
    if (finishType === 'fully_finished') return 'Tam təmirli';
    return 'Ağ suvaq';
  };

  const maskPhoneNumber = (phone: string) => {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length >= 4) {
      return `*${cleaned.slice(-2)}●●`;
    }
    return phone;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-96 bg-white rounded-lg animate-pulse mb-8"></div>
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

  const allImages = complex.coverImageUrl
    ? [complex.coverImageUrl, ...(complex.images || [])]
    : complex.images || [];

  // Create plan items from apartmentTypes (with images) and combine with listings
  type PlanItem = {
    id: string;
    bedrooms: number;
    area: number;
    areaMin?: number;
    areaMax?: number;
    price: number;
    pricePerM2: number;
    imageUrl?: string;
    repairType?: string;
    bathrooms?: number;
    balcony?: number;
    isFromApartmentType?: boolean;
  };

  // Convert apartmentTypes to plan items
  const plansFromTypes: PlanItem[] = (complex.apartmentTypes || []).map((at, index) => {
    const sizeMin = typeof at.sizeMin === 'string' ? parseFloat(at.sizeMin) : (at.sizeMin || 0);
    const sizeMax = typeof at.sizeMax === 'string' ? parseFloat(at.sizeMax) : (at.sizeMax || 0);
    const area = sizeMax > 0 && sizeMin > 0 ? (sizeMin + sizeMax) / 2 : sizeMin || sizeMax || 0;
    const price = typeof at.priceMin === 'string' ? parseFloat(at.priceMin) : (at.priceMin || 0);
    const pricePerM2 = area > 0 && price > 0 ? price / area : 0;
    
    return {
      id: `plan-type-${index}`,
      bedrooms: at.bedrooms,
      area,
      areaMin: sizeMin,
      areaMax: sizeMax,
      price,
      pricePerM2,
      imageUrl: at.imageUrl,
      bathrooms: at.bathrooms,
      balcony: at.balcony,
      isFromApartmentType: true,
    };
  });

  // Convert listings to plan items
  const plansFromListings: PlanItem[] = listings.map((listing: ListingResponse) => {
    const area = listing.propertyDetails?.area || 0;
    const price = typeof listing.price === 'string' ? parseFloat(listing.price) : (listing.price || 0);
    const numArea = typeof area === 'string' ? parseFloat(String(area)) : area;
    const pricePerM2 = numArea > 0 && price > 0 ? price / numArea : 0;
    const floorPlanImage = listing.media?.find((m: any) => m.type === MediaType.FLOORPLAN);
    const planImage = floorPlanImage || listing.media?.[0];
    
    return {
      id: listing.id,
      bedrooms: listing.propertyDetails?.roomCount || 0,
      area,
      price,
      pricePerM2,
      imageUrl: planImage?.url,
      isFromApartmentType: false,
    };
  });

  // Combine plans (apartmentTypes first, then listings)
  const allPlans = [...plansFromTypes, ...plansFromListings];

  // Group plans by room count
  const plansByRooms: Record<string, PlanItem[]> = {
    '1': allPlans.filter((p) => p.bedrooms === 1),
    '2': allPlans.filter((p) => p.bedrooms === 2),
    '3': allPlans.filter((p) => p.bedrooms === 3),
    '4': allPlans.filter((p) => p.bedrooms === 4),
    '5': allPlans.filter((p) => p.bedrooms === 5),
    '6': allPlans.filter((p) => p.bedrooms === 6),
  };

  const filteredPlans = planFilter === 'all' 
    ? allPlans 
    : plansByRooms[planFilter] || [];

  let filteredListings = listingFilter === 'all'
    ? listings
    : listings.filter((l) => l.propertyDetails?.roomCount?.toString() === listingFilter);

  // Sort listings
  filteredListings = [...filteredListings].sort((a, b) => {
    switch (listingSort) {
      case 'date':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'area_asc':
        return (a.propertyDetails?.area || 0) - (b.propertyDetails?.area || 0);
      case 'price_asc':
        return (a.price || 0) - (b.price || 0);
      case 'price_desc':
        return (b.price || 0) - (a.price || 0);
      default:
        return 0;
    }
  });

  // Pagination for plans
  const planStartIndex = (planPage - 1) * itemsPerPage;
  const planEndIndex = planStartIndex + itemsPerPage;
  const paginatedPlans = filteredPlans.slice(planStartIndex, planEndIndex);
  const planTotalPages = Math.ceil(filteredPlans.length / itemsPerPage);

  // Pagination for listings
  const listingStartIndex = (listingPage - 1) * itemsPerPage;
  const listingEndIndex = listingStartIndex + itemsPerPage;
  const paginatedListings = filteredListings.slice(listingStartIndex, listingEndIndex);
  const listingTotalPages = Math.ceil(filteredListings.length / itemsPerPage);

  // Calculate min prices by room type - prioritize apartmentTypes, fallback to listings
  const getMinPriceForRooms = (rooms: number) => {
    // First check if there's a plan defined in apartmentTypes
    const planType = complex.apartmentTypes?.find((at) => at.bedrooms === rooms);
    if (planType?.priceMin) {
      const price = typeof planType.priceMin === 'string' ? parseFloat(planType.priceMin) : planType.priceMin;
      return isNaN(price) ? null : price;
    }
    
    // Fallback to actual listings
    const roomListings = listings.filter((l) => l.propertyDetails?.roomCount === rooms);
    if (roomListings.length === 0) return null;
    const prices = roomListings
      .map((l) => {
        const p = typeof l.price === 'string' ? parseFloat(l.price) : (l.price || 0);
        return isNaN(p) ? 0 : p;
      })
      .filter((p) => p > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  };

  // Get all available room types from apartmentTypes or listings
  const getAvailableRoomTypes = () => {
    const fromPlans = complex.apartmentTypes?.map((at) => at.bedrooms) || [];
    const fromListings = [...new Set(listings.map((l) => l.propertyDetails?.roomCount).filter((r): r is number => r !== undefined && r > 0))];
    return [...new Set([...fromPlans, ...fromListings])].sort((a, b) => a - b);
  };

  const availableRoomTypes = getAvailableRoomTypes();

  const mapUrl = complex.lat && complex.lng
    ? `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000!2d${complex.lng}!3d${complex.lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${complex.lat}%C2%B0${Math.floor((complex.lat % 1) * 60)}%27${Math.floor(((complex.lat % 1) * 60 % 1) * 60)}%22N%20${complex.lng}%C2%B0${Math.floor((complex.lng % 1) * 60)}%27${Math.floor(((complex.lng % 1) * 60 % 1) * 60)}%22E!5e0!3m2!1sen!2s!4v1234567890`
    : null;

  const satelliteMapUrl = complex.lat && complex.lng
    ? `https://www.google.com/maps/embed/v1/view?key=AIzaSyBFw0Qbyq9zTFTd-tUY6d-s6g4-hb1t3sg&center=${complex.lat},${complex.lng}&zoom=15&maptype=satellite`
    : null;

  // Format description with read more
  const descriptionPreview = complex.descriptionAz 
    ? complex.descriptionAz.length > 300 
      ? complex.descriptionAz.substring(0, 300) + '...'
      : complex.descriptionAz
    : '';

  // Check if complex is not active (preview mode)
  const isPreviewMode = complex.status !== 'active' || (complex as any).entityStatus !== 'active';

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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb Navigation */}
        <nav className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link href="/complexes" className="hover:text-blue-600">
              Yaşayış kompleksləri
            </Link>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="text-gray-900 font-medium">{complex.nameAz || complex.name}</span>
          </div>
        </nav>

        {/* Header with View Count */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-4xl font-bold text-gray-900">{complex.nameAz || complex.name}</h1>
          <div className="flex items-center gap-2 text-gray-600">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span className="font-medium">{formatPrice(complex.viewCount || 0)}</span>
          </div>
        </div>

        {/* Image Gallery Section */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
            {/* Main Image */}
            <div className="lg:col-span-2 relative">
              <div className="relative w-full h-[500px] bg-gray-100 rounded-lg overflow-hidden">
                {allImages[selectedImageIndex] ? (
                  <>
                    <img
                      src={allImages[selectedImageIndex]}
                      alt={`${complex.nameAz || complex.name} ${selectedImageIndex + 1}`}
                className="w-full h-full object-cover"
              />
                    {/* Image Navigation */}
                    {allImages.length > 1 && (
                      <>
                        <button
                          onClick={() => setSelectedImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1))}
                          className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setSelectedImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0))}
                          className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                        >
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </>
                    )}
                    {/* Image Title */}
                    <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
                      {complex.nameAz || complex.name}
                      {selectedImageIndex > 0 && ` - ${selectedImageIndex + 1}`}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full bg-gradient-to-br from-blue-500 to-blue-600">
                    <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
            </div>
          )}

                {/* Overlay Info */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-6">
                  <div className="flex items-center gap-2 text-white mb-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm">
                    {complex.city && `${complex.city}, `}
                    {complex.district && `${complex.district}, `}
                    {complex.address}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-white text-sm mb-4">
                    <span>Elan sayı: {complex.listingCount || listings.length}</span>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        if (complex.contactPhone) {
                          if (!showPhone) {
                            setShowPhone(true);
                          } else {
                            window.location.href = `tel:${complex.contactPhone}`;
                          }
                        }
                      }}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                    >
                      Əlaqə
                    </button>
                    <button
                      onClick={() => {
                        const listingsSection = document.getElementById('listings-section');
                        listingsSection?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      Elanları göstər
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Thumbnail Images */}
            <div className="space-y-4">
              {allImages.slice(0, 2).map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`relative w-full h-[240px] bg-gray-100 rounded-lg overflow-hidden ${
                    selectedImageIndex === index ? 'ring-2 ring-blue-500' : ''
                  }`}
                >
                  <img
                    src={image}
                    alt={`${complex.name} ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === 1 && allImages.length > 2 && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="text-white font-medium">Bütün şəkillər</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
            </div>

        {/* Plans Summary Section - Compact View */}
        {availableRoomTypes.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mb-8">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Planlar</h2>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap gap-4">
                {availableRoomTypes.map((rooms) => {
                  const minPrice = getMinPriceForRooms(rooms);
                  if (!minPrice) return null;
                  
                  return (
                    <div key={rooms} className="flex items-center gap-2">
                      <span className="text-gray-700 font-medium">{rooms} otaqlılar</span>
                      <span className="text-gray-900 font-bold">{formatPrice(minPrice)}AZN-dən</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* About Kompleks Section */}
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
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Təhvil tarixi</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.completionYear}</div>
                  </div>
                )}
                {complex.totalBuildings && (
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Korpus sayı</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.totalBuildings}</div>
                  </div>
                )}
                {complex.totalApartments && (
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Mənzil sayı</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.totalApartments}</div>
                  </div>
                )}
                {complex.elevatorsPerBlock && (
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Hər blokda lift sayı</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.elevatorsPerBlock}</div>
                  </div>
                )}
                {complex.totalFloors && (
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Binada mərtəbələr</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.totalFloors}</div>
                  </div>
                )}
                {complex.apartmentsPerFloor && (
                    <div className="p-5 border-2 border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all bg-gradient-to-br from-white to-gray-50">
                      <div className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-semibold">Hər mərtəbədə mənzil sayı</div>
                      <div className="text-2xl font-bold text-gray-900">{complex.apartmentsPerFloor}</div>
                    </div>
                  )}
                </div>
                <button className="mt-6 text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-2 group">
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
                              className="mt-2 text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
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
                            className="mt-4 text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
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
              <div className="bg-gradient-to-r from-cyan-50 to-blue-50 px-6 py-5 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900">Yerləşmə</h2>
                <p className="text-sm text-gray-600 mt-1">Kompleksin yerləşdiyi ərazi</p>
              </div>
              <div className="p-6">
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => setMapView('map')}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    mapView === 'map'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Xəritə
                </button>
                <button
                  onClick={() => setMapView('satellite')}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    mapView === 'satellite'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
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

          {/* Right Column - Contact Box */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-8">
              {complex.logoUrl && (
                <div className="mb-4">
                  <img
                    src={complex.logoUrl}
                    alt={complex.name}
                    className="h-16 object-contain"
                  />
        </div>
              )}
              
              <h3 className="text-xl font-bold text-gray-900 mb-4">{complex.nameAz || complex.name}</h3>
              
              <div className="space-y-3 mb-6">
                {listings.length > 0 && (() => {
                  const areas = listings
                    .map((l) => {
                      const area = l.propertyDetails?.area || 0;
                      return typeof area === 'string' ? parseFloat(area) : area;
                    })
                    .filter((a) => !isNaN(a) && a > 0);
                  const minArea = areas.length > 0 ? Math.min(...areas) : 0;
                  const maxArea = areas.length > 0 ? Math.max(...areas) : 0;
                  
                  return minArea > 0 ? (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">Sahə (m²)</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {minArea.toFixed(2)} - {maxArea.toFixed(2)}
                      </div>
                    </div>
                  ) : null;
                })()}
                {complex.priceRangeMin && (
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Qiymət</div>
                    <div className="text-lg font-semibold text-blue-600">
                      {formatPrice(complex.priceRangeMin)} AZN-dən
                    </div>
                  </div>
                )}
                {complex.completionYear && (
        <div>
                    <div className="text-sm text-gray-600 mb-1">Təhvil tarixi</div>
                    <div className="text-lg font-semibold text-gray-900">{complex.completionYear}</div>
                  </div>
                )}
              </div>

              {complex.workingHours && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    İş saatları
                  </h4>
                  <div className="text-sm text-gray-700 space-y-1">
                    <p>Bazar ertəsi - Cümə: {complex.workingHours}</p>
                    <p>Şənbə - Bazar: 10:00 - 17:00</p>
                  </div>
                </div>
              )}

              {complex.address && (
                <div className="mb-6">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Ünvan
                  </h4>
                  <p className="text-sm text-gray-700">
                    {complex.city && `${complex.city}, `}
                    {complex.district && `${complex.district}, `}
                    {complex.address}
                  </p>
                </div>
              )}

              {complex.contactPhone && (
                <button
                  onClick={() => {
                    if (!showPhone) {
                      setShowPhone(true);
                    } else {
                      window.location.href = `tel:${complex.contactPhone}`;
                    }
                  }}
                  className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {showPhone ? complex.contactPhone : `Nömrəni göstər ${maskPhoneNumber(complex.contactPhone)}`}
                </button>
              )}
            </div>
            </div>
        </div>
      </div>

      {/* Full Width Sections After Map */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Plans Table Section */}
            <div id="plans-section" className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-5 border-b border-gray-200">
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
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                  }`}
                >
                  Hamısı
                </button>
                {availableRoomTypes.map((rooms) => {
                  const minPrice = getMinPriceForRooms(rooms);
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
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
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
                              className="hover:bg-blue-50/50 cursor-pointer transition-colors duration-150 group"
                              onClick={() => setSelectedPlan(plan)}
                            >
                              <td className="py-5 px-6">
                                <div className="flex items-center gap-4">
                                  {plan.imageUrl ? (
                                    <div className="relative overflow-hidden rounded-lg border-2 border-gray-200 group-hover:border-blue-300 transition-colors">
                                      <img
                                        src={plan.imageUrl}
                                        alt={`${complex.nameAz || complex.name}, mənzilin planı - ${plan.bedrooms} otaqlı, ${areaDisplay} m²`}
                                        className="w-20 h-20 object-cover"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="80" height="80"%3E%3Crect fill="%23f3f4f6" width="80" height="80"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="40" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EPlan%3C/text%3E%3C/svg%3E';
                                        }}
                                      />
                                    </div>
                                  ) : (
                                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg border-2 border-gray-200 flex items-center justify-center group-hover:border-blue-300 transition-colors">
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
                              ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/30'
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

            {/* Listings Section */}
            <div id="listings-section">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-primary-900">
                    {complex.nameAz || complex.name} YK üzrə elanlar
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">Kompleksdəki aktiv elanlar</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-gray-700 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
                    Elan sayı: {filteredListings.length}
                  </span>
                  <Select
                    value={listingSort}
                    onChange={(e) => {
                      setListingSort(e.target.value);
                      setListingPage(1);
                    }}
                    options={[
                      { value: 'date', label: 'tarix üzrə' },
                      { value: 'area_asc', label: 'sahə üzrə' },
                      { value: 'price_asc', label: 'qiymət üzrə (ucuzdan bahaya)' },
                      { value: 'price_desc', label: 'qiymət üzrə (bahadan ucuza)' },
                    ]}
                  />
                </div>
              </div>

              {/* Filter Buttons */}
              <div className="flex flex-wrap gap-2 mb-6">
                <button
                  onClick={() => {
                    setListingFilter('all');
                    setListingPage(1);
                  }}
                  className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    listingFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                  }`}
                >
                  Hamısı
                </button>
                {availableRoomTypes.map((rooms) => (
                  <button
                    key={rooms}
                    onClick={() => {
                      setListingFilter(rooms.toString() as any);
                      setListingPage(1);
                    }}
                    className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                      listingFilter === rooms.toString()
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                    }`}
                  >
                    {rooms} otaqlılar
                  </button>
                ))}
              </div>

              {paginatedListings.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {paginatedListings.map((listing) => (
                      <ListingCard key={listing.id} listing={listing} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {listingTotalPages > 1 && (
                    <div className="flex justify-center gap-2 mt-6">
                      <button
                        onClick={() => setListingPage((p) => Math.max(1, p - 1))}
                        disabled={listingPage === 1}
                        className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      {Array.from({ length: listingTotalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => setListingPage(page)}
                          className={`px-3 py-2 border rounded-lg ${
                            listingPage === page
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                      <button
                        onClick={() => setListingPage((p) => Math.min(listingTotalPages, p + 1))}
                        disabled={listingPage === listingTotalPages}
                        className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  Bu filtr üçün elan tapılmadı
                </div>
              )}
            </div>
      </div>

      {/* Plan Details Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedPlan(null)}>
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
              <h3 className="text-2xl font-bold text-gray-900">Planlar</h3>
              <button
                onClick={() => setSelectedPlan(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
              {/* Left Column - Floor Plan Image */}
              <div>
                {selectedPlan.imageUrl ? (
                  <div className="relative">
                    <img
                      src={selectedPlan.imageUrl}
                      alt={`${complex.nameAz || complex.name}, mənzilin planı - ${selectedPlan.bedrooms} otaqlı`}
                      className="w-full h-auto rounded-lg border border-gray-200"
                    />
                    {selectedPlan.imageUrl && (
                      <div className="mt-4">
                        <img
                          src={selectedPlan.imageUrl}
                          alt="Thumbnail"
                          className="w-24 h-24 object-cover rounded border border-gray-200"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-full h-96 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center">
                    <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* Right Column - Plan Details */}
              <div>
                <h4 className="text-2xl font-bold text-gray-900 mb-6">
                  {selectedPlan.bedrooms} otaqlılar {(() => {
                    const areaMin = typeof selectedPlan.areaMin === 'string' ? parseFloat(selectedPlan.areaMin) : (selectedPlan.areaMin || 0);
                    const areaMax = typeof selectedPlan.areaMax === 'string' ? parseFloat(selectedPlan.areaMax) : (selectedPlan.areaMax || 0);
                    const area = typeof selectedPlan.area === 'string' ? parseFloat(String(selectedPlan.area)) : (selectedPlan.area || 0);
                    
                    const areaDisplay = areaMin > 0 && areaMax > 0
                      ? `${areaMin.toFixed(1)} - ${areaMax.toFixed(1)}`
                      : area > 0
                      ? area.toFixed(1)
                      : areaMin > 0
                      ? `${areaMin.toFixed(1)}+`
                      : '0';
                    return `${areaDisplay} m²`;
                  })()}
                </h4>

                <div className="space-y-4 mb-6">
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Qiymət</div>
                    <div className="text-xl font-bold text-gray-900">
                      {formatPriceWithDecimal(selectedPlan.price)} AZN-dən
                    </div>
                  </div>
                  {selectedPlan.pricePerM2 > 0 && (
                    <div>
                      <div className="text-sm text-gray-600 mb-1">1 m² üçün qiymət</div>
                      <div className="text-lg font-semibold text-gray-900">
                        {formatPriceWithDecimal(selectedPlan.pricePerM2)} AZN/m²-dən
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Təmir</div>
                    <div className="text-lg font-semibold text-gray-900">
                      {getRepairTypeText(undefined, selectedPlan)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Sanitar qovşaq</div>
                    <div className="text-lg font-semibold text-gray-900">
                      {selectedPlan.bathrooms || '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600 mb-1">Eyvan</div>
                    <div className="text-lg font-semibold text-gray-900">
                      {selectedPlan.balcony !== undefined ? selectedPlan.balcony : '-'}
                    </div>
                  </div>
                </div>

                {complex.contactPhone && (
                  <button
                    onClick={() => {
                      if (!showPhone) {
                        setShowPhone(true);
                      } else {
                        window.location.href = `tel:${complex.contactPhone}`;
                      }
                    }}
                    className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    {showPhone ? complex.contactPhone : `Nömrəni göstər ${maskPhoneNumber(complex.contactPhone)}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
