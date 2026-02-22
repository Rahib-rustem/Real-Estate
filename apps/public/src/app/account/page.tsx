'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMyListings, getCurrentUser, isLoggedIn } from '@/shared/libs/api';
import { ListingResponse, ListingStatus, PropertyCategory } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';
import { OptimizedImage } from '@/shared/components/OptimizedImage';
import { Skeleton } from '@/design-system';
import { Container } from '@/design-system/layouts';

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [allListings, setAllListings] = useState<ListingResponse[]>([]);
  const [displayedListings, setDisplayedListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [listingTypeFilter, setListingTypeFilter] = useState<string>('all');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login');
      return;
    }

    const currentUser = getCurrentUser();
    if (!currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);
    loadAllListings();
  }, [router]);

  useEffect(() => {
    filterListings();
  }, [allListings, statusFilter, categoryFilter, listingTypeFilter]);

  const loadAllListings = async () => {
    try {
      setLoading(true);
      setError(null);
      // Load all listings regardless of status for filtering
      const response = await getMyListings({ page: 1, limit: 1000 });
      setAllListings(response.data);
      setPagination({
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages,
      });
    } catch (err: any) {
      setError('Elanlar yüklənərkən xəta baş verdi');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterListings = () => {
    let filtered = [...allListings];

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter((listing) => listing.status === statusFilter);
    }

    // Filter by category
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((listing) => listing.propertyCategory === categoryFilter);
    }

    // Filter by listing type
    if (listingTypeFilter !== 'all') {
      filtered = filtered.filter((listing) => listing.listingType === listingTypeFilter);
    }

    setDisplayedListings(filtered);
  };

  const getStatusLabel = (status: ListingStatus) => {
    const labels: Partial<Record<ListingStatus, string>> = {
      draft: 'Qaralama',
      pending: 'Gözləyir',
      approved: 'Təsdiqləndi',
      rejected: 'Rədd edildi',
      published: 'Yayımlanıb',
      expired: 'Vaxtı bitib',
      archived: 'Arxivləndi',
      payment_pending: 'Ödəniş gözləyir',
    };
    return labels[status] || status;
  };

  const getStatusColor = (status: ListingStatus) => {
    const colors: Record<ListingStatus, string> = {
      draft: 'bg-gray-500',
      pending: 'bg-yellow-500',
      payment_pending: 'bg-yellow-500',
      approved: 'bg-green-500',
      rejected: 'bg-red-500',
      published: 'bg-blue-500',
      expired: 'bg-orange-500',
      archived: 'bg-gray-400',
    };
    return colors[status] || 'bg-gray-500';
  };

  if (!user) {
    return null;
  }

  const totalListings = allListings.length;
  const publishedListings = allListings.filter((l) => l.status === 'published').length;

  return (
    <div className="min-h-screen bg-warm">
        <Container size="lg" padding="default" className="py-8">
        {/* Agency Banner (if agent) */}
        {user.userType === 'agent' && user.agencyBannerUrl && (
          <div className="mb-6 relative h-64 rounded-2xl overflow-hidden shadow-lg">
            <OptimizedImage
              src={user.agencyBannerUrl}
              alt={user.agencyName || 'Agentlik bannerı'}
              fill
              className="object-cover"
            />
            {user.agencyLogoUrl && (
              <div className="absolute top-4 right-4 bg-white/90 p-3 rounded-lg shadow-lg w-16 h-16">
                <OptimizedImage
                  src={user.agencyLogoUrl}
                  alt={user.agencyName || 'Agentlik loqosu'}
                  fill
                  objectFit="contain"
                />
              </div>
            )}
          </div>
        )}

        {/* Agency/Owner Information Section */}
        <div className="bg-yellow-50 rounded-2xl shadow-lg p-4 md:p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Left Side - Logo and Stats */}
            <div className="flex-shrink-0">
              <div className="relative w-24 h-24 bg-black rounded-lg flex items-center justify-center mb-4 shadow-md overflow-hidden">
                {user.agencyLogoUrl || user.profileData?.avatarUrl ? (
                  <OptimizedImage
                    src={user.agencyLogoUrl || user.profileData?.avatarUrl}
                    alt={user.agencyName || user.mobileNumber}
                    fill
                    objectFit="contain"
                    className="p-2"
                  />
                ) : (
                  <span className="text-white text-2xl font-bold">
                    {user.agencyName
                      ? user.agencyName.charAt(0).toUpperCase()
                      : user.mobileNumber.slice(-1)}
                  </span>
                )}
              </div>
              <button className="w-full px-4 py-2 bg-white text-primary-900 rounded-lg hover:bg-gray-50 transition-colors font-semibold border border-gray-200">
                {totalListings} təklif
              </button>
            </div>

            {/* Center - Agency Info */}
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-primary-900 mb-2">
                {user.userType === 'agent' && user.agencyName
                  ? `${user.agencyName} daşınmaz əmlak agentliyi`
                  : user.userType === 'agent'
                    ? 'Daşınmaz əmlak agentliyi'
                    : `${user.profileData?.firstName || ''} ${user.profileData?.lastName || ''}`.trim() || 'Mülkiyyətçi'}
              </h1>
              
              {user.userType === 'agent' && user.agencyDescription && (
                <p className="text-gray-700 mb-4">{user.agencyDescription}</p>
              )}

              <div className="flex items-center gap-4 text-gray-600 mb-2">
                {user.userType === 'agent' && user.agencyWorkingHours && (
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{user.agencyWorkingHours}</span>
                  </div>
                )}
              </div>

              {user.userType === 'agent' && user.agencyAddress && (
                <div className="flex items-center gap-2 text-gray-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>{user.agencyAddress}</span>
                </div>
              )}
            </div>

            {/* Right Side - Contact */}
            <div className="flex-shrink-0">
              <button className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-semibold flex items-center justify-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                Nömrəni göstər
              </button>
            </div>
          </div>
        </div>

        {/* Category Navigation */}
        <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-primary-900">
              {listingTypeFilter === 'rent' ? 'Kirayə' : listingTypeFilter === 'sale' ? 'Satış' : 'Mənim elanlarım'}
            </h2>
            <Link
              href="/create"
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              + Yeni elan
            </Link>
          </div>

          {/* Category Filter Buttons */}
          <div className="flex gap-2 flex-wrap mb-4">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Bütün bölmələr
              </button>
            <button
              onClick={() => setListingTypeFilter(listingTypeFilter === 'rent' ? 'all' : 'rent')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                listingTypeFilter === 'rent'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Kirayə
            </button>
            <button
              onClick={() => setListingTypeFilter(listingTypeFilter === 'sale' ? 'all' : 'sale')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                listingTypeFilter === 'sale'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Satış
            </button>
            <button
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.NEW_CONSTRUCTION ? 'all' : PropertyCategory.NEW_CONSTRUCTION)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.NEW_CONSTRUCTION
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Yeni tikililər
            </button>
            <button
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.APARTMENTS ? 'all' : PropertyCategory.APARTMENTS)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.APARTMENTS
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Köhnə tikililər
            </button>
            <button
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.HOUSES ? 'all' : PropertyCategory.HOUSES)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.HOUSES
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Həyət evləri/Bağ evləri
            </button>
            <button
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.COMMERCIAL ? 'all' : PropertyCategory.COMMERCIAL)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.COMMERCIAL
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Ofislər
            </button>
            <button
              onClick={() => setCategoryFilter(categoryFilter === PropertyCategory.COMMERCIAL ? 'all' : PropertyCategory.COMMERCIAL)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                categoryFilter === PropertyCategory.COMMERCIAL
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Obyektlər
            </button>
          </div>

          {/* Status Filter */}
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                statusFilter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Hamısı
            </button>
            <button
              onClick={() => setStatusFilter('published')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                statusFilter === 'published'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Yayımlanıb
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                statusFilter === 'pending'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Gözləyir
            </button>
            <button
              onClick={() => setStatusFilter('draft')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                statusFilter === 'draft'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Qaralama
            </button>
            <button
              onClick={() => setStatusFilter('rejected')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                statusFilter === 'rejected'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Rədd edildi
            </button>
          </div>
        </div>

        {/* Listings Section */}
        <div className="bg-white rounded-2xl shadow-lg p-4 md:p-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="border border-gray-200 rounded-lg overflow-hidden">
                  <Skeleton className="h-40 w-full" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600">{error}</p>
            </div>
          ) : displayedListings.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">Hələ heç bir elan yoxdur</p>
              <Link
                href="/create"
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                + Yeni elan yarat
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
                {displayedListings.map((listing) => (
                  <div key={listing.id} className="relative">
                    <ListingCard listing={listing} />
                    <div className="absolute top-2 right-2">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold text-white ${getStatusColor(
                          listing.status,
                        )}`}
                      >
                        {getStatusLabel(listing.status)}
                      </span>
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Link
                        href={`/listings/${listing.id}/edit`}
                        className="flex-1 text-center px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
                      >
                        Redaktə et
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </Container>
    </div>
  );
}
