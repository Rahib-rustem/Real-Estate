'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/design-system';
import { getApiErrorMessage } from '@apartments/shared';
import {
  checkListingPaymentStatus,
  getListingPaymentStats,
  type ListingPaymentCheck,
  type ListingPaymentStats,
  REFRESH_BALANCE_EVENT,
} from '@/shared/libs/api';

interface ListingPaymentInfoProps {
  onAddBalance?: () => void;
}

export function ListingPaymentInfo({ onAddBalance }: ListingPaymentInfoProps) {
  const [paymentStatus, setPaymentStatus] = useState<ListingPaymentCheck | null>(null);
  const [stats, setStats] = useState<ListingPaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const handler = () => loadData();
    window.addEventListener(REFRESH_BALANCE_EVENT, handler);
    return () => window.removeEventListener(REFRESH_BALANCE_EVENT, handler);
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statusData, statsData] = await Promise.all([
        checkListingPaymentStatus(),
        getListingPaymentStats(),
      ]);
      setPaymentStatus(statusData);
      setStats(statsData);
    } catch (err: any) {
      console.error('[ListingPaymentInfo] Error loading data:', err);
      setError(getApiErrorMessage(err, 'Məlumat yüklənə bilmədi'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 w-full bg-gray-100 rounded mb-2"></div>
          <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="text-error-600 text-sm">{error}</div>
        <Button variant="ghost" size="sm" onClick={loadData} className="mt-2">
          Yenidən yüklə
        </Button>
      </div>
    );
  }

  if (!paymentStatus) return null;

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('az-AZ', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Elan Yerləşdirmə</h3>

      {/* Payment Status */}
      <div className="mb-6">
        {paymentStatus.reason === 'free_listing' && (
          <div className="p-4 bg-success-50 border border-success-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-success-600 text-body-lg">&#10003;</span>
              <span className="font-medium text-success-800">Pulsuz elan hüququ mövcuddur</span>
            </div>
            <p className="text-sm text-success-700">
              Növbəti elanınızı pulsuz yerləşdirə bilərsiniz.
              {paymentStatus.freeListingExpiresAt && (
                <span className="block mt-1">
                  Pulsuz elan istifadə edildikdən sonra növbəti pulsuz elan{' '}
                  {formatDate(paymentStatus.freeListingExpiresAt)} tarixində əlçatan olacaq.
                </span>
              )}
            </p>
          </div>
        )}

        {paymentStatus.reason === 'agency_package' && (
          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-primary-600 text-body-lg">&#128188;</span>
              <span className="font-medium text-primary-800">Agentlik paketi aktiv</span>
            </div>
            <p className="text-sm text-primary-700">
              Agentlik paketinizdən {paymentStatus.agencyListingQuota} elan qalıb.
            </p>
          </div>
        )}

        {paymentStatus.reason === 'individual_agent_package' && (
          <div className="p-4 bg-success-50 border border-success-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-success-600 text-body-lg">&#128188;</span>
              <span className="font-medium text-success-800">Fərdi agent paketi aktiv</span>
            </div>
            <p className="text-sm text-success-700">
              Paketinizdən {paymentStatus.individualAgentListingQuota} elan qalıb.
            </p>
          </div>
        )}

        {paymentStatus.reason === 'trial' && (
          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-primary-600 text-body-lg">&#9203;</span>
              <span className="font-medium text-primary-800">Trial aktivdir</span>
            </div>
            <p className="text-sm text-primary-700">
              Trial ilə {paymentStatus.trialRemaining} elan qalıb.
              {paymentStatus.trialEndsAt && (
                <span className="block mt-1">
                  Trial bitmə tarixi: {formatDate(paymentStatus.trialEndsAt)}
                </span>
              )}
            </p>
          </div>
        )}

        {paymentStatus.reason === 'blocked' && (
          <div className="p-4 bg-error-50 border border-error-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-error-600 text-body-lg">&#9940;</span>
              <span className="font-medium text-error-800">Yeni elan yaradılması bloklanıb</span>
            </div>
            <p className="text-sm text-error-700">
              {paymentStatus.blockedReasonAz || paymentStatus.blockedReason || 'Paket tələb olunur.'}
            </p>
          </div>
        )}

        {paymentStatus.reason === 'payment_required' && (
          <div className="p-4 bg-warning-50 border border-warning-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-warning-600 text-body-lg">&#128176;</span>
              <span className="font-medium text-warning-800">Elan üçün ödəniş tələb olunur</span>
            </div>
            <p className="text-sm text-warning-700">
              Növbəti elan üçün {paymentStatus.price} AZN ödəniş tələb olunur.
              {paymentStatus.canPayFromBalance ? (
                <span className="block mt-1">
                  Balansınızda kifayət qədər vəsait var ({paymentStatus.currentBalance?.toFixed(2)} AZN).
                  Elan yaratdıqda balansınızdan avtomatik ödəniləcək.
                </span>
              ) : (
                <span className="block mt-1 text-error-600">
                  Balansınızda kifayət qədər vəsait yoxdur ({paymentStatus.currentBalance?.toFixed(2)} AZN).
                  Zəhmət olmasa balansınızı artırın.
                </span>
              )}
            </p>
            {!paymentStatus.canPayFromBalance && onAddBalance && (
              <Button
                variant="primary"
                size="sm"
                onClick={onAddBalance}
                className="mt-3"
              >
                Balansı artır
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Statistics */}
      {stats && (
        <div className="border-t border-gray-200 pt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Elan Statistikası</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Cəmi elanlar:</span>
              <span className="font-medium text-gray-900 ml-2">{stats.totalListings}</span>
            </div>
            <div>
              <span className="text-gray-500">Ödənişli elanlar:</span>
              <span className="font-medium text-gray-900 ml-2">{stats.paidListings}</span>
            </div>
            {stats.lastFreeListingAt && (
              <div className="col-span-2">
                <span className="text-gray-500">Son pulsuz elan:</span>
                <span className="font-medium text-gray-900 ml-2">
                  {formatDate(stats.lastFreeListingAt)}
                </span>
              </div>
            )}
            {stats.nextFreeListingAt && !stats.canUseFreeNow && (
              <div className="col-span-2">
                <span className="text-gray-500">Növbəti pulsuz elan:</span>
                <span className="font-medium text-success-600 ml-2">
                  {formatDate(stats.nextFreeListingAt)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pricing Info */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-600">
        <p className="font-medium text-gray-700 mb-1">Qiymət siyasəti:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Hər 30 gündə 1 pulsuz elan</li>
          <li>Əlavə elanlar: 3 AZN</li>
          <li>Agentliklər paket limitindən istifadə edə bilər</li>
        </ul>
      </div>
    </div>
  );
}
