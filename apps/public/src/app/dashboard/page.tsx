'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMyListings, getCurrentUser, isLoggedIn } from '@/shared/libs/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { ListingCard } from '@/shared/components/ListingCard';
import { useToast } from '@/shared/contexts/ToastContext';

type Tab = 'dashboard' | 'listings' | 'profile';

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [allListings, setAllListings] = useState<ListingResponse[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    loadListings();
  }, [router]);

  const loadListings = async () => {
    try {
      setLoading(true);
      const response = await getMyListings({ page: 1, limit: 1000 });
      setAllListings(response.data);
    } catch (err: any) {
      setError('Elanlar yüklənərkən xəta baş verdi');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = allListings.filter((listing) => {
    if (statusFilter === 'all') return true;
    return listing.status === statusFilter;
  });

  const getStatusLabel = (status: ListingStatus) => {
    const labels: Record<ListingStatus, string> = {
      draft: 'Qaralama',
      pending: 'Gözləyir',
      approved: 'Təsdiqləndi',
      rejected: 'Rədd edildi',
      published: 'Yayımlanıb',
      expired: 'Vaxtı bitib',
      archived: 'Arxivləndi',
    };
    return labels[status] || status;
  };

  const publishedCount = allListings.filter((l) => l.status === 'published').length;
  const rejectedCount = allListings.filter((l) => l.status === 'rejected').length;
  const expiredCount = allListings.filter((l) => l.status === 'expired').length;
  const pendingPaymentCount = 0; // Static for now

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'dashboard'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Şəxsi kabinet
              </button>
              <button
                onClick={() => setActiveTab('listings')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'listings'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Mənim Elanlarım
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'profile'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Profil
              </button>
            </nav>
          </div>
        </div>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Statistics */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Statistika</h2>
              
              {/* Şəxsi hesab */}
              <div className="mb-6 pb-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Şəxsi hesab</h3>
                <div className="text-3xl font-bold text-blue-600">₼0,00</div>
              </div>

              {/* Ödənişli elan balansı */}
              <div className="mb-6 pb-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Ödənişli elan balansı</h3>
                <div className="text-2xl font-bold text-gray-900">{pendingPaymentCount}</div>
              </div>

              {/* Elan statistikası */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Elan statistikası</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Hazırda saytda</div>
                    <div className="text-2xl font-bold text-blue-600">{publishedCount}</div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Qəbul olunmayan</div>
                    <div className="text-2xl font-bold text-red-600">{rejectedCount}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="text-sm text-gray-600 mb-1">Vaxtı bitmiş</div>
                    <div className="text-2xl font-bold text-gray-600">{expiredCount}</div>
                  </div>
                </div>
              </div>

              {/* Əməliyyat tarixçəsi */}
              <div>
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Əməliyyat tarixçəsi</h3>
                <div className="space-y-2 mb-4">
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
                    Bütün əməliyyatlar
                  </button>
                  <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium ml-2">
                    Şəxsi hesab
                  </button>
                  <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium ml-2">
                    Paketlər və yerləşdirmələr
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-8 text-center">
                  <p className="text-gray-500">Hal hazırda sizin əməliyyatınız yoxdur</p>
                  <p className="text-sm text-gray-400 mt-2">Burada sizin ödəniş tarixçəniz göstəriləcək.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Listings Tab */}
        {activeTab === 'listings' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Mənim Elanlarım</h2>

              {/* Status Filters */}
              <div className="flex gap-2 flex-wrap mb-6">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Bütün elanlar ({allListings.length})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'pending'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Ödəniş gözləyir ({allListings.filter((l) => l.status === 'pending').length})
                </button>
                <button
                  onClick={() => setStatusFilter('published')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'published'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Hazırda saytda ({publishedCount})
                </button>
                <button
                  onClick={() => setStatusFilter('expired')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'expired'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Vaxtı bitmiş ({expiredCount})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'pending'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Yoxlanışda ({allListings.filter((l) => l.status === 'pending').length})
                </button>
                <button
                  onClick={() => setStatusFilter('rejected')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    statusFilter === 'rejected'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Qəbul olunmayan ({rejectedCount})
                </button>
              </div>

              {/* Listings Grid */}
              {loading ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Yüklənir...</p>
                </div>
              ) : error ? (
                <div className="text-center py-12">
                  <p className="text-red-600">{error}</p>
                </div>
              ) : filteredListings.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                  <p className="text-gray-600">Bu bölmədə elan yoxdur</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredListings.map((listing) => (
                    <div key={listing.id} className="relative">
                      <ListingCard listing={listing} />
                      <div className="absolute top-2 right-2">
                        <span className="px-2 py-1 bg-blue-600 text-white rounded text-xs font-semibold">
                          {getStatusLabel(listing.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <ProfileTab user={user} onUpdate={() => loadListings()} />
        )}
      </div>
    </div>
  );
}

// Profile Tab Component
function ProfileTab({ user, onUpdate }: { user: any; onUpdate: () => void }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.profileData?.firstName || '',
    email: user?.profileData?.email || '',
    phone: user?.mobileNumber || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement profile update API call
    showToast('Profil yenilənəcək (funksionallıq əlavə ediləcək)', 'info');
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Şəxsi məlumatlar</h2>

      {!isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Adınız:</label>
            <p className="text-gray-900">{formData.firstName || 'test'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-poçt ünvanı:</label>
            <p className="text-gray-900">{formData.email || 'intro@mail.ru'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon 1:</label>
            <p className="text-gray-900">{formData.phone || '(070) 834-66-69'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Şifrə:</label>
            <p className="text-gray-900">**************</p>
          </div>
          <button
            onClick={() => setIsEditing(true)}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Düzəliş et
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profilə düzəliş et</h3>
            <p className="text-sm text-gray-600 mb-6">
              Düzəliş etmək istədiyiniz xanaları doldurun. Dəyişmək istəmədiyiniz xanaları boş saxlayın.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Adınız</label>
            <input
              type="text"
              value={formData.firstName}
              onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="test"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">E-poçt ünvanı</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="intro@mail.ru"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Hazırkı şifrə</label>
            <input
              type="password"
              value={formData.currentPassword}
              onChange={(e) => setFormData((prev) => ({ ...prev, currentPassword: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Yeni şifrə</label>
            <input
              type="password"
              value={formData.newPassword}
              onChange={(e) => setFormData((prev) => ({ ...prev, newPassword: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Yeni şifrə təkrarən</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              Dəyiş
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

