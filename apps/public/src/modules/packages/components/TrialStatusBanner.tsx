'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/design-system';
import { checkListingPaymentStatus, type ListingPaymentCheck, REFRESH_BALANCE_EVENT } from '@/shared/libs/api';

interface TrialStatusBannerProps {
  variant?: 'banner' | 'card' | 'compact';
  showUpgradeButton?: boolean;
  className?: string;
}

export function TrialStatusBanner({
  variant = 'banner',
  showUpgradeButton = true,
  className = ''
}: TrialStatusBannerProps) {
  const [status, setStatus] = useState<ListingPaymentCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  useEffect(() => {
    const handler = () => loadStatus();
    window.addEventListener(REFRESH_BALANCE_EVENT, handler);
    return () => window.removeEventListener(REFRESH_BALANCE_EVENT, handler);
  }, []);

  // Refetch when user returns to tab (e.g. created listing in another tab)
  useEffect(() => {
    const handler = () => { if (document.visibilityState === 'visible') loadStatus(); };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, []);

  const loadStatus = async () => {
    try {
      const data = await checkListingPaymentStatus();
      setStatus(data);
    } catch (err) {
      console.error('Failed to load trial status:', err);
    } finally {
      setLoading(false);
    }
  };

  // Show for trial or individual_agent_package
  const isTrial = status?.reason === 'trial';
  const isIndividualAgent = status?.reason === 'individual_agent_package';
  if (loading || !status || (!isTrial && !isIndividualAgent) || dismissed) {
    return null;
  }

  const trialRemaining = isIndividualAgent ? (status.individualAgentListingQuota ?? 0) : (status.trialRemaining || 0);
  const trialQuota = isIndividualAgent ? 20 : (status.trialQuota || 15);
  const usedListings = trialQuota - trialRemaining;
  const usagePercent = Math.round((usedListings / trialQuota) * 100);

  // Calculate days remaining (only for trial, not individual agent package)
  const daysRemaining = isIndividualAgent ? null : (status.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(status.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0);

  // Determine urgency level
  const getUrgencyLevel = () => {
    if (isIndividualAgent) return usagePercent >= 90 ? 'critical' : usagePercent >= 70 ? 'warning' : 'normal';
    if ((daysRemaining ?? 0) <= 2 || usagePercent >= 90) return 'critical';
    if ((daysRemaining ?? 0) <= 5 || usagePercent >= 70) return 'warning';
    return 'normal';
  };

  const urgency = getUrgencyLevel();

  const urgencyStyles = {
    normal: {
      bg: 'bg-gradient-to-r from-indigo-500 to-purple-600',
      text: 'text-white',
      progressBg: 'bg-white/30',
      progressFill: 'bg-white',
    },
    warning: {
      bg: 'bg-gradient-to-r from-amber-500 to-orange-500',
      text: 'text-white',
      progressBg: 'bg-white/30',
      progressFill: 'bg-white',
    },
    critical: {
      bg: 'bg-gradient-to-r from-red-500 to-rose-600',
      text: 'text-white',
      progressBg: 'bg-white/30',
      progressFill: 'bg-white',
    },
  };

  const styles = urgencyStyles[urgency];

  // Banner variant - sticky top bar
  if (variant === 'banner') {
    return (
      <div className={`${styles.bg} ${styles.text} ${className}`}>
        <div className="max-w-7xl mx-auto px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Trial Info */}
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xl">{isIndividualAgent ? '💼' : '🎁'}</span>
                <span className="font-semibold whitespace-nowrap">
                  {isIndividualAgent ? 'Fərdi Agent Paketi' : 'Pulsuz Sınaq'}
                </span>
              </div>

              {/* Days & Usage */}
              <div className="hidden sm:flex items-center gap-4 text-sm">
                {daysRemaining != null && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-medium">{daysRemaining} gün qaldı</span>
                    </div>
                    <div className="h-4 w-px bg-white/30" />
                  </>
                )}
                <div className="flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <span>{usedListings}/{trialQuota} elan</span>
                </div>
              </div>

              {/* Progress bar - mobile */}
              <div className="flex-1 max-w-32 sm:hidden">
                <div className={`h-1.5 ${styles.progressBg} rounded-full overflow-hidden`}>
                  <div
                    className={`h-full ${styles.progressFill} rounded-full transition-all duration-500`}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {showUpgradeButton && (
                <Link href="/cabinet?tab=packages">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="bg-white text-gray-900 hover:bg-gray-100 font-medium shadow-sm"
                  >
                    Paketi al
                  </Button>
                </Link>
              )}
              <button
                onClick={() => setDismissed(true)}
                className="p-1 hover:bg-white/20 rounded transition-colors"
                aria-label="Bağla"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Card variant - for dashboard
  if (variant === 'card') {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden ${className}`}>
        {/* Header */}
        <div className={`${styles.bg} ${styles.text} px-5 py-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{isIndividualAgent ? '💼' : '🎁'}</span>
              <div>
                <h3 className="font-bold text-lg">{isIndividualAgent ? 'Fərdi Agent Paketi' : 'Pulsuz Sınaq Planı'}</h3>
                <p className="text-sm opacity-90">{isIndividualAgent ? 'Paketiniz aktivdir' : 'Sınaq müddətiniz aktivdir'}</p>
              </div>
            </div>
            {urgency === 'critical' && (
              <span className="px-2.5 py-1 bg-white/20 rounded-full text-xs font-medium animate-pulse">
                Tezliklə bitir!
              </span>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Stats Grid */}
          <div className={`grid gap-4 mb-5 ${daysRemaining != null ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {daysRemaining != null && (
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-3xl font-bold text-gray-900">{daysRemaining}</div>
                <div className="text-sm text-gray-500">Gün qaldı</div>
              </div>
            )}
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-3xl font-bold text-gray-900">{trialRemaining}</div>
              <div className="text-sm text-gray-500">Elan qaldı</div>
            </div>
          </div>

          {/* Usage Progress */}
          <div className="mb-5">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Elan istifadəsi</span>
              <span className="font-medium text-gray-900">{usedListings} / {trialQuota}</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  urgency === 'critical' ? 'bg-red-500' :
                  urgency === 'warning' ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          {/* Trial End Date */}
          {status.trialEndsAt && (
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-5 p-3 bg-gray-50 rounded-lg">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>
                Bitmə tarixi: {new Date(status.trialEndsAt).toLocaleDateString('az-AZ', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </span>
            </div>
          )}

          {/* Features included */}
          <div className="border-t border-gray-100 pt-4 mb-5">
            <p className="text-sm font-medium text-gray-700 mb-3">{isIndividualAgent ? 'Paketə daxildir:' : 'Sınaq planına daxildir:'}</p>
            <ul className="space-y-2">
              {[
                `${trialQuota} pulsuz elan yerləşdirmə`,
                'Bütün kateqoriyalara giriş',
                'Əsas statistika',
                'Müştəri dəstəyi',
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          {/* Upgrade CTA */}
          {showUpgradeButton && (
            <Link href="/cabinet?tab=packages" className="block">
              <Button variant="primary" className="w-full">
                Premium paketə keç
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Compact variant - for sidebar or small spaces
  return (
    <div className={`p-4 ${styles.bg} ${styles.text} rounded-lg ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span>{isIndividualAgent ? '💼' : '🎁'}</span>
          <span className="font-medium text-sm">{isIndividualAgent ? 'Paket' : 'Sınaq Planı'}</span>
        </div>
        {daysRemaining != null && <span className="text-xs opacity-90">{daysRemaining} gün</span>}
      </div>

      {/* Progress */}
      <div className={`h-1.5 ${styles.progressBg} rounded-full overflow-hidden mb-2`}>
        <div
          className={`h-full ${styles.progressFill} rounded-full`}
          style={{ width: `${usagePercent}%` }}
        />
      </div>

      <div className="flex justify-between text-xs opacity-90">
        <span>{trialRemaining} elan qaldı</span>
        <span>{usagePercent}%</span>
      </div>

      {showUpgradeButton && (
        <Link href="/cabinet?tab=packages" className="block mt-3">
          <Button variant="secondary" size="sm" className="w-full bg-white/20 hover:bg-white/30 border-0">
            Paketi al
          </Button>
        </Link>
      )}
    </div>
  );
}
