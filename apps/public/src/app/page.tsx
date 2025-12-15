'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ListingCard } from '@/components/ListingCard';
import { getListings } from '@/lib/api';
import { ListingResponse, ListingType, PropertyCategory } from '@apartments/shared';

type FilterState = {
  search: string;
  city: string;
  listingType: 'sale' | 'rent';
  propertyCategory: PropertyCategory | null;
  commercialType?: 'office' | 'garage' | 'object' | null;
  buildingType?: 'new' | 'old' | null;
  officeType?: 'business_center' | 'house_apartment' | 'villa' | null;
  minPrice?: number;
  maxPrice?: number;
  rooms?: (number | '5+')[];
  sortBy?: 'createdAt' | 'price';
  sortOrder?: 'asc' | 'desc';
  district?: string;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  renovation?: 'any' | 'renovated' | 'not_renovated';
  rentalType?: 'daily' | 'long_term' | null;
  minArea?: number;
  maxArea?: number;
  minLandAreaSot?: number;
  maxLandAreaSot?: number;
  minFloor?: number;
  maxFloor?: number;
  excludeFirstFloor?: boolean;
  excludeTopFloor?: boolean;
  onlyTopFloor?: boolean;
  onlyDevelopers?: boolean;
  listingId?: string;
};

const bakuDistricts = [
  'Abşeron', 'Aşağı Güzdək', 'Atalı', 'Ceyranbatan', 'Çiçək', 'Digah', 'Fatmayı', 'Görədil', 'Güzdək', 'Hökməli', 'Köhnə Corat',
  'Xutor', 'M.Ə.Rəsulzadə', 'Sulutəpə', 'Ağ şəhər', 'Əhmədli', 'Həzi Aslanov', 'Köhnə Günəşli', 'NZS', 'Xəzər',
  'Səngəçal', 'Şüvəlan', 'Zabrat', '20-ci sahə', 'Badamdar', 'Bayıl', 'Bibiheybət', 'Şıxov', 'Bahar', 'Bülbülə',
  'Nərimanov', 'Böyükşor',
  'Nəsimi', '1-ci mikrorayon', '2-ci mikrorayon', '3-cü mikrorayon', '4-cü mikrorayon', '5-ci mikrorayon',
  'Səbail',
  'Suraxanı',
];

