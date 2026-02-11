'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMyListings, getCurrentUser, isLoggedIn } from '@/shared/libs/api';
import { ListingResponse, ListingStatus } from '@/lib/apartments-shared';
import { ListingCard } from '@/shared/components/listings';
import { useToast } from '@/shared/contexts/ToastContext';
import {
  Button,
  Input,
  Card,
  CardBody,
  Badge,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  EmptyState,
  Alert,
  Skeleton,
} from '@/design-system';
import { Container, Stack, Grid } from '@/design-system/layouts';

type TabKey = 'dashboard' | 'listings' | 'profile';

function DashboardPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container>
        <Stack gap={6}>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex gap-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-6 w-32" />
              ))}
            </div>
          </div>
          <Card>
            <CardBody className="p-6">
              <Skeleton className="h-6 w-40 mb-6" />
              <div className="mb-6 pb-6 border-b border-gray-200">
                <Skeleton className="h-5 w-32 mb-4" />
                <Skeleton className="h-8 w-24" />
              </div>
              <div className="mb-6">
                <Skeleton className="h-5 w-40 mb-4" />
                <Grid cols={3} gap={4}>
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </Grid>
              </div>
              <Skeleton className="h-5 w-48 mb-4" />
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="p-4 border border-gray-200 rounded-lg">
                    <Skeleton className="h-4 w-48 mb-2" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </Stack>
      </Container>
    </div>
  );
}

