'use client';

import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '@/lib/apartments-shared';
import { checkListingPaymentStatus, activateTrial, type ListingPaymentCheck, REFRESH_BALANCE_EVENT } from '@/shared/libs/api';
import { Card } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';

const CheckIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const GiftIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
  </svg>
);

interface FreeTrialCardProps {
  entityType?: 'agency' | 'residential_complex' | 'individual_agent';
  entityId?: string;
}

export function FreeTrialCard({ entityType, entityId }: FreeTrialCardProps = {}) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<ListingPaymentCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);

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
      console.error('Failed to load trial status:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="relative border-2 border-gray-200 animate-pulse h-full flex flex-col">
        <div className="p-5 flex flex-col h-full">
          <div className="h-6 w-24 bg-gray-200 rounded mb-4"></div>
          <div className="h-8 w-20 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-2">
            <div className="h-4 w-full bg-gray-100 rounded"></div>
            <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
          </div>
          <div className="mt-auto pt-4 h-10"></div>
          <div className="mt-3 h-10"></div>
        </div>
      </Card>
    );
  }

  // Check if user is on trial or individual agent package
  const isTrial = status?.reason === 'trial';
  const isIndividualAgent = status?.reason === 'individual_agent_package';
  const isBlocked = status?.reason === 'blocked';

  // Trial/package data from API
  const trialRemaining = isIndividualAgent ? (status?.individualAgentListingQuota ?? 0) : (status?.trialRemaining || 0);
  const trialQuota = isIndividualAgent ? 20 : (status?.trialQuota || 15); // Default: 15 for agency, 20 for individual agent
  const usedListings = trialQuota - trialRemaining;
  const usagePercent = trialQuota > 0 ? Math.round((usedListings / trialQuota) * 100) : 0;

  const daysRemaining = isIndividualAgent ? null : (status?.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(status.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 10); // Default trial duration is 10 days

  // Trial features - what's included in the free trial
  const trialFeatures = [
    { text: 'Biznes səhifəsi 10 gün pulsuz', included: true },
    { text: `${trialQuota} pulsuz elan yerləşdirmə`, included: true },
    { text: 'Bütün kateqoriyalara giriş', included: true },
    { text: 'Əsas statistika və analitika', included: true },
    { text: 'Müştəri dəstəyi', included: true },
    { text: 'Premium promosiyalar', included: false },
    { text: 'Prioritet dəstək', included: false },
    { text: 'Genişləndirilmiş analitika', included: false },
  ];

  return (
    <Card
        className={`relative border-2 transition-all h-full flex flex-col ${
        (isTrial || isIndividualAgent)
          ? 'border-indigo-400 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-md'
          : 'border-gray-300 bg-gray-50'
      }`}
    >

      <div className="p-5 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-lg ${isTrial ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'}`}>
              <GiftIcon />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Pulsuz Sınaq</h3>
          </div>
        </div>

        {/* Price */}
        <div className="mb-4">
          <div className="text-2xl font-bold text-gray-900 mb-1">
            0 ₼
          </div>
          <div className="text-xs text-gray-600">
            10 günlük sınaq müddəti
          </div>
        </div>

        {/* Trial/package Progress - show if on trial or individual agent */}
        {(isTrial || isIndividualAgent) && (
          <div className="mb-3 p-3 bg-white/60 rounded-lg border border-indigo-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-gray-700 font-medium">Elan istifadəsi</span>
              <span className="font-semibold text-indigo-600">{usedListings}/{trialQuota}</span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePercent >= 80 ? 'bg-amber-500' : 'bg-indigo-500'
                }`}
                style={{ width: `${Math.min(usagePercent, 100)}%` }}
              />
            </div>

            <div className="mt-3 pt-3 border-t border-indigo-100 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-600">Qalan elan:</span>
                <span className="font-semibold text-indigo-600">{trialRemaining} elan</span>
              </div>
              {daysRemaining != null && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">Qalan gün:</span>
                  <span className="font-semibold text-indigo-600">{daysRemaining} gün</span>
                </div>
              )}
              {status?.trialEndsAt && !isIndividualAgent && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-600">Bitmə tarixi:</span>
                  <span className="font-medium text-gray-700">
                    {new Date(status.trialEndsAt).toLocaleDateString('az-AZ', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Features */}
        <div className="mb-3">
          <h4 className="text-xs font-semibold text-gray-900 mb-2">Sınaq planına daxildir:</h4>
          <ul className="space-y-1.5">
            {trialFeatures.map((feature, index) => (
              <li
                key={index}
                className={`text-xs flex items-start ${
                  feature.included ? 'text-gray-700' : 'text-gray-400'
                }`}
              >
                <span className={`mr-2 mt-0.5 flex-shrink-0 ${
                  feature.included ? 'text-green-500' : 'text-gray-300'
                }`}>
                  {feature.included ? <CheckIcon /> : <XIcon />}
                </span>
                <span>{feature.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Status indicator */}
        <div className={`mt-auto h-10 flex items-center justify-center rounded-lg text-sm font-medium ${
          (isTrial || isIndividualAgent)
            ? 'bg-indigo-100 text-indigo-700'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {(isTrial || isIndividualAgent) ? 'Aktivdir' : 'Aktiv deyil'}
        </div>

        {!isTrial && !isIndividualAgent && (
          <div className="mt-3">
            {isBlocked ? (
              <div className="text-xs text-red-600 text-center">
                {status?.blockedReasonAz || 'Pulsuz sınaq hazırda mövcud deyil'}
              </div>
            ) : entityType && entityId ? (
              <button
                onClick={async () => {
                  try {
                    setActivating(true);
                    await activateTrial(entityType, entityId);
                    showToast('Sınaq paketi uğurla aktivləşdirildi!', 'success');
                    await loadStatus();
                    window.dispatchEvent(new Event(REFRESH_BALANCE_EVENT));
                  } catch (err: unknown) {
                    showToast(getApiErrorMessage(err, 'Sınaq aktivləşdirilə bilmədi'), 'error');
                  } finally {
                    setActivating(false);
                  }
                }}
                disabled={activating}
                className="w-full py-2 px-4 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {activating ? 'Gözləyin...' : 'Sınaq paketini aktivləşdir'}
              </button>
            ) : (
              <div className="text-xs text-gray-500 text-center">
                Pulsuz sınaq — heç bir ödəniş və ya kart məlumatı tələb olunmur
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