export default function Home() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [showListingType, setShowListingType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  const [filter, setFilter] = useState<FilterState>({
    search: '',
    city: 'Bakı',
    listingType: 'sale',
    propertyCategory: PropertyCategory.APARTMENTS,
    commercialType: null,
    buildingType: null,
    officeType: null,
    minPrice: undefined,
    maxPrice: undefined,
    rooms: [],
    sortBy: 'createdAt',
    sortOrder: 'desc',
    district: undefined,
    hasTitleDeed: false,
    hasMortgage: false,
    renovation: 'any',
    rentalType: null,
    minArea: undefined,
    maxArea: undefined,
    minLandAreaSot: undefined,
    maxLandAreaSot: undefined,
    minFloor: undefined,
    maxFloor: undefined,
    excludeFirstFloor: false,
    excludeTopFloor: false,
    onlyTopFloor: false,
    onlyDevelopers: false,
    listingId: undefined,
  });

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError(null);
    const response = await getListings({ 
          page: 1,
          limit: 500,
    });
        setListings(response.data || []);
  } catch (err) {
    console.error(err);
        setError('Failed to load listings');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filteredListings = useMemo(() => {
    let result = [...listings];

    result = result.filter((l) =>
      l.listingType === (filter.listingType === 'sale' ? ListingType.SALE : ListingType.RENT),
    );

    // Building type filter takes precedence over property category
    if (filter.buildingType) {
      if (filter.buildingType === 'new') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.NEW_CONSTRUCTION);
      } else if (filter.buildingType === 'old') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.APARTMENTS);
      }
    } else if (filter.propertyCategory) {
      result = result.filter((l) => l.propertyCategory === filter.propertyCategory);
    }

    if (filter.minPrice !== undefined) result = result.filter((l) => l.price >= (filter.minPrice as number));
    if (filter.maxPrice !== undefined) result = result.filter((l) => l.price <= (filter.maxPrice as number));

    if (filter.rooms && filter.rooms.length > 0) {
      result = result.filter((l) => {
        const roomCount = l.propertyDetails?.roomCount || 0;
        return filter.rooms!.some((r) => {
          if (r === '5+') return roomCount >= 5;
          return roomCount === r;
        });
      });
    }

    if (filter.search) {
      const term = filter.search.toLowerCase();
      result = result.filter((l) =>
        (l.address?.city || '').toLowerCase().includes(term) ||
        (l.address?.district || '').toLowerCase().includes(term) ||
        (l.title || '').toLowerCase().includes(term) ||
        (l.description || '').toLowerCase().includes(term),
      );
    }

    if (filter.district) {
      const term = filter.district.toLowerCase();
      result = result.filter((l) => (l.address?.district || '').toLowerCase().includes(term));
    }

    if (filter.hasTitleDeed) {
      result = result.filter((l) => l.propertyDetails?.hasTitleDeed === true);
    }

    if (filter.hasMortgage) {
      result = result.filter((l) => l.propertyDetails?.hasMortgage === true);
    }

    if (filter.renovation && filter.renovation !== 'any') {
      result = result.filter((l) => l.propertyDetails?.renovationStatus === filter.renovation);
    }

    if (filter.rentalType) {
      result = result.filter((l) => l.propertyDetails?.rentalType === filter.rentalType);
    }

    if (filter.minArea !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.area || 0) >= filter.minArea!);
    }
    if (filter.maxArea !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.area || 0) <= filter.maxArea!);
    }

    if (filter.minFloor !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.floor || 0) >= filter.minFloor!);
    }
    if (filter.maxFloor !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.floor || 0) <= filter.maxFloor!);
    }

    if (filter.excludeFirstFloor) {
      result = result.filter((l) => (l.propertyDetails?.floor || 0) !== 1);
    }

    if (filter.excludeTopFloor) {
      result = result.filter((l) => {
        const floor = l.propertyDetails?.floor || 0;
        const total = l.propertyDetails?.totalFloors || 0;
        return total === 0 || floor !== total;
      });
    }

    if (filter.onlyTopFloor) {
      result = result.filter((l) => {
        const floor = l.propertyDetails?.floor || 0;
        const total = l.propertyDetails?.totalFloors || 0;
        return total > 0 && floor === total;
      });
    }

    if (filter.onlyDevelopers) {
      result = result.filter((l) => l.owner?.agencyId !== undefined);
    }

    if (filter.listingId) {
      result = result.filter((l) => l.id.includes(filter.listingId!));
    }

    if (filter.officeType) {
      result = result.filter((l) => l.propertyDetails?.officeType === filter.officeType);
    }

    if (filter.minLandAreaSot !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.landAreaSot || 0) >= filter.minLandAreaSot!);
    }
    if (filter.maxLandAreaSot !== undefined) {
      result = result.filter((l) => (l.propertyDetails?.landAreaSot || 0) <= filter.maxLandAreaSot!);
    }

    if (filter.sortBy === 'price') {
      result = result.sort((a, b) => (filter.sortOrder === 'asc' ? a.price - b.price : b.price - a.price));
    } else {
      result = result.sort((a, b) => {
        const aDate = new Date(a.createdAt || a.publishedAt || a.updatedAt || '').getTime();
        const bDate = new Date(b.createdAt || b.publishedAt || b.updatedAt || '').getTime();
        return filter.sortOrder === 'asc' ? aDate - bDate : bDate - aDate;
      });
    }

    return result;
  }, [listings, filter]);

  const roomOptions = [1, 2, 3, 4];

  return (
    <div className="bg-warm min-h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Listing type dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowListingType((v) => !v);
                  setShowCategory(false);
                  setShowRooms(false);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                {filter.listingType === 'sale' ? 'Alış' : 'Kirayə'}
                <span className={`text-gray-500 transition-transform ${showListingType ? 'rotate-180' : ''}`}>⌄</span>
              </button>
              {showListingType && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowListingType(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-xl border border-gray-100 w-40 z-20">
                    <button
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'sale' ? 'text-primary-900 font-semibold' : ''}`}
                      onClick={() => {
                        setFilter((p) => ({ ...p, listingType: 'sale' }));
                        setShowListingType(false);
                      }}
                    >
                      Alış
                    </button>
                    <button
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'rent' ? 'text-primary-900 font-semibold' : ''}`}
                      onClick={() => {
                        setFilter((p) => ({ ...p, listingType: 'rent' }));
                        setShowListingType(false);
                      }}
                    >
                      Kirayə
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Property category dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowCategory((v) => !v);
                  setShowListingType(false);
                  setShowRooms(false);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                {filter.buildingType === 'new'
                  ? 'Yeni tikili'
                  : filter.buildingType === 'old'
                  ? 'Köhnə tikili'
                  : filter.propertyCategory === PropertyCategory.HOUSES
                  ? 'Həyət evi/bağ evi'
                  : filter.propertyCategory === PropertyCategory.NEW_CONSTRUCTION
                  ? 'Yeni tikili'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'office'
                  ? 'Ofis'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'garage'
                  ? 'Qaraj'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'object'
                  ? 'Obyekt'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL
                  ? 'Ofis'
                  : filter.propertyCategory === PropertyCategory.LAND
                  ? 'Torpaq'
                  : 'Mənzil'}
                <span className={`text-gray-500 transition-transform ${showCategory ? 'rotate-180' : ''}`}>⌄</span>
              </button>
              {showCategory && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowCategory(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 w-64 z-30 p-3">
                    {[
                      { label: 'Mənzil', value: PropertyCategory.APARTMENTS, isMain: true, commercialType: null },
                      { label: 'Yeni tikili', value: PropertyCategory.NEW_CONSTRUCTION, isSub: true, commercialType: null },
                      { label: 'Köhnə tikili', value: PropertyCategory.APARTMENTS, isSub: true, commercialType: null },
                      { label: 'Həyət evi/bağ evi', value: PropertyCategory.HOUSES, isMain: true, commercialType: null },
                      { label: 'Ofis', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'office' as const },
                      { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'garage' as const },
                      { label: 'Torpaq', value: PropertyCategory.LAND, isMain: true, commercialType: null },
                      { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'object' as const },
                    ].map((item) => {
                      const isSelected = filter.propertyCategory === item.value && 
                        (item.isMain 
                          ? (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType)
                          : (item.isSub && filter.buildingType === (item.label === 'Yeni tikili' ? 'new' : 'old')));
                      return (
                        <button
                          key={`${item.label}-${item.value}`}
                          onClick={() => {
                            if (item.isSub) {
                              setFilter((p) => ({
                                ...p,
                                propertyCategory: PropertyCategory.APARTMENTS,
                                buildingType: item.label === 'Yeni tikili' ? 'new' : 'old',
                                commercialType: null,
                                officeType: null,
                              }));
                            } else {
                              setFilter((p) => ({
                                ...p,
                                propertyCategory: item.value,
                                commercialType: item.commercialType,
                                buildingType: null,
                                officeType: null,
                              }));
                            }
                            setShowCategory(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                            isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            isSelected ? 'border-primary-900' : 'border-gray-300'
                          }`}>
                            {isSelected && (
                              <div className="w-2 h-2 rounded-full bg-primary-900" />
                            )}
                          </div>
                          {item.isSub && <span className="text-gray-400 text-xs">•</span>}
                          <span className={item.isSub ? 'pl-2' : ''}>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Rooms dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowRooms((v) => !v);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                Otaq sayı
                <span className="text-gray-500">⌄</span>
              </button>
              {showRooms && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowRooms(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-4 flex gap-2 z-30">
                    {roomOptions.map((r) => {
                      const isSelected = filter.rooms?.includes(r) || false;
                      return (
                        <button
                          key={r}
                          onClick={() => {
                            setFilter((p) => {
                              const currentRooms = p.rooms || [];
                              const newRooms = isSelected
                                ? currentRooms.filter((room) => room !== r)
                                : [...currentRooms, r];
                              return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                            });
                          }}
                          className={`w-12 h-12 rounded-full border ${isSelected ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                        >
                          {r}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => {
                        setFilter((p) => {
                          const currentRooms: (number | '5+')[] = p.rooms || [];
                          const isSelected = currentRooms.includes('5+');
                          const newRooms: (number | '5+')[] = isSelected
                            ? currentRooms.filter((room) => room !== '5+')
                            : [...currentRooms, '5+'];
                          return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                        });
                      }}
                      className={`w-12 h-12 rounded-full border ${filter.rooms?.includes('5+') ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                    >
                      5+
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Price dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowPrice((v) => !v);
                  setShowRooms(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                Qiymət, ₼
                <span className="text-gray-500">⌄</span>
              </button>
              {showPrice && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowPrice(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-3 z-30">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="min."
                        value={filter.minPrice ?? ''}
                        onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                        className="w-24 px-3 py-2 border rounded-lg"
                      />
              <input
                        type="number"
                        placeholder="maks."
                        value={filter.maxPrice ?? ''}
                        onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                        className="w-24 px-3 py-2 border rounded-lg"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Location trigger */}
            <button
              onClick={() => setShowLocation(true)}
              className="flex-1 min-w-[220px] px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-left"
            >
              Rayon, metro, nişangah
            </button>

            {/* City pill */}
            <div className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold">
              Bakı
            </div>

            {/* Filters */}
            <button
              onClick={() => setShowFilters(true)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10m-4 6h8" />
              </svg>
              Filtrlər
            </button>

            <button className="px-6 py-3 rounded-xl bg-primary-900 text-white font-semibold">
              Axtar
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-6">
            Elanlar yüklənərkən xəta baş verdi
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-primary-700">Yüklənir...</div>
        ) : filteredListings.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-primary-900 mb-3">Heç bir elan tapılmadı</h3>
            <p className="text-primary-600 mb-6">İlk elanı siz yerləşdirin</p>
            <Link
              href="/create"
              className="inline-flex items-center px-6 py-3 bg-accent-green text-white font-semibold rounded-lg hover:bg-green-600 transition-colors shadow-sm"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              İlk elanı əlavə et
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">
                {filteredListings.length} elan mövcuddur
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </>
        )}
      </main>

      {/* Location modal */}
      {showLocation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-primary-900">Rayon, metro, nişangah</h2>
              <button onClick={() => setShowLocation(false)} className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg">
                ✕
              </button>
            </div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Rayon, metro, nişangah"
                value={filter.district || ''}
                onChange={(e) => setFilter((p) => ({ ...p, district: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-4 gap-3">
              {bakuDistricts.map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    setFilter((p) => ({ ...p, district: d }));
                    setShowLocation(false);
                  }}
                  className={`text-left px-3 py-2 rounded-lg border ${filter.district === d ? 'border-primary-800 text-primary-900 font-semibold' : 'border-gray-200 text-primary-800'}`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="flex justify-between mt-6">
              <button
                onClick={() => setFilter((p) => ({ ...p, district: undefined }))}
                className="px-6 py-3 rounded-lg border bg-gray-100"
              >
                Sıfırla
              </button>
              <button
                onClick={() => setShowLocation(false)}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
              >
                Tətbiq et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter modal */}
      {showFilters && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-primary-900">Ətraflı axtarış</h2>
              <button onClick={() => setShowFilters(false)} className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg">
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Yerləşmə */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Yerləşmə</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Rayon, metro, nişangah"
                    value={filter.district || ''}
                    onChange={(e) => setFilter((p) => ({ ...p, district: e.target.value }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <button className="px-4 py-2 border rounded-lg bg-gray-50 font-semibold">Bakı</button>
                </div>
              </div>

              {/* Alqı-satqı növü */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Alqı-satqı növü</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter((p) => ({ ...p, listingType: 'sale' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.listingType === 'sale' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Alış
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, listingType: 'rent' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.listingType === 'rent' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Kirayə
                  </button>
                </div>
              </div>

              {/* Əmlakın növü */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Əmlakın növü</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Mənzil', value: PropertyCategory.APARTMENTS, commercialType: null },
                    { label: 'Həyət evi/Bağ evi', value: PropertyCategory.HOUSES, commercialType: null },
                    { label: 'Ofis', value: PropertyCategory.COMMERCIAL, commercialType: 'office' as const },
                    { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const },
                    { label: 'Torpaq', value: PropertyCategory.LAND, commercialType: null },
                    { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, commercialType: 'object' as const },
                  ].map((item) => {
                    const isSelected = filter.propertyCategory === item.value && 
                      (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType);
                    return (
                      <button
                        key={item.label}
                        onClick={() => setFilter((p) => ({ 
                          ...p, 
                          propertyCategory: item.value, 
                          commercialType: item.commercialType,
                          buildingType: null,
                          officeType: null,
                        }))}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tikilinin növü - Only for Mənzil */}
              {filter.propertyCategory === PropertyCategory.APARTMENTS && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Tikilinin növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, buildingType: p.buildingType === 'new' ? null : 'new' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.buildingType === 'new' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Yeni tikili
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, buildingType: p.buildingType === 'old' ? null : 'old' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.buildingType === 'old' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Köhnə tikili
                    </button>
                  </div>
                </div>
              )}

              {/* Ofis növü - Only for Ofis */}
              {filter.commercialType === 'office' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Tikilinin növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'business_center' ? null : 'business_center' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'business_center' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Biznes mərkəzi
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'house_apartment' ? null : 'house_apartment' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'house_apartment' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Ev / Mənzil
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'villa' ? null : 'villa' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'villa' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Villa
                    </button>
                  </div>
                </div>
              )}

              {/* Qiymət */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Qiymət, ₼</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="min."
                    value={filter.minPrice ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="maks."
                    value={filter.maxPrice ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                </div>
                {/* Çıxarış var / İpoteka var - Only for Sale, not for Rent */}
                {filter.listingType === 'sale' && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, hasTitleDeed: !p.hasTitleDeed }))}
                      className={`px-4 py-2 rounded-lg border font-semibold ${
                        filter.hasTitleDeed ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Çıxarış var
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, hasMortgage: !p.hasMortgage }))}
                      className={`px-4 py-2 rounded-lg border font-semibold ${
                        filter.hasMortgage ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      İpoteka var
                    </button>
                  </div>
                )}
              </div>

              {/* Otaq sayı - Not for Qaraj, Torpaq, and Obyekt */}
              {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && filter.commercialType !== 'object' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Otaq sayı</label>
                <div className="flex gap-2">
                  {roomOptions.map((r) => {
                    const isSelected = filter.rooms?.includes(r) || false;
                    return (
                      <button
                        key={r}
                        onClick={() => {
                          setFilter((p) => {
                            const currentRooms: (number | '5+')[] = p.rooms || [];
                            const newRooms: (number | '5+')[] = isSelected
                              ? currentRooms.filter((room) => room !== r)
                              : [...currentRooms, r];
                            return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                          });
                        }}
                        className={`w-12 h-12 rounded-full border-2 font-semibold ${
                          isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      setFilter((p) => {
                        const currentRooms: (number | '5+')[] = p.rooms || [];
                        const isSelected = currentRooms.includes('5+');
                        const newRooms: (number | '5+')[] = isSelected
                          ? currentRooms.filter((room) => room !== '5+')
                          : [...currentRooms, '5+'];
                        return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                      });
                    }}
                    className={`px-4 h-12 rounded-full border-2 font-semibold ${
                      filter.rooms?.includes('5+') ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    5+
                  </button>
                </div>
                </div>
              )}

              {/* Təmir - Not for Qaraj and Torpaq, but show for Obyekt */}
              {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Təmir</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'any' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'any' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Fərqi yoxdur
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'renovated' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Təmirli
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'not_renovated' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'not_renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Təmirsiz
                  </button>
                </div>
                </div>
              )}

              {/* Kirayə növü - Only show for rent, not for Sale */}
              {filter.listingType === 'rent' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Kirayə növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'daily' ? null : 'daily' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.rentalType === 'daily' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Günlük
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'long_term' ? null : 'long_term' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.rentalType === 'long_term' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Uzunmüddətli
                    </button>
                  </div>
                </div>
              )}

              {/* Sahə (m²) - Not for Torpaq */}
              {filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Sahə (m²)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minArea ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minArea: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxArea ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxArea: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Sahə (sot) - Only for Torpaq */}
              {filter.propertyCategory === PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Sahə (sot)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Torpağın sahəsi (sot) - Only for Həyət evi/Bağ evi */}
              {filter.propertyCategory === PropertyCategory.HOUSES && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Torpağın sahəsi, sot</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Mərtəbə - Only for Mənzil */}
              {filter.propertyCategory === PropertyCategory.APARTMENTS && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Mərtəbə</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="number"
                    placeholder="min."
                    value={filter.minFloor ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, minFloor: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="maks."
                    value={filter.maxFloor ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, maxFloor: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter((p) => ({ ...p, excludeFirstFloor: !p.excludeFirstFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.excludeFirstFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    1-ci olmasın
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, excludeTopFloor: !p.excludeTopFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.excludeTopFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Ən üst olmasın
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, onlyTopFloor: !p.onlyTopFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.onlyTopFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Yalnız ən üst
                  </button>
                </div>
                </div>
              )}

              {/* Satıcı - Only show for sale: Mənzil, Ofis, Qaraj, Obyekt (NOT for Həyət evi/Bağ evi and Torpaq) */}
              {filter.listingType === 'sale' && filter.propertyCategory !== PropertyCategory.HOUSES && filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Satıcı</label>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, onlyDevelopers: !p.onlyDevelopers }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.onlyDevelopers ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Yalnız tikinti şirkətləri
                  </button>
                </div>
              )}

              {/* Elanın nömrəsi */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Elanın nömrəsi</label>
                <input
                  type="text"
                  placeholder="123456"
                  value={filter.listingId || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, listingId: e.target.value || undefined }))}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-between mt-6 pt-6 border-t">
              <button
                onClick={() =>
                  setFilter({
                    search: '',
                    city: 'Bakı',
                    listingType: 'sale',
                    propertyCategory: PropertyCategory.APARTMENTS,
                    commercialType: null,
                    buildingType: null,
                    officeType: null,
                    minPrice: undefined,
                    maxPrice: undefined,
                    rooms: [],
                    sortBy: 'createdAt',
                    sortOrder: 'desc',
                    district: undefined,
                    hasTitleDeed: false,
                    hasMortgage: false,
                    renovation: 'any',
                    rentalType: null,
                    minArea: undefined,
                    maxArea: undefined,
                    minLandAreaSot: undefined,
                    maxLandAreaSot: undefined,
                    minFloor: undefined,
                    maxFloor: undefined,
                    excludeFirstFloor: false,
                    excludeTopFloor: false,
                    onlyTopFloor: false,
                    onlyDevelopers: false,
                    listingId: undefined,
                  })
                }
                className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
              >
                Sıfırla
              </button>
              <button
                onClick={() => setShowFilters(false)}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
              >
                {filteredListings.length} elanı göstər
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
