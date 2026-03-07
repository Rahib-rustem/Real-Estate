import { useState, useEffect, useCallback } from 'react';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { Card, CardContent } from '../../../shared/components';

interface ServiceQuota {
  used: number;
  limit: number;
  unit: string;
  period: string;
}

interface ServiceStatus {
  name: string;
  displayName: string;
  category: 'payment' | 'sms' | 'email' | 'moderation' | 'monitoring';
  status: 'online' | 'offline' | 'not_configured';
  responseTimeMs?: number;
  error?: string;
  quota?: ServiceQuota;
  details?: Record<string, string | number>;
  website: string;
  dashboardUrl: string;
  description: string;
  plan: string;
  monthlyCost: string;
  billingCycle: string;
  pricingTier: 'free' | 'freemium' | 'paid';
  isActiveProvider: boolean;
  contractStartDate?: string;
  nextPaymentDate?: string;
  apiKeyExpiry?: string;
  usageLimits?: string;
  notes?: string;
}

interface PaidServicesResponse {
  services: ServiceStatus[];
  checkedAt: string;
}

const STATUS_COLORS = {
  online: {
    dot: 'bg-green-500',
    bg: 'bg-green-50 border-green-200',
    text: 'text-green-700',
  },
  offline: {
    dot: 'bg-red-500',
    bg: 'bg-red-50 border-red-200',
    text: 'text-red-700',
  },
  not_configured: {
    dot: 'bg-gray-400',
    bg: 'bg-gray-50 border-gray-200',
    text: 'text-gray-500',
  },
};

const PRICING_TIER_COLORS = {
  free: 'bg-green-100 text-green-700',
  freemium: 'bg-amber-100 text-amber-700',
  paid: 'bg-red-100 text-red-700',
};

