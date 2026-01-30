'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getMyBusinessApplications,
  getBusinessDashboard,
  publishMyAgency,
  publishMyComplex,
  unpublishMyAgency,
  unpublishMyComplex,
  getPersonalAccountTransactions,
  getPackages,
  type BusinessApplication,
  type PersonalAccountTransaction,
} from '@/shared/libs/api';
import { useToast } from '@/shared/contexts/ToastContext';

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

const ENTITY_STATUS_LABELS: Record<EntityStatus, string> = {
  draft: 'Hazırlanır',
  pending_review: 'Nəzərdən keçirilməyi gözləyir',
  active: 'Aktiv',
  inactive: 'Deaktiv',
  suspended: 'Dayandırılıb',
};

const ENTITY_STATUS_COLORS: Record<EntityStatus, string> = {
  draft: 'bg-gray-100 text-gray-800',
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
  const [transactions, setTransactions] = useState<PersonalAccountTransaction[]>([]);
  const [availablePackages, setAvailablePackages] = useState<PackageTierInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [showTransactions, setShowTransactions] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [appsData, dashboardData, transactionsData, packagesData] = await Promise.all([
        getMyBusinessApplications(),
        getBusinessDashboard().catch(() => null),
        getPersonalAccountTransactions({ limit: 10 }).catch(() => ({ transactions: [], total: 0 })),
        getPackages().catch(() => []),
      ]);
      setApplications(appsData);
      setDashboard(dashboardData as DashboardData);
      setTransactions(transactionsData.transactions);
      setAvailablePackages(packagesData as unknown as PackageTierInfo[]);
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
      showToast(err.message || 'Dərc etmək mümkün olmadı', 'error');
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
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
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
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-lg ${entityStatus === 'active' ? 'bg-green-100' : entityStatus === 'pending_review' ? 'bg-blue-100' : 'bg-gray-100'}`}>
                <svg className={`w-6 h-6 ${entityStatus === 'active' ? 'text-green-600' : entityStatus === 'pending_review' ? 'text-blue-600' : 'text-gray-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {entity.type === 'agency' ? (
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

          {entityStatus === 'pending_review' && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="font-medium text-blue-800">Səhifəniz hazırdır!</p>
                  <p className="text-sm text-blue-700 mt-1">
                    Admin tərəfindən yaradılmış səhifənizi nəzərdən keçirin. Hər şey qaydasındadırsa, "Dərc et" düyməsinə basın.
                  </p>
                  <Link
                    href={entity.type === 'agency' ? `/agencies/${entity.id}` : `/complexes/${entity.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 mt-2 text-sm text-blue-700 hover:text-blue-900 font-medium"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    Səhifəni önizlə
                  </Link>
                </div>
              </div>
            </div>
          )}

          {isSuspended && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-red-600 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <p className="font-medium text-red-800">Səhifəniz dayandırılıb</p>
                  <p className="text-sm text-red-700 mt-1">
                    Səhifəniz admin tərəfindən dayandırılıb. Əlavə məlumat üçün dəstək xidməti ilə əlaqə saxlayın.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {canPublish && (
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {publishing ? 'Gözləyin...' : 'Dərc et'}
              </button>
            )}
            {canUnpublish && (
              <button
                onClick={handleUnpublish}
                disabled={publishing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                {publishing ? 'Gözləyin...' : 'Deaktiv et'}
              </button>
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
                    ? `${dashboard.serviceBalance?.toFixed(2) || '0.00'} ₼`
                    : `${dashboard.package.serviceBalanceInitial?.toFixed(2) || '0.00'} ₼ (gözləyir)`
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

        {/* Transaction History */}
        {entity && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Əməliyyat Tarixçəsi</h3>
              <button
                onClick={() => setShowTransactions(!showTransactions)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showTransactions ? 'Gizlət' : 'Göstər'}
              </button>
            </div>

            {showTransactions && (
              <>
                {transactions.length > 0 ? (
                  <div className="space-y-3">
                    {transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${
                            tx.type === 'top_up' ? 'bg-green-100' :
                            tx.type === 'purchase' ? 'bg-blue-100' : 'bg-gray-100'
                          }`}>
                            <svg className={`w-4 h-4 ${
                              tx.type === 'top_up' ? 'text-green-600' :
                              tx.type === 'purchase' ? 'text-blue-600' : 'text-gray-600'
                            }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              {tx.type === 'top_up' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              ) : tx.type === 'purchase' ? (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                              ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
                              )}
                            </svg>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {tx.type === 'top_up' ? 'Balans artırma' :
                               tx.type === 'purchase' ? 'Alış' : 'Geri qaytarma'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(tx.createdAt).toLocaleDateString('az-AZ', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            {tx.description && (
                              <p className="text-xs text-gray-500 mt-0.5">{tx.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-medium ${
                            tx.type === 'top_up' || tx.type === 'refund' ? 'text-green-600' : 'text-gray-900'
                          }`}>
                            {tx.type === 'top_up' || tx.type === 'refund' ? '+' : '-'}
                            {Number(tx.amount).toFixed(2)} ₼
                          </p>
                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                            tx.status === 'completed' ? 'bg-green-100 text-green-700' :
                            tx.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {tx.status === 'completed' ? 'Tamamlandı' :
                             tx.status === 'pending' ? 'Gözləyir' : 'Ləğv edildi'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    Hələ əməliyyat yoxdur
                  </p>
                )}
              </>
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
                <> Elanlarınızda "Agentlik" nişanı görünəcək.</>
              ) : (
                <> Komplekslə əlaqəli elanlarda "Kompleks" nişanı görünəcək.</>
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
      </div>
    );
  }

  // User has a pending application
  if (pendingApplication) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8">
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
              <p className="font-medium text-gray-900">{pendingApplication.companyName}</p>
            </div>
            <div>
              <span className="text-gray-500">Xidmət növü:</span>
              <p className="font-medium text-gray-900">
                {pendingApplication.serviceType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi'}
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
    <div className="bg-white rounded-lg shadow-sm p-8">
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
            <li>• "Kompleks" nişanı elanlarda</li>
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
            <li>• "Agentlik" nişanı elanlarda</li>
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