// Stats Card Component
const StatCard = ({
  label,
  value,
  variant = 'default',
}: {
  label: string;
  value: number | string;
  variant?: 'default' | 'primary' | 'error' | 'warning';
}) => {
  const bgColors = {
    default: 'bg-gray-50',
    primary: 'bg-primary-50',
    error: 'bg-error-50',
    warning: 'bg-warning-50',
  };
  const textColors = {
    default: 'text-gray-700',
    primary: 'text-primary-600',
    error: 'text-error-600',
    warning: 'text-warning-600',
  };

  return (
    <div className={`${bgColors[variant]} rounded-xl p-4`}>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${textColors[variant]}`}>{value}</p>
    </div>
  );
};

// Status Filter Button
const StatusFilterButton = ({
  label,
  count,
  isActive,
  onClick,
}: {
  label: string;
  count: number;
  isActive: boolean;
  onClick: () => void;
}) => (
  <Button
    variant={isActive ? 'primary' : 'outline'}
    size="sm"
    onClick={onClick}
  >
    {label} ({count})
  </Button>
);

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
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

  const getStatusVariant = (status: ListingStatus): 'success' | 'warning' | 'error' | 'info' | 'default' => {
    const variants: Record<ListingStatus, 'success' | 'warning' | 'error' | 'info' | 'default'> = {
      draft: 'default',
      pending: 'warning',
      approved: 'success',
      rejected: 'error',
      published: 'success',
      expired: 'default',
      archived: 'default',
    };
    return variants[status] || 'default';
  };

  const publishedCount = allListings.filter((l) => l.status === 'published').length;
  const rejectedCount = allListings.filter((l) => l.status === 'rejected').length;
  const expiredCount = allListings.filter((l) => l.status === 'expired').length;
  const pendingCount = allListings.filter((l) => l.status === 'pending').length;

  if (!user) {
    return <DashboardPageSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Container>
        <Stack gap={6}>
          {/* Tabs */}
          <Tabs
            value={activeTab}
            onChange={(value) => setActiveTab(value as TabKey)}
            variant="underline"
          >
            <TabList>
              <Tab value="dashboard">Şəxsi kabinet</Tab>
              <Tab value="listings">Mənim Elanlarım</Tab>
              <Tab value="profile">Profil</Tab>
            </TabList>

            {/* Dashboard Tab */}
            <TabPanel value="dashboard">
              <Stack gap={6} className="mt-6">
                <Card>
                  <CardBody className="p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Statistika</h2>

                    {/* Personal Account Balance */}
                    <div className="mb-6 pb-6 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-700 mb-4">Şəxsi hesab</h3>
                      <p className="text-3xl font-bold text-primary-600">₼0,00</p>
                    </div>

                    {/* Listing Statistics */}
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-gray-700 mb-4">Elan statistikası</h3>
                      <Grid cols={3} gap={4}>
                        <StatCard label="Hazırda saytda" value={publishedCount} variant="primary" />
                        <StatCard label="Qəbul olunmayan" value={rejectedCount} variant="error" />
                        <StatCard label="Vaxtı bitmiş" value={expiredCount} variant="default" />
                      </Grid>
                    </div>

                    {/* Transaction History */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-700 mb-4">Əməliyyat tarixçəsi</h3>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <Button variant="primary" size="sm">Bütün əməliyyatlar</Button>
                        <Button variant="outline" size="sm">Şəxsi hesab</Button>
                        <Button variant="outline" size="sm">Paketlər və yerləşdirmələr</Button>
                      </div>
                      <EmptyState
                        title="Əməliyyat yoxdur"
                        description="Hal hazırda sizin əməliyyatınız yoxdur. Burada sizin ödəniş tarixçəniz göstəriləcək."
                        icon="document"
                      />
                    </div>
                  </CardBody>
                </Card>
              </Stack>
            </TabPanel>

            {/* Listings Tab */}
            <TabPanel value="listings">
              <Stack gap={6} className="mt-6">
                <Card>
                  <CardBody className="p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Mənim Elanlarım</h2>

                    {/* Status Filters */}
                    <div className="flex flex-wrap gap-2 mb-6">
                      <StatusFilterButton
                        label="Bütün elanlar"
                        count={allListings.length}
                        isActive={statusFilter === 'all'}
                        onClick={() => setStatusFilter('all')}
                      />
                      <StatusFilterButton
                        label="Ödəniş gözləyir"
                        count={pendingCount}
                        isActive={statusFilter === 'pending'}
                        onClick={() => setStatusFilter('pending')}
                      />
                      <StatusFilterButton
                        label="Hazırda saytda"
                        count={publishedCount}
                        isActive={statusFilter === 'published'}
                        onClick={() => setStatusFilter('published')}
                      />
                      <StatusFilterButton
                        label="Vaxtı bitmiş"
                        count={expiredCount}
                        isActive={statusFilter === 'expired'}
                        onClick={() => setStatusFilter('expired')}
                      />
                      <StatusFilterButton
                        label="Qəbul olunmayan"
                        count={rejectedCount}
                        isActive={statusFilter === 'rejected'}
                        onClick={() => setStatusFilter('rejected')}
                      />
                    </div>

                    {/* Listings Grid */}
                    {loading ? (
                      <Grid cols={4} gap={4}>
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
                      </Grid>
                    ) : error ? (
                      <Alert variant="error">{error}</Alert>
                    ) : filteredListings.length === 0 ? (
                      <EmptyState
                        title="Elan tapılmadı"
                        description="Bu bölmədə elan yoxdur"
                        icon="search"
                        action={
                          <Link href="/create">
                            <Button variant="primary">Yeni elan yarat</Button>
                          </Link>
                        }
                      />
                    ) : (
                      <Grid cols={4} gap={4}>
                        {filteredListings.map((listing) => (
                          <div key={listing.id} className="relative">
                            <ListingCard listing={listing} />
                            <div className="absolute top-2 right-2">
                              <Badge variant={getStatusVariant(listing.status)}>
                                {getStatusLabel(listing.status)}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </Grid>
                    )}
                  </CardBody>
                </Card>
              </Stack>
            </TabPanel>

            {/* Profile Tab */}
            <TabPanel value="profile">
              <ProfileTab user={user} onUpdate={loadListings} />
            </TabPanel>
          </Tabs>
        </Stack>
      </Container>
    </div>
  );
}

// Profile Tab Component
function ProfileTab({ user, onUpdate }: { user: any; onUpdate: () => void }) {
  const { showToast } = useToast();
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
    showToast('Profil yenilənəcək (funksionallıq əlavə ediləcək)', 'info');
    setIsEditing(false);
  };

  return (
    <Stack gap={6} className="mt-6">
      <Card>
        <CardBody className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Şəxsi məlumatlar</h2>

          {!isEditing ? (
            <Stack gap={4}>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Adınız:</label>
                <p className="text-gray-900 font-medium">{formData.firstName || 'Daxil edilməyib'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">E-poçt ünvanı:</label>
                <p className="text-gray-900 font-medium">{formData.email || 'Daxil edilməyib'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Telefon:</label>
                <p className="text-gray-900 font-medium">{formData.phone || 'Daxil edilməyib'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Şifrə:</label>
                <p className="text-gray-900">**************</p>
              </div>
              <div className="pt-4">
                <Button variant="primary" onClick={() => setIsEditing(true)}>
                  Düzəliş et
                </Button>
              </div>
            </Stack>
          ) : (
            <form onSubmit={handleSubmit}>
              <Stack gap={6}>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Profilə düzəliş et</h3>
                  <p className="text-sm text-gray-600">
                    Düzəliş etmək istədiyiniz xanaları doldurun. Dəyişmək istəmədiyiniz xanaları boş saxlayın.
                  </p>
                </div>

                <Input
                  label="Adınız"
                  value={formData.firstName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
                  placeholder="Adınızı daxil edin"
                />

                <Input
                  label="E-poçt ünvanı"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="email@example.com"
                />

                <Input
                  label="Hazırkı şifrə"
                  type="password"
                  value={formData.currentPassword}
                  onChange={(e) => setFormData((prev) => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Hazırkı şifrənizi daxil edin"
                />

                <Input
                  label="Yeni şifrə"
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) => setFormData((prev) => ({ ...prev, newPassword: e.target.value }))}
                  placeholder="Yeni şifrənizi daxil edin"
                />

                <Input
                  label="Yeni şifrə təkrarən"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                  placeholder="Yeni şifrənizi təkrarlayın"
                />

                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                    Ləğv et
                  </Button>
                  <Button type="submit" variant="primary">
                    Dəyiş
                  </Button>
                </div>
              </Stack>
            </form>
          )}
        </CardBody>
      </Card>
    </Stack>
  );
}
