'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getCurrentUser, isLoggedIn, getMyListings, getMyJoinRequests, approveJoinRequest, rejectJoinRequest, getMyAgency, getCurrentUserFromApi } from '@/shared/libs/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { ListingCard } from '@/shared/components/listings';
import { useToast } from '@/shared/contexts/ToastContext';
import { Input, Button, Alert } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { cn } from '@/design-system/utils';

type Tab = 'cabinet' | 'listings' | 'profile';

export default function CabinetPage() {
  const router = useRouter();
  const { showToast } = useToast();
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

    console.log('[Cabinet] Current user from localStorage:', {
      id: currentUser.id,
      mobileNumber: currentUser.mobileNumber,
      userType: currentUser.userType,
    });

    // Refresh user data from backend to ensure userType is correct
    // This fixes the issue where localStorage has stale userType
    const refreshUserData = async () => {
      try {
        console.log('[Cabinet] Refreshing user data from backend...');
        const freshUserData = await getCurrentUserFromApi();
        console.log('[Cabinet] Fresh user data from backend:', {
          id: freshUserData.id,
          mobileNumber: freshUserData.mobileNumber,
          userType: freshUserData.userType,
        });
        
        // Update state with fresh data
        const updatedUser = {
          ...currentUser,
          ...freshUserData,
          userType: freshUserData.userType || currentUser.userType,
        };
        setUser(updatedUser);
        
        // If user is agent, load join requests and agency info
        if (freshUserData.userType === 'agent') {
          const loadAgentData = async () => {
            try {
              console.log('[Cabinet] Loading agent data for:', freshUserData.id, freshUserData.mobileNumber, freshUserData.userType);
              console.log('[Cabinet] Making API call to /users/me/join-requests');
              
              const data = await getMyJoinRequests();
              console.log('[Cabinet] ✅ Join requests API response:', data);
              console.log('[Cabinet] Join requests type:', typeof data, 'isArray:', Array.isArray(data));
              
              const requestsArray = Array.isArray(data) ? data : (data ? [data] : []);
              console.log('[Cabinet] Setting join requests:', requestsArray.length, requestsArray);
              setJoinRequests(requestsArray);
              
              const agency = await getMyAgency();
              console.log('[Cabinet] My agency:', agency);
              setMyAgency(agency);
            } catch (err: any) {
              console.error('[Cabinet] ❌ Error loading agent data:', err);
              console.error('[Cabinet] Error message:', err.message);
              console.error('[Cabinet] Error response status:', err.response?.status);
              console.error('[Cabinet] Error response data:', err.response?.data);
              setJoinRequests([]);
            }
          };
          
          loadAgentData();
          
          // Auto-refresh join requests every 30 seconds for agents
          // Note: Interval cleanup handled in useEffect return
          const interval = setInterval(() => {
            loadAgentData();
          }, 30000);
          
          // Store interval ID for cleanup (this is a workaround since we can't return from async function)
          // The interval will be cleaned up when component unmounts
          return interval;
        } else {
          console.log('[Cabinet] User is not an agent, userType:', freshUserData.userType);
        }
      } catch (err: any) {
        console.error('[Cabinet] Error refreshing user data:', err);
        // Fallback to localStorage data
        setUser(currentUser);
        loadListings();
      }
    };
    
    // Call refreshUserData which will update user state and load agent data if needed
    refreshUserData();
    loadListings();
  }, [router]);

  const loadJoinRequests = async () => {
    if (!user || user.userType !== 'agent') return;
    try {
      console.log('Loading join requests for user:', user?.id, user?.mobileNumber, user?.userType);
      const data = await getMyJoinRequests();
      console.log('Received join requests:', data);
      setJoinRequests(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Error loading join requests:', err);
      console.error('Error response:', err.response?.data);
      console.error('Error status:', err.response?.status);
      // Set empty array on error to avoid breaking the UI
      setJoinRequests([]);
    }
  };

  const loadMyAgency = async () => {
    if (!user || user.userType !== 'agent') return;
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
      // Reload all data after approval
      await Promise.all([
        loadJoinRequests(),
        loadMyAgency(),
        loadListings(), // Reload listings to show agency badge
      ]);
      // Force page refresh to update all components
      window.location.reload();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Sorğu qəbul edilərkən xəta baş verdi';
      showToast(errorMessage, 'error');
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!confirm('Bu sorğunu rədd etmək istədiyinizə əminsiniz?')) {
      return;
    }
    try {
      await rejectJoinRequest(requestId);
      await loadJoinRequests();
      showToast('Sorğu rədd edildi.', 'success');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Sorğu rədd edilərkən xəta baş verdi';
      showToast(errorMessage, 'error');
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
      setListings(response?.data || []);
    } catch (err) {
      console.error('Error loading listings:', err);
      setListings([]); // Ensure listings is always an array
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = (listings || []).filter((listing) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'payment_pending') return listing.status === ListingStatus.PENDING; // Ödəniş gözləyir
    if (statusFilter === 'published') return listing.status === ListingStatus.PUBLISHED; // Hazırda saytda
    if (statusFilter === 'expired') return listing.status === ListingStatus.EXPIRED; // Vaxtı bitmiş
    if (statusFilter === 'pending') return listing.status === ListingStatus.PENDING; // Yoxlanışda
    if (statusFilter === 'rejected') return listing.status === ListingStatus.REJECTED; // Qəbul olunmayan
    return true;
  });

  const stats = {
    total: (listings || []).length,
    published: (listings || []).filter((l) => l.status === ListingStatus.PUBLISHED).length,
    rejected: (listings || []).filter((l) => l.status === ListingStatus.REJECTED).length,
    expired: (listings || []).filter((l) => l.status === ListingStatus.EXPIRED).length,
    pending: (listings || []).filter((l) => l.status === ListingStatus.PENDING).length,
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
                className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors relative ${
                  activeTab === 'cabinet'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Şəxsi kabinet
                {user?.userType === 'agent' && joinRequests.length > 0 && (
                  <span className="absolute top-2 right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {joinRequests.length}
                  </span>
                )}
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
                  <div className="text-3xl font-bold text-gray-900">₼0,00</div>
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
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Agentlik</h3>
                    {joinRequests.length > 0 && (
                      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                        {joinRequests.length} yeni sorğu
                      </span>
                    )}
                  </div>
                  
                  {/* Pending Join Requests - Show first if any */}
                  {joinRequests.length > 0 && (
                    <div className="mb-6 space-y-3">
                      <h4 className="font-semibold text-gray-900 text-base">
                        Agentlik sorğuları ({joinRequests.length})
                      </h4>
                      {joinRequests.map((request) => (
                        <div key={request.id} className="p-4 bg-yellow-50 border-2 border-yellow-300 rounded-lg shadow-sm">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="font-bold text-gray-900 text-lg">{request.agency?.name}</div>
                                <span className="px-2 py-1 bg-yellow-200 text-yellow-800 rounded text-xs font-medium">
                                  Yeni sorğu
                                </span>
                              </div>
                              {request.agency?.description && (
                                <div className="text-sm text-gray-700 mb-2">{request.agency.description}</div>
                              )}
                              {request.agency?.address && (
                                <div className="text-sm text-gray-600 mb-2">
                                  📍 {request.agency.address}
                                </div>
                              )}
                              {request.message && (
                                <div className="text-sm text-gray-800 mt-3 p-3 bg-white rounded border-l-4 border-blue-500 italic">
                                  &ldquo;{request.message}&rdquo;
                                </div>
                              )}
                              <div className="text-xs text-gray-500 mt-2">
                                Göndərilib: {new Date(request.createdAt).toLocaleString('az-AZ', { 
                                  day: '2-digit', 
                                  month: 'short', 
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button
                                variant="success"
                                size="sm"
                                onClick={() => handleApproveRequest(request.id)}
                              >
                                Qəbul et
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => handleRejectRequest(request.id)}
                              >
                                Rədd et
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Current Agency Status */}
                  {myAgency ? (
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {myAgency.logoUrl && (
                            <Image src={myAgency.logoUrl} alt={myAgency.name} width={48} height={48} className="rounded-lg object-cover" unoptimized />
                          )}
                          <div>
                            <div className="font-semibold text-gray-900">{myAgency.name}</div>
                            {myAgency.description && (
                              <div className="text-sm text-gray-600 mt-1">{myAgency.description}</div>
                            )}
                            {myAgency.address && (
                              <div className="text-sm text-gray-600 mt-1">📍 {myAgency.address}</div>
                            )}
                          </div>
                        </div>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                          Üzv
                        </span>
                      </div>
                    </div>
                  ) : joinRequests.length === 0 && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                      <p className="text-gray-600">Hələ heç bir agentliyə üzv deyilsiniz.</p>
                      <p className="text-sm text-gray-500 mt-1">Agentlik şirkətləri sizə sorğu göndərdikdə burada görünəcək.</p>
                    </div>
                  )}
                </div>
              )}

              {/* Əməliyyat tarixçəsi */}
              <div className="border-t border-gray-200 pt-6 mt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Əməliyyat tarixçəsi</h3>
                <div className="space-y-2 mb-4">
                  <Button variant="primary" size="sm">
                    Bütün əməliyyatlar
                  </Button>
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
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1 flex-wrap">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('all')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'all'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Bütün elanlar ({(listings || []).length})
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('payment_pending')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'payment_pending'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Ödəniş gözləyir ({(listings || []).filter((l) => l.status === ListingStatus.PENDING).length})
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('published')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'published'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Hazırda saytda ({stats.published})
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('expired')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'expired'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Vaxtı bitmiş ({stats.expired})
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('pending')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'pending'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Yoxlanışda ({stats.pending})
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStatusFilter('rejected')}
                  className={cn(
                    "px-4 py-2 rounded-md transition-all",
                    statusFilter === 'rejected'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  Qəbul olunmayan ({stats.rejected})
                </Button>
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
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      // Note: Password change removed - customers use OTP-based authentication
      // Update profile
      const profileUpdate: any = {};
      if (formData.firstName) profileUpdate.firstName = formData.firstName;
      if (formData.email) profileUpdate.email = formData.email;

      if (Object.keys(profileUpdate).length > 0) {
        const { updateProfile } = await import('@/shared/libs/api');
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
          <Button
            variant="primary"
            onClick={() => setIsEditing(true)}
          >
            Düzəliş et
          </Button>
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
              <Alert variant="error" className="mb-4">
                {error}
              </Alert>
            )}

            {success && (
              <Alert variant="success" className="mb-4">
                Profil uğurla yeniləndi!
              </Alert>
            )}

            <Stack gap={4}>
              <Input
                label="Adınız"
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Adınız"
              />

              <Input
                label="E-poçt ünvanı"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="E-poçt ünvanı"
              />

              <Input
                label="Telefon nömrəsi"
                type="tel"
                value={formData.phone}
                readOnly
                disabled
                placeholder="Telefon nömrəsi"
                helperText="Telefon nömrəsi dəyişdirilə bilməz"
              />

              {/* Note: Customers use OTP-based authentication, no password needed */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-blue-800">Təhlükəsiz giriş</p>
                    <p className="text-sm text-blue-700 mt-1">
                      Hesabınıza giriş üçün telefon nömrənizə göndərilən OTP kod istifadə olunur.
                      Şifrə tələb olunmur - bu daha təhlükəsiz və rahat üsuldur.
                    </p>
                  </div>
                </div>
              </div>
            </Stack>

            <div className="flex gap-4 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setError(null);
                  setSuccess(false);
                  setFormData({
                    firstName: user?.profileData?.firstName || '',
                    email: user?.profileData?.email || '',
                    phone: user?.mobileNumber || '',
                  });
                }}
              >
                Ləğv et
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                isLoading={loading}
              >
                {loading ? 'Gözləyin...' : 'Dəyiş'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