export function PaidServicesView() {
  const { t } = useI18n();
  const [data, setData] = useState<PaidServicesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchServices = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/v1/admin/paid-services', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      setData(result);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
    const interval = setInterval(() => fetchServices(), 60_000);
    return () => clearInterval(interval);
  }, [fetchServices]);

  const getCategoryLabel = (category: string) => {
    const map: Record<string, string> = {
      payment: t('paidServices.payment'),
      sms: t('paidServices.sms'),
      email: t('paidServices.email'),
      moderation: t('paidServices.moderation'),
      monitoring: t('paidServices.monitoring'),
    };
    return map[category] || category;
  };

  const getCategoryColor = (category: string) => {
    const map: Record<string, string> = {
      payment: 'bg-blue-100 text-blue-700',
      sms: 'bg-purple-100 text-purple-700',
      email: 'bg-amber-100 text-amber-700',
      moderation: 'bg-teal-100 text-teal-700',
      monitoring: 'bg-indigo-100 text-indigo-700',
    };
    return map[category] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      online: t('paidServices.online'),
      offline: t('paidServices.offline'),
      not_configured: t('paidServices.notConfigured'),
    };
    return map[status] || status;
  };

  const getBillingCycleLabel = (cycle: string) => {
    const map: Record<string, string> = {
      monthly: t('paidServices.monthly'),
      annual: t('paidServices.annual'),
      'pay-as-you-go': t('paidServices.payAsYouGo'),
      'per-transaction': t('paidServices.perTransaction'),
    };
    return map[cycle] || cycle;
  };

  const getPricingTierLabel = (tier: string) => {
    const map: Record<string, string> = {
      free: t('paidServices.free'),
      freemium: t('paidServices.freemium'),
      paid: t('paidServices.paidTier'),
    };
    return map[tier] || tier;
  };

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
            <div className="h-4 w-72 bg-gray-100 rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('paidServices.title')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('paidServices.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {data?.checkedAt && (
            <span className="text-xs text-gray-400">
              {t('paidServices.lastChecked')}:{' '}
              {new Date(data.checkedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => fetchServices(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <svg
              className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {refreshing ? t('paidServices.refreshing') : t('paidServices.refresh')}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
          {t('paidServices.error')}: {error}
        </div>
      )}

      {/* Service Cards */}
      {data && data.services.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.services.map((service) => {
            const colors = STATUS_COLORS[service.status];
            const pricingColor = PRICING_TIER_COLORS[service.pricingTier] || PRICING_TIER_COLORS.paid;
            return (
              <Card
                key={service.name}
                className={`border ${colors.bg} transition-all duration-200 hover:shadow-md ${
                  !service.isActiveProvider ? 'opacity-60' : ''
                }`}
                padding="none"
              >
                <CardContent className="p-5">
                  {/* Top row: name + status */}
                  <div className="flex items-start justify-between mb-1">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {service.displayName}
                        </h3>
                        {!service.isActiveProvider && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 uppercase tracking-wide">
                            {t('paidServices.alternative')}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <span
                          className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${getCategoryColor(
                            service.category,
                          )}`}
                        >
                          {getCategoryLabel(service.category)}
                        </span>
                        <span
                          className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${pricingColor}`}
                        >
                          {getPricingTierLabel(service.pricingTier)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-2 shrink-0">
                      <span className="relative flex h-3 w-3">
                        {service.status === 'online' && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                        )}
                        <span
                          className={`relative inline-flex rounded-full h-3 w-3 ${colors.dot}`}
                        />
                      </span>
                      <span className={`text-sm font-medium ${colors.text}`}>
                        {getStatusLabel(service.status)}
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  {service.description && (
                    <p className="text-xs text-gray-500 mt-2 mb-3">
                      {service.description}
                    </p>
                  )}

                  {/* Detail rows */}
                  <div className="space-y-1.5 text-xs">
                    {service.plan && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.plan')}</span>
                        <span className="font-medium text-gray-700">{service.plan}</span>
                      </div>
                    )}
                    {service.monthlyCost && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.monthlyCost')}</span>
                        <span className="font-medium text-gray-700">{service.monthlyCost}</span>
                      </div>
                    )}
                    {service.billingCycle && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.billingCycle')}</span>
                        <span className="font-medium text-gray-700">
                          {getBillingCycleLabel(service.billingCycle)}
                        </span>
                      </div>
                    )}
                    {service.usageLimits && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.usageLimits')}</span>
                        <span className="font-medium text-gray-700">{service.usageLimits}</span>
                      </div>
                    )}
                    {service.contractStartDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.contractStart')}</span>
                        <span className="font-medium text-gray-700">
                          {new Date(service.contractStartDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {service.nextPaymentDate && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.nextPayment')}</span>
                        <span className="font-medium text-gray-700">
                          {new Date(service.nextPaymentDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {service.apiKeyExpiry && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.apiKeyExpiry')}</span>
                        <span className="font-medium text-gray-700">{service.apiKeyExpiry}</span>
                      </div>
                    )}
                    {service.responseTimeMs !== undefined && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">{t('paidServices.responseTime')}</span>
                        <span className="font-medium text-gray-700">{service.responseTimeMs}ms</span>
                      </div>
                    )}
                  </div>

                  {/* Error message */}
                  {service.error && (
                    <div className="text-xs text-red-600 bg-red-50 rounded-md px-2 py-1.5 mt-3 break-words">
                      {service.error}
                    </div>
                  )}

                  {/* Quota bar */}
                  {service.quota && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                        <span>{t('paidServices.quota')}</span>
                        <span>
                          {service.quota.used} / {service.quota.limit}{' '}
                          {service.quota.unit}
                          {service.quota.period !== 'balance' &&
                            ` (${service.quota.period})`}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            service.quota.limit > 0 &&
                            service.quota.used / service.quota.limit > 0.9
                              ? 'bg-red-500'
                              : service.quota.limit > 0 &&
                                  service.quota.used / service.quota.limit > 0.7
                                ? 'bg-amber-500'
                                : 'bg-green-500'
                          }`}
                          style={{
                            width: `${
                              service.quota.limit > 0
                                ? Math.min(
                                    (service.quota.used / service.quota.limit) *
                                      100,
                                    100,
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {service.notes && (
                    <p className="text-xs text-gray-400 italic mt-3">
                      {service.notes}
                    </p>
                  )}

                  {/* Additional details */}
                  {service.details &&
                    Object.keys(service.details).length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200/60">
                        {Object.entries(service.details).map(([key, value]) => (
                          <div
                            key={key}
                            className="flex items-center justify-between text-xs text-gray-500 py-0.5"
                          >
                            <span className="capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                            <span className="font-medium text-gray-700">
                              {value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                  {/* External links */}
                  {(service.dashboardUrl || service.website) && (
                    <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-200/60">
                      {service.dashboardUrl && (
                        <a
                          href={service.dashboardUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          {t('paidServices.dashboard')}
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      )}
                      {service.website && (
                        <a
                          href={service.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          {t('paidServices.website')}
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </a>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          {t('paidServices.noServices')}
        </div>
      )}

      {/* Footer note */}
      <p className="text-xs text-gray-400 text-center">
        {t('paidServices.autoRefresh')}
      </p>
    </div>
  );
}
