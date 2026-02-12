'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/design-system';
import { checkListingPaymentStatus, type ListingPaymentCheck, REFRESH_BALANCE_EVENT } from '@/shared/libs/api';

interface CurrentPlanCardProps {
  onUpgrade?: () => void;
}

export function CurrentPlanCard({ onUpgrade }: CurrentPlanCardProps) {
  const [status, setStatus] = useState<ListingPaymentCheck | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();
  }, []);

  useEffect(() => {
    const handler = () => loadStatus();
    window.addEventListener(REFRESH_BALANCE_EVENT, handler);
    return () => window.removeEventListener(REFRESH_BALANCE_EVENT, handler);
  }, []);

  const loadStatus = async () => {
    try {
      const data = await checkListingPaymentStatus();
      setStatus(data);
    } catch (err) {
      console.error('Failed to load plan status:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border-2 border-gray-200 p-6 animate-pulse">
        <div className="h-6 w-32 bg-gray-200 rounded mb-4"></div>
        <div className="h-4 w-48 bg-gray-100 rounded mb-2"></div>
        <div className="h-4 w-36 bg-gray-100 rounded"></div>
      </div>
    );
  }

  if (!status) return null;

  // Trial Plan
  if (status.reason === 'trial') {
    const trialRemaining = status.trialRemaining || 0;
    const trialQuota = status.trialQuota || 15;
    const usedListings = trialQuota - trialRemaining;
    const usagePercent = Math.round((usedListings / trialQuota) * 100);

    const daysRemaining = status.trialEndsAt
      ? Math.max(0, Math.ceil((new Date(status.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
      : 0;

    const isExpiringSoon = daysRemaining <= 3 || usagePercent >= 80;

    return (
      <div className={`relative overflow-hidden rounded-xl border-2 ${
        isExpiringSoon ? 'border-amber-400 bg-amber-50' : 'border-indigo-400 bg-indigo-50'
      }`}>
        {/* Current Plan Badge */}
        <div className={`absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white rounded-bl-lg ${
          isExpiringSoon ? 'bg-amber-500' : 'bg-indigo-500'
        }`}>
          Hazırkı Plan
        </div>

        <div className="p-6">
          {/* Header */}
          <div className="flex items-start gap-4 mb-6">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl ${
              isExpiringSoon ? 'bg-amber-100' : 'bg-indigo-100'
            }`}>
              🎁
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900">Pulsuz Sınaq</h3>
              <p className={`text-sm ${isExpiringSoon ? 'text-amber-700' : 'text-indigo-700'}`}>
                {isExpiringSoon ? 'Tezliklə bitir!' : 'Sınaq planı aktivdir'}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white/80 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-gray-900">{daysRemaining}</div>
              <div className="text-sm text-gray-600">Gün qaldı</div>
            </div>
            <div className="bg-white/80 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-gray-900">{trialRemaining}</div>
              <div className="text-sm text-gray-600">Elan qaldı</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Elan istifadəsi</span>
              <span className="font-medium">{usedListings} / {trialQuota}</span>
            </div>
            <div className="h-2.5 bg-white/50 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePercent >= 80 ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          {/* Trial End Date */}
          {status.trialEndsAt && (
            <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 p-3 bg-white/60 rounded-lg">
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

          {/* Features */}
          <div className="border-t border-gray-200/50 pt-4 mb-4">
            <p className="text-sm font-medium text-gray-700 mb-3">Sınaq planına daxildir:</p>
            <ul className="space-y-2">
              {[
                `${trialQuota} pulsuz elan yerləşdirmə`,
                'Bütün kateqoriyalara giriş',
                'Əsas statistika',
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
                  <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </li>
              ))}
              {[
                'Premium promosiyalar',
                'Prioritet dəstək',
                'Genişləndirilmiş analitika',
              ].map((feature, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-gray-400">
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          {/* Upgrade CTA */}
          {onUpgrade && (
            <Button
              variant="primary"
              className="w-full"
              onClick={onUpgrade}
            >
              Premium paketə yüksəlt
            </Button>
          )}
        </div>
      </div>
    );
  }

  // Free Listing (individual users)
  if (status.reason === 'free_listing') {
    return (
      <div className="relative overflow-hidden rounded-xl border-2 border-green-400 bg-green-50">
        <div className="absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white bg-green-500 rounded-bl-lg">
          Hazırkı Plan
        </div>

        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center text-2xl">
              ✓
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900">Pulsuz Elan</h3>
              <p className="text-sm text-green-700">Pulsuz elan hüququ mövcuddur</p>
            </div>
          </div>

          <div className="bg-white/80 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-700">
              Növbəti elanınızı pulsuz yerləşdirə bilərsiniz.
            </p>
            {status.freeListingExpiresAt && (
              <p className="text-xs text-gray-500 mt-2">
                İstifadə etdikdən sonra növbəti pulsuz elan:{' '}
                {new Date(status.freeListingExpiresAt).toLocaleDateString('az-AZ')}
              </p>
            )}
          </div>

          <ul className="space-y-2 mb-4">
            <li className="flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Hər 30 gündə 1 pulsuz elan
            </li>
          </ul>
        </div>
      </div>
    );
  }

  // Individual Agent Package
  if (status.reason === 'individual_agent_package') {
    const remaining = status.individualAgentListingQuota ?? 0;
    const quota = 20; // Default individual agent package quota
    const used = quota - remaining;
    return (
      <div className="relative overflow-hidden rounded-xl border-2 border-green-400 bg-green-50">
        <div className="absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white bg-green-500 rounded-bl-lg">
          Fərdi Agent Paketi
        </div>

        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-green-100 flex items-center justify-center text-2xl">
              💼
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900">Fərdi Agent Paketi</h3>
              <p className="text-sm text-green-700">Aktiv paket mövcuddur</p>
            </div>
          </div>

          <div className="bg-white/80 rounded-lg p-4 text-center mb-4">
            <div className="text-3xl font-bold text-gray-900">{remaining}</div>
            <div className="text-sm text-gray-600">Elan qalıb</div>
            <p className="text-xs text-gray-500 mt-2">{used} / {quota} elan istifadə olunub</p>
          </div>
        </div>
      </div>
    );
  }

  // Agency Package
  if (status.reason === 'agency_package') {
    return (
      <div className="relative overflow-hidden rounded-xl border-2 border-blue-400 bg-blue-50">
        <div className="absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white bg-blue-500 rounded-bl-lg">
          Aktiv Paket
        </div>

        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center text-2xl">
              💼
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900">Agentlik Paketi</h3>
              <p className="text-sm text-blue-700">Aktiv paket mövcuddur</p>
            </div>
          </div>

          <div className="bg-white/80 rounded-lg p-4 text-center mb-4">
            <div className="text-3xl font-bold text-gray-900">{status.agencyListingQuota || 0}</div>
            <div className="text-sm text-gray-600">Elan qalıb</div>
          </div>
        </div>
      </div>
    );
  }

  // Payment Required / No Plan
  if (status.reason === 'payment_required' || status.reason === 'blocked') {
    return (
      <div className="relative overflow-hidden rounded-xl border-2 border-gray-300 bg-gray-50">
        <div className="absolute top-0 right-0 px-3 py-1 text-xs font-bold text-white bg-gray-500 rounded-bl-lg">
          Plan yoxdur
        </div>

        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center text-2xl">
              📦
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-900">Aktiv Plan Yoxdur</h3>
              <p className="text-sm text-gray-600">
                {status.reason === 'blocked'
                  ? (status.blockedReasonAz || 'Paket tələb olunur')
                  : 'Elan yerləşdirmək üçün paket seçin'}
              </p>
            </div>
          </div>

          {status.reason === 'payment_required' && status.price && (
            <div className="bg-white/80 rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-700">
                Tək elan qiyməti: <span className="font-bold">{status.price} AZN</span>
              </p>
              {status.currentBalance !== undefined && (
                <p className="text-xs text-gray-500 mt-1">
                  Hazırkı balans: {status.currentBalance.toFixed(2)} AZN
                </p>
              )}
            </div>
          )}

          {onUpgrade && (
            <Button
              variant="primary"
              className="w-full"
              onClick={onUpgrade}
            >
              Paket seçin
            </Button>
          )}
        </div>
      </div>
    );
  }

  return null;
}
