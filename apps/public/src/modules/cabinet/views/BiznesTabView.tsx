'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button, Card, Alert, Skeleton } from '@/design-system';
import {
  getMyBusinessApplications,
  getBusinessDashboard,
  publishMyAgency,
  publishMyComplex,
  unpublishMyAgency,
  unpublishMyComplex,
  getPackages,
  getMyOwnedAgency,
  activateTrial,
  type BusinessApplication,
} from '@/shared/libs/api';
import { useToast } from '@/shared/contexts/ToastContext';
import { AgencyMemberManagement } from '../components/AgencyMemberManagement';

interface BiznesTabViewProps {
  userType?: string;
}

type EntityStatus = 'draft' | 'pending_review' | 'active' | 'inactive' | 'suspended';

interface EntityInfo {
  type: 'agency' | 'residential_complex';
  id: string;
  name: string;
  isActive?: boolean;
  entityStatus?: EntityStatus;
  status?: string;
}

type PackageStatus = 'pending' | 'active' | 'expired' | 'cancelled';

interface PackageInfo {
  id: string;
  tier: string;
  name: string;
  price?: number;
  startDate: string;
  endDate: string;
  status: PackageStatus;
  daysRemaining: number;
  discountPercent: number;
  serviceBalanceInitial?: number;
  listingBalanceInitial?: number;
  createdAt?: string;
}

const PACKAGE_STATUS_LABELS: Record<PackageStatus, string> = {
  pending: 'Aktivləşməyi gözləyir',
  active: 'Aktiv',
  expired: 'Müddəti bitib',
  cancelled: 'Ləğv edilib',
};

const PACKAGE_STATUS_COLORS: Record<PackageStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  active: 'bg-green-100 text-green-800',
  expired: 'bg-gray-100 text-gray-800',
  cancelled: 'bg-red-100 text-red-800',
};

interface DashboardData {
  entity: EntityInfo | null;
  package: PackageInfo | null;
  serviceBalance: number;
  listingBalance: { quota: number; used: number; remaining: number } | null;
}

interface OwnedAgency {
  id: string;
  name: string;
  ownerId: string;
}

const ENTITY_STATUS_LABELS: Record<EntityStatus, string> = {
  draft: 'Hazırlanır',
  pending_review: 'Nəzərdən keçirilməyi gözləyir',
  active: 'Aktiv',
  inactive: 'Deaktiv',
  suspended: 'Dayandırılıb',
};

const ENTITY_STATUS_COLORS: Record<EntityStatus, string> = {
  draft: 'bg-amber-100 text-amber-800',
  pending_review: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-yellow-100 text-yellow-800',
  suspended: 'bg-red-100 text-red-800',
};

// Package tier info for comparison
interface PackageTierInfo {
  id: string;
  tier: string;
  name: string;
  price: number;
  durationDays: number;
  serviceBalance: number;
  listingBalance?: number;
  discountPercent: number;
}

