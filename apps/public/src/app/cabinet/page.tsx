'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser, isLoggedIn, getMyListings, getMyJoinRequests, approveJoinRequest, rejectJoinRequest, getMyAgency } from '@/lib/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { ListingCard } from '@/components/ListingCard';
import { useEffect } from 'react';

type Tab = 'cabinet' | 'listings' | 'profile';

export default function CabinetPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('cabinet');
  const [user, setUser] = useState<any>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [myAgency, setMyAgency] = useState<any | null>(null);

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
    if (currentUser?.userType === 'agent') {
      loadJoinRequests();
      loadMyAgency();
    }
  }, [router]);

  const loadJoinRequests = async () => {
    try {
      const data = await getMyJoinRequests();
      setJoinRequests(data);
    } catch (err) {
      console.error('Error loading join requests:', err);
    }
  };

  const loadMyAgency = async () => {
    try {
      const agency = await getMyAgency();
      setMyAgency(agency);
    } catch (err) {
      console.error('Error loading agency:', err);
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    try {
      await approveJoinRequest(requestId);
      await loadJoinRequests();
      await loadMyAgency();
      alert('Join request approved! You are now a member of the agency.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to approve join request');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to reject this join request?')) {
      return;
    }
    try {
      await rejectJoinRequest(requestId);
      await loadJoinRequests();
      alert('Join request rejected.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reject join request');
    }
  };

  useEffect(() => {
    if (activeTab === 'listings') {
      loadListings();
    }
  }, [activeTab, statusFilter]);

  const loadListings = async () => {
    try {
      const response = await getMyListings({ page: 1, limit: 1000 });
      setListings(response.data);
    } catch (err) {
      console.error('Error loading listings:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = listings.filter((listing) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'payment_pending') return listing.status === ListingStatus.PENDING; // Ödəniş gözləyir
    if (statusFilter === 'published') return listing.status === ListingStatus.PUBLISHED; // Hazırda saytda
    if (statusFilter === 'expired') return listing.status === ListingStatus.EXPIRED; // Vaxtı bitmiş
    if (statusFilter === 'pending') return listing.status === ListingStatus.PENDING; // Yoxlanışda
    if (statusFilter === 'rejected') return listing.status === ListingStatus.REJECTED; // Qəbul olunmayan
    return true;
  });

  const stats = {
    total: listings.length,
    published: listings.filter((l) => l.status === ListingStatus.PUBLISHED).length,
    rejected: listings.filter((l) => l.status === ListingStatus.REJECTED).length,
    expired: listings.filter((l) => l.status === ListingStatus.EXPIRED).length,
    pending: listings.filter((l) => l.status === ListingStatus.PENDING).length,
  };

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
                onClick={() => setActiveTab('cabinet')}
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'cabinet'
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
                Profile
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'cabinet' && (
          <div className="space-y-6">
            {/* Statistics Section */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Statistika</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Şəxsi hesab */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6">
                  <div className="text-sm text-gray-600 mb-2">Şəxsi hesab</div>
                  <div className="text-3xl font-bold text-gray-900">0,00 AZN</div>
                </div>

                {/* Ödənişli elan balansı */}
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6">
                  <div className="text-sm text-gray-600 mb-2">Ödənişli elan balansı</div>
                  <div className="text-3xl font-bold text-gray-900">0</div>
                </div>

                {/* Elan statistikası */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6">
                  <div className="text-sm text-gray-600 mb-2">Elan statistikası</div>
                  <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
                </div>
              </div>

              {/* Elan statistikası details */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Elan statistikası</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="text-gray-700">Hazırda saytda</span>
                    <span className="text-2xl font-bold text-green-600">{stats.published}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="text-gray-700">Qəbul olunmayan</span>
                    <span className="text-2xl font-bold text-red-600">{stats.rejected}</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <span className="text-gray-700">Vaxtı bitmiş</span>
                    <span className="text-2xl font-bold text-orange-600">{stats.expired}</span>
                  </div>
                </div>
              </div>

              {/* Agency Section (for agents only) */}
              {user?.userType === 'agent' && (
                <div className="border-t border-gray-200 pt-6 mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Agentlik</h3>
                  {myAgency ? (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-gray-900">{myAgency.name}</div>
                          {myAgency.description && (
                            <div className="text-sm text-gray-600 mt-1">{myAgency.description}</div>
                          )}
                          {myAgency.address && (
                            <div className="text-sm text-gray-600 mt-1">{myAgency.address}</div>
                          )}
                        </div>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                          Member
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-gray-600 mb-3">You are not a member of any agency yet.</p>
                      {joinRequests.length > 0 && (
                        <div className="space-y-3 mt-4">
                          <h4 className="font-semibold text-gray-900">Pending Join Requests:</h4>
                          {joinRequests.map((request) => (
                            <div key={request.id} className="p-4 bg-white border border-gray-200 rounded-lg">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="font-medium text-gray-900">{request.agency?.name}</div>
                                  {request.agency?.description && (
                                    <div className="text-sm text-gray-600 mt-1">{request.agency.description}</div>
                                  )}
                                  {request.message && (
                                    <div className="text-sm text-gray-700 mt-2 italic">
                                      "{request.message}"
                                    </div>
                                  )}
                                  <div className="text-xs text-gray-500 mt-2">
                                    Received: {new Date(request.createdAt).toLocaleDateString()}
                                  </div>
                                </div>
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() => handleApproveRequest(request.id)}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => handleRejectRequest(request.id)}
                                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Əməliyyat tarixçəsi */}
              <div className="border-t border-gray-200 pt-6 mt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Əməliyyat tarixçəsi</h3>
                <div className="space-y-2 mb-4">
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
                    Bütün əməliyyatlar
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-2">Şəxsi hesab</h4>
                    <div className="text-sm text-gray-600">
                      Hal hazırda sizin əməliyyatınız yoxdur
                    </div>
                  </div>
                  
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-900 mb-2">Paketlər və yerləşdirmələr</h4>
                    <div className="text-sm text-gray-600">
                      Hal hazırda sizin əməliyyatınız yoxdur
                    </div>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mt-4">
                  Burada sizin ödəniş tarixçəniz göstəriləcək.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'listings' && (
          <div className="space-y-6">
            {/* Status Filter */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Bütün elanlar ({listings.length})
                </button>
                <button
                  onClick={() => setStatusFilter('payment_pending')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'payment_pending'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Ödəniş gözləyir ({listings.filter((l) => l.status === ListingStatus.PENDING).length})
                </button>
                <button
                  onClick={() => setStatusFilter('published')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'published'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Hazırda saytda ({stats.published})
                </button>
                <button
                  onClick={() => setStatusFilter('expired')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'expired'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Vaxtı bitmiş ({stats.expired})
                </button>
                <button
                  onClick={() => setStatusFilter('pending')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'pending'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Yoxlanışda ({stats.pending})
                </button>
                <button
                  onClick={() => setStatusFilter('rejected')}
                  className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                    statusFilter === 'rejected'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Qəbul olunmayan ({stats.rejected})
                </button>
              </div>
            </div>

            {/* Listings Grid */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              {loading ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">Yüklənir...</p>
                </div>
              ) : filteredListings.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-600">
                    {statusFilter === 'all'
                      ? 'Hələ heç bir elan yoxdur'
                      : 'Bu bölmədə elan yoxdur'}
                  </p>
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
        )}

        {activeTab === 'profile' && (
          <ProfileTab user={user} />
        )}
      </div>
    </div>
  );
}

function ProfileTab({ user }: { user: any }) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.profileData?.firstName || '',
    email: user?.profileData?.email || '',
    phone: user?.mobileNumber || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      // Validate passwords if changing
      if (formData.newPassword || formData.confirmPassword || formData.currentPassword) {
        if (formData.newPassword !== formData.confirmPassword) {
          setError('Yeni şifrələr uyğun deyil');
          setLoading(false);
          return;
        }
        if (formData.newPassword.length < 8) {
          setError('Şifrə ən azı 8 simvol olmalıdır');
          setLoading(false);
          return;
        }
        // TODO: Add password change API call when backend endpoint is ready
        setError('Şifrə dəyişikliyi hazırda mövcud deyil (tezliklə əlavə olunacaq)');
        setLoading(false);
        return;
      }

      // Update profile
      const profileUpdate: any = {};
      if (formData.firstName) profileUpdate.firstName = formData.firstName;
      if (formData.email) profileUpdate.email = formData.email;

      if (Object.keys(profileUpdate).length > 0) {
        const { updateProfile } = await import('@/lib/api');
        await updateProfile(profileUpdate);
        
        // Update local storage user
        const updatedUser = {
          ...user,
          profileData: {
            ...user.profileData,
            ...profileUpdate,
          },
        };
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
        
        setSuccess(true);
        setTimeout(() => {
          setIsEditing(false);
          setSuccess(false);
          window.location.reload(); // Refresh to show updated data
        }, 1500);
      } else {
        setIsEditing(false);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Profil yenilənərkən xəta baş verdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Şəxsi məlumatlar</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Düzəliş et
          </button>
        )}
      </div>

      {!isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Adınız:</label>
            <p className="text-gray-900">{formData.firstName || 'Yoxdur'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-poçt ünvanı:</label>
            <p className="text-gray-900">{formData.email || 'Yoxdur'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon 1:</label>
            <p className="text-gray-900">{formData.phone}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Şifrə:</label>
            <p className="text-gray-900">**************</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profilə düzəliş et</h3>
            <p className="text-sm text-gray-600 mb-6">
              Düzəliş etmək istədiyiniz xanaları doldurun. Dəyişmək istəmədiyiniz xanaları boş saxlayın.
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm mb-4">
                Profil uğurla yeniləndi!
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Adınız</label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Adınız"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">E-poçt ünvanı</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="E-poçt ünvanı"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Hazırkı şifrə</label>
                <input
                  type="password"
                  value={formData.currentPassword}
                  onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Hazırkı şifrə"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Yeni şifrə</label>
                <input
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Yeni şifrə"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Yeni şifrə təkrarən</label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Yeni şifrə təkrarən"
                />
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setError(null);
                  setSuccess(false);
                  setFormData({
                    firstName: user?.profileData?.firstName || '',
                    email: user?.profileData?.email || '',
                    phone: user?.mobileNumber || '',
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                  });
                }}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Ləğv et
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400"
              >
                {loading ? 'Gözləyin...' : 'Dəyiş'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