export function BiznesTabView({ userType }: BiznesTabViewProps) {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [entity, setEntity] = useState<EntityInfo | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [availablePackages, setAvailablePackages] = useState<PackageTierInfo[]>([]);
  const [ownedAgency, setOwnedAgency] = useState<OwnedAgency | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<{
    show: boolean;
    messageAz: string;
    hasTrialAvailable: boolean;
  } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [appsData, dashboardData, packagesData, ownedAgencyData] = await Promise.all([
        getMyBusinessApplications(),
        getBusinessDashboard().catch(() => null),
        getPackages().catch(() => []),
        getMyOwnedAgency().catch(() => null),
      ]);
      setApplications(appsData);
      setDashboard(dashboardData as DashboardData);
      setAvailablePackages(packagesData as unknown as PackageTierInfo[]);
      setOwnedAgency(ownedAgencyData as OwnedAgency | null);
      if (dashboardData?.entity) {
        setEntity(dashboardData.entity as EntityInfo);
      }
    } catch (err) {
      console.error('Error loading business data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!entity) return;
    try {
      setPublishing(true);
      if (entity.type === 'agency') {
        await publishMyAgency();
      } else {
        await publishMyComplex();
      }
      showToast('Səhifəniz uğurla dərc olundu!', 'success');
      await loadData();
    } catch (err: any) {
      const errorData = err?.response?.data;
      const errorCode = errorData?.code || err?.code;

      if (errorCode === 'NO_PACKAGE') {
        const hasTrialAvailable = errorData?.hasTrialAvailable || err?.hasTrialAvailable;
        if (hasTrialAvailable) {
          setPublishError({
            show: true,
            messageAz: errorData?.messageAz || 'Səhifənizi dərc etmək üçün paket aktivləşdirməlisiniz. Pulsuz sınaq paketimiz mövcuddur — heç bir ödəniş və ya kart məlumatı tələb olunmur.',
            hasTrialAvailable: true,
          });
        } else {
          setPublishError({
            show: true,
            messageAz: errorData?.messageAz || 'Paketinizin müddəti bitib. Yeni paket seçin.',
            hasTrialAvailable: false,
          });
        }
      } else {
        const apiMessage =
          errorData?.messageAz ||
          errorData?.message ||
          err?.message ||
          'Dərc etmək mümkün olmadı';
        showToast(apiMessage, 'error');
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handleActivateTrialAndPublish() {
    if (!entity) return;
    try {
      setPublishing(true);
      await activateTrial(entity.type, entity.id);
      showToast('Sınaq paketi aktivləşdirildi!', 'success');
      // Now try publishing again
      if (entity.type === 'agency') {
        await publishMyAgency();
      } else {
        await publishMyComplex();
      }
      showToast('Səhifəniz uğurla dərc olundu!', 'success');
      setPublishError(null);
      await loadData();
    } catch (err: any) {
      const apiMessage =
        err?.response?.data?.messageAz ||
        err?.response?.data?.message ||
        err?.message ||
        'Xəta baş verdi';
      showToast(apiMessage, 'error');
    } finally {
      setPublishing(false);
    }
  }

  async function handleUnpublish() {
    if (!entity) return;
    try {
      setPublishing(true);
      if (entity.type === 'agency') {
        await unpublishMyAgency();
      } else {
        await unpublishMyComplex();
      }
      showToast('Səhifəniz deaktiv edildi', 'success');
      await loadData();
    } catch (err: any) {
      showToast(err.message || 'Deaktiv etmək mümkün olmadı', 'error');
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <Card className="p-4 md:p-8">
        <div className="space-y-4">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </Card>
    );
  }

  const pendingApplication = applications.find(a => a.status === 'pending');
  const approvedApplication = applications.find(a => a.status === 'approved');
  const entityStatus: EntityStatus = (entity?.entityStatus as EntityStatus) || 'active';

  // User has an entity (agency or complex)
  if (entity) {
    const typeName = entity.type === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi';
    const canPublish = entityStatus === 'pending_review' || entityStatus === 'inactive';
    const canUnpublish = entityStatus === 'active';
    const isSuspended = entityStatus === 'suspended';

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm p-4 md:p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${
                entityStatus === 'active' ? 'bg-green-100' :
                entityStatus === 'pending_review' ? 'bg-blue-100' :
                entityStatus === 'draft' ? 'bg-amber-100' : 'bg-gray-100'
              }`}>
                <svg className={`w-6 h-6 ${
                  entityStatus === 'active' ? 'text-green-600' :
                  entityStatus === 'pending_review' ? 'text-blue-600' :
                  entityStatus === 'draft' ? 'text-amber-600' : 'text-gray-600'
                }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {entityStatus === 'draft' ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  ) : entity.type === 'agency' ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  )}
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{entity.name}</h2>
                <p className="text-sm text-gray-600">{typeName}</p>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${ENTITY_STATUS_COLORS[entityStatus]}`}>
              {ENTITY_STATUS_LABELS[entityStatus]}
            </span>
          </div>

          {entityStatus === 'draft' && (
            <Alert variant="warning" className="mb-6">
              <p className="font-medium mb-1">Səhifəniz hazırlanır</p>
              <p className="text-sm">
                Müraciətiniz təsdiqləndi. Admin səhifənizi hazırlayır. Hazır olduqda burada görünəcək.
              </p>
            </Alert>
          )}

          {entityStatus === 'pending_review' && (
            <Alert variant="info" className="mb-6">
              <p className="font-medium mb-1">Səhifəniz hazırdır!</p>
              <p className="text-sm mb-2">
                Admin tərəfindən yaradılmış səhifənizi nəzərdən keçirin. Hər şey qaydasındadırsa, &ldquo;Dərc et&rdquo; düyməsinə basın.
              </p>
              <Link
                href={entity.type === 'agency' ? `/agencies/${entity.id}` : `/complexes/${entity.id}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Səhifəni önizlə
              </Link>
            </Alert>
          )}

          {isSuspended && (
            <Alert variant="error" className="mb-6">
              <p className="font-medium mb-1">Səhifəniz dayandırılıb</p>
              <p className="text-sm">
                Səhifəniz admin tərəfindən dayandırılıb. Əlavə məlumat üçün dəstək xidməti ilə əlaqə saxlayın.
              </p>
            </Alert>
          )}

          {publishError?.show && (
            <Alert variant="warning" className="mb-6">
              <p className="text-sm mb-3">{publishError.messageAz}</p>
              <div className="flex flex-wrap gap-2">
                {publishError.hasTrialAvailable && (
                  <button
                    onClick={handleActivateTrialAndPublish}
                    disabled={publishing}
                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                  >
                    {publishing ? 'Gözləyin...' : 'Sınaq aktivləşdir'}
                  </button>
                )}
                <Link
                  href="/packages"
                  className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Paketlərə bax
                </Link>
                <button
                  onClick={() => setPublishError(null)}
                  className="px-4 py-2 text-gray-600 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Bağla
                </button>
              </div>
            </Alert>
          )}

          <div className="flex flex-wrap gap-3">
            {canPublish && (
              <Button
                variant="success"
                size="md"
                onClick={handlePublish}
                disabled={publishing}
                isLoading={publishing}
              >
                {publishing ? 'Gözləyin...' : 'Dərc et'}
              </Button>
            )}
            {canUnpublish && (
              <Button
                variant="secondary"
                size="md"
                onClick={handleUnpublish}
                disabled={publishing}
                isLoading={publishing}
              >
                {publishing ? 'Gözləyin...' : 'Deaktiv et'}
              </Button>
            )}
            <Link
              href="/packages"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              Paketlər
            </Link>
          </div>
        </div>

        {/* Package Info Section */}
        {dashboard?.package && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">
                {dashboard.package.status === 'active' ? 'Aktiv Paket' : 'Satın Alınmış Paket'}
              </h3>
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${PACKAGE_STATUS_COLORS[dashboard.package.status as PackageStatus] || PACKAGE_STATUS_COLORS.pending}`}>
                {PACKAGE_STATUS_LABELS[dashboard.package.status as PackageStatus] || dashboard.package.status}
              </span>
            </div>

            {/* Pending package info message */}
            {dashboard.package.status === 'pending' && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-yellow-800">Paket aktivləşməyi gözləyir</p>
                    <p className="text-xs text-yellow-700 mt-1">
                      Biznes səhifənizi dərc etdikdən sonra paket avtomatik aktivləşəcək və xidmət balansı hesabınıza əlavə olunacaq.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Paket</p>
                <p className="font-medium text-gray-900">{dashboard.package.name || dashboard.package.tier}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">
                  {dashboard.package.status === 'active' ? 'Qalan gün' : 'Müddət'}
                </p>
                <p className="font-medium text-gray-900">{dashboard.package.daysRemaining} gün</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Xidmət balansı</p>
                <p className="font-medium text-gray-900">
                  {dashboard.package.status === 'active'
                    ? `${Number(dashboard.serviceBalance || 0).toFixed(2)} ₼`
                    : `${Number(dashboard.package.serviceBalanceInitial || 0).toFixed(2)} ₼ (gözləyir)`
                  }
                </p>
              </div>
              {(dashboard.listingBalance || dashboard.package.listingBalanceInitial) && (
                <div>
                  <p className="text-xs text-gray-500">Elan kvotası</p>
                  <p className="font-medium text-gray-900">
                    {dashboard.package.status === 'active' && dashboard.listingBalance
                      ? `${dashboard.listingBalance.remaining} / ${dashboard.listingBalance.quota}`
                      : `${dashboard.package.listingBalanceInitial || 0} (gözləyir)`
                    }
                  </p>
                </div>
              )}
            </div>

            {/* Price and discount info */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex flex-wrap gap-4 text-sm">
                {dashboard.package.price && (
                  <div>
                    <span className="text-gray-500">Qiymət: </span>
                    <span className="font-medium text-gray-900">{Number(dashboard.package.price).toFixed(2)} ₼</span>
                  </div>
                )}
                {dashboard.package.discountPercent > 0 && (
                  <div className="px-2 py-0.5 bg-green-100 text-green-700 rounded">
                    Xidmət endirimi: {dashboard.package.discountPercent}%
                  </div>
                )}
                {dashboard.package.startDate && (
                  <div>
                    <span className="text-gray-500">Başlama: </span>
                    <span className="font-medium text-gray-900">
                      {new Date(dashboard.package.startDate).toLocaleDateString('az-AZ')}
                    </span>
                  </div>
                )}
                {dashboard.package.endDate && (
                  <div>
                    <span className="text-gray-500">Bitmə: </span>
                    <span className="font-medium text-gray-900">
                      {new Date(dashboard.package.endDate).toLocaleDateString('az-AZ')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Package Tier Comparison - Show savings and volume discounts */}
        {entity && availablePackages.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Paket Müqayisəsi</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-medium text-gray-600">Paket</th>
                    <th className="text-right py-2 px-3 font-medium text-gray-600">Qiymət</th>
                    <th className="text-right py-2 px-3 font-medium text-gray-600">Xidmət balansı</th>
                    <th className="text-right py-2 px-3 font-medium text-gray-600">Endirim</th>
                    <th className="text-right py-2 px-3 font-medium text-gray-600">Qənaət</th>
                  </tr>
                </thead>
                <tbody>
                  {availablePackages
                    .filter(pkg => {
                      const pkgType = (pkg as any).type;
                      return pkgType === (entity.type === 'agency' ? 'agency' : 'residential_complex');
                    })
                    .sort((a, b) => Number(a.price) - Number(b.price))
                    .map((pkg, index) => {
                      const isCurrentPackage = dashboard?.package?.tier === pkg.tier;
                      const basePrice = Number(pkg.price);
                      const serviceBalance = Number((pkg as any).serviceBalance || 0);
                      const savings = serviceBalance > 0 ? ((serviceBalance / basePrice) * 100).toFixed(0) : '0';

                      return (
                        <tr
                          key={pkg.id}
                          className={`border-b border-gray-100 ${isCurrentPackage ? 'bg-blue-50' : ''}`}
                        >
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-gray-900">
                                {(pkg as any).nameAz || pkg.name || pkg.tier}
                              </span>
                              {isCurrentPackage && (
                                <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">
                                  Cari
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-medium text-gray-900">
                            {basePrice.toFixed(2)} ₼
                          </td>
                          <td className="py-3 px-3 text-right text-gray-700">
                            {serviceBalance.toFixed(2)} ₼
                          </td>
                          <td className="py-3 px-3 text-right">
                            {pkg.discountPercent > 0 ? (
                              <span className="text-green-600 font-medium">{pkg.discountPercent}%</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            {Number(savings) > 0 ? (
                              <span className="text-green-600 font-medium">~{savings}%</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500 mt-3">
              * Daha böyük paketlər daha çox xidmət balansı və endirim təklif edir
            </p>
            {!dashboard?.package && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                  Paket al
                </Link>
              </div>
            )}
          </div>
        )}

        {/* No package - show buy button */}
        {!dashboard?.package && entity && !availablePackages.length && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">Paketlər</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Paket alaraq xidmət balansı və digər üstünlüklərdən yararlana bilərsiniz.
                </p>
              </div>
              <Link
                href="/packages"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                Paket al
              </Link>
            </div>
          </div>
        )}

        {entityStatus === 'active' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="font-semibold text-gray-900 mb-3">Səhifəniz haqqında</h3>
            <p className="text-gray-600 text-sm">
              Səhifəniz aktiv vəziyyətdədir və saytda görünür.
              {entity.type === 'agency' ? (
                <> Elanlarınızda &ldquo;Agentlik&rdquo; nişanı görünəcək.</>
              ) : (
                <> Komplekslə əlaqəli elanlarda &ldquo;Kompleks&rdquo; nişanı görünəcək.</>
              )}
            </p>
            <Link
              href={entity.type === 'agency' ? `/agencies/${entity.id}` : `/complexes/${entity.id}`}
              target="_blank"
              className="inline-flex items-center gap-1 mt-3 text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Səhifəni göstər
            </Link>
          </div>
        )}

        {/* Agency Member Management - only for agency owners */}
        {entity.type === 'agency' && ownedAgency && (entityStatus === 'active' || entityStatus === 'pending_review') && (
          <AgencyMemberManagement agencyId={entity.id} agencyName={entity.name} />
        )}
      </div>
    );
  }

  // User has a pending application
  if (pendingApplication) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-4 md:p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-yellow-100 rounded-lg">
            <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Müraciətiniz baxılır</h2>
            <p className="text-sm text-gray-600">Gözləmə müddəti: 1-3 iş günü</p>
          </div>
        </div>
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Şirkət adı:</span>
              <p className="font-medium text-gray-900">
                {pendingApplication.companyName || (pendingApplication.serviceType === 'individual_agent' ? 'Fərdi agent' : '—')}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Xidmət növü:</span>
              <p className="font-medium text-gray-900">
                {pendingApplication.serviceType === 'agency'
                  ? 'Agentlik'
                  : pendingApplication.serviceType === 'residential_complex'
                    ? 'Yaşayış Kompleksi'
                    : 'Fərdi agent'}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Əlaqə nömrəsi:</span>
              <p className="font-medium text-gray-900">{pendingApplication.mobileNumber}</p>
            </div>
            <div>
              <span className="text-gray-500">E-poçt:</span>
              <p className="font-medium text-gray-900">{pendingApplication.email}</p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-500">
          Müraciətiniz təsdiqləndikdən sonra biznes funksionallığı aktiv olacaq.
        </p>
      </div>
    );
  }

  // No application - show info and apply button
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 md:p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        Biznes səhifəsi yaradın
      </h2>
      <p className="text-gray-600 mb-6">
        Agentlik və ya Yaşayış Kompleksi səhifəsi yaradaraq biznesinizi böyüdün.
        Brendləşdirilmiş səhifə, xüsusi nişanlar, paketlər və daha çoxu.
      </p>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <h3 className="font-semibold text-gray-900">Yaşayış Kompleksi</h3>
          </div>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Brendləşdirilmiş səhifə</li>
            <li>• &ldquo;Kompleks&rdquo; nişanı elanlarda</li>
            <li>• Paketlər və xidmətlər</li>
          </ul>
        </div>

        <div className="p-4 bg-green-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <h3 className="font-semibold text-gray-900">Agentlik</h3>
          </div>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Brendləşdirilmiş səhifə</li>
            <li>• &ldquo;Agentlik&rdquo; nişanı elanlarda</li>
            <li>• Elan balansı və kvotası</li>
          </ul>
        </div>
      </div>

      <Link
        href="/business/apply"
        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Biznes üçün müraciət et
      </Link>
    </div>
  );
}
