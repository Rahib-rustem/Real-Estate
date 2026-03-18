'use client';

import { useState } from 'react';
import { getApiErrorMessage } from '@/lib/apartments-shared';
import { UserPackage, togglePackageAutoRenewal, cancelPendingPackage } from '@/shared/libs/api';
import { Card, Badge, Button } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
// Using simple SVG icons instead of lucide-react
const CheckCircleIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const XCircleIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ClockIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

// Arrow up icon for upgrade
const ArrowUpIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
  </svg>
);

interface PackageStatusProps {
  userPackage: UserPackage;
  onAutoRenewalChange?: () => void;
  onUpgradeClick?: () => void;
  onCancelled?: () => void;
}

// Refresh icon
const RefreshIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

export function PackageStatus({ userPackage, onAutoRenewalChange, onUpgradeClick, onCancelled }: PackageStatusProps) {
  const { showToast } = useToast();
  const [isToggling, setIsToggling] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [autoRenew, setAutoRenew] = useState(userPackage?.autoRenew ?? false);

  if (!userPackage) {
    return null;
  }

  const handleToggleAutoRenewal = async () => {
    try {
      setIsToggling(true);
      const newValue = !autoRenew;
      await togglePackageAutoRenewal(userPackage.id, newValue);
      setAutoRenew(newValue);
      showToast(
        newValue
          ? 'Avtomatik yeniləmə aktivləşdirildi'
          : 'Avtomatik yeniləmə deaktiv edildi',
        'success'
      );
      onAutoRenewalChange?.();
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error, 'Xəta baş verdi'), 'error');
    } finally {
      setIsToggling(false);
    }
  };
  const statusConfig = {
    pending: { label: 'Gözləyir', color: 'bg-yellow-100 text-yellow-800', icon: ClockIcon },
    active: { label: 'Aktiv', color: 'bg-green-100 text-green-800', icon: CheckCircleIcon },
    expired: { label: 'Bitmiş', color: 'bg-red-100 text-red-800', icon: XCircleIcon },
    cancelled: { label: 'Ləğv edilib', color: 'bg-gray-100 text-gray-800', icon: XCircleIcon },
  } as const;

  const status = userPackage?.status?.toLowerCase?.() ?? 'pending';
  const config = statusConfig[status as keyof typeof statusConfig] ?? statusConfig.pending;
  const Icon = config.icon;

  const startDate = userPackage?.startDate ? new Date(userPackage.startDate) : null;
  const endDate = userPackage?.endDate ? new Date(userPackage.endDate) : null;
  const startDateValid = startDate && !isNaN(startDate.getTime());
  const endDateValid = endDate && !isNaN(endDate.getTime());
  const now = new Date();
  const daysRemaining = endDateValid
    ? Math.ceil((endDate!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const formatDateLocal = (d: Date | null, valid: boolean | null) =>
    valid && d ? d.toLocaleDateString('az-AZ') : '—';

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-gray-600">
            <Icon />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">
            {userPackage.package?.nameAz || 'Paket'}
          </h3>
        </div>
        <Badge className={config.color}>{config.label}</Badge>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Başlama tarixi:</span>
          <span className="font-medium text-gray-900">{formatDateLocal(startDate, startDateValid)}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Bitmə tarixi:</span>
          <span className="font-medium text-gray-900">{formatDateLocal(endDate, endDateValid)}</span>
        </div>

        {userPackage.status === 'active' && daysRemaining > 0 && (
          <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
            <span className="text-gray-600">Qalan gün:</span>
            <span className="font-bold text-blue-600">{daysRemaining} gün</span>
          </div>
        )}

        {userPackage.package && (
          <div className="pt-3 border-t border-gray-200 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Xidmət balansı:</span>
              <span className="font-medium text-gray-900">
                {userPackage.serviceBalanceInitial != null
                  ? parseFloat(String(userPackage.serviceBalanceInitial)).toFixed(2)
                  : '0.00'}{' '}
                ₼
              </span>
            </div>

            {userPackage.listingBalanceInitial && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Elan kvotası:</span>
                <span className="font-medium text-gray-900">
                  {userPackage.listingBalanceInitial} elan
                </span>
              </div>
            )}

            {userPackage.package.discountPercent > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Endirim:</span>
                <span className="font-medium text-green-600">
                  {userPackage.package.discountPercent}%
                </span>
              </div>
            )}
          </div>
        )}

        {/* Auto-renewal toggle - only show for active or pending packages */}
        {(userPackage.status === 'active' || userPackage.status === 'pending') && (
          <div className="pt-3 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshIcon />
                <span className="text-sm text-gray-600">Avtomatik yeniləmə</span>
              </div>
              <button
                onClick={handleToggleAutoRenewal}
                disabled={isToggling}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 ${
                  autoRenew ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoRenew ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            {autoRenew && (
              <p className="text-xs text-gray-500 mt-2">
                Paket müddəti bitdikdə avtomatik olaraq şəxsi hesabınızdan yenilənəcək.
              </p>
            )}
            {userPackage.autoRenewFailedAt && (
              <p className="text-xs text-red-600 mt-2">
                Son avtomatik yeniləmə uğursuz olub. Şəxsi hesab balansınızı yoxlayın.
              </p>
            )}
          </div>
        )}

        {/* Upgrade button - only show for active packages */}
        {userPackage.status === 'active' && onUpgradeClick && (
          <div className="pt-3 border-t border-gray-200">
            <Button
              variant="outline"
              size="sm"
              onClick={onUpgradeClick}
              leftIcon={<ArrowUpIcon />}
              className="w-full"
            >
              Paketi Yüksəlt
            </Button>
          </div>
        )}

        {/* Cancel button - only show for pending packages */}
        {userPackage.status === 'pending' && (
          <div className="pt-3 border-t border-gray-200">
            <Button
              variant="outline"
              size="sm"
              disabled={isCancelling}
              onClick={async () => {
                try {
                  setIsCancelling(true);
                  await cancelPendingPackage(userPackage.id);
                  showToast('Paket ləğv edildi. Məbləğ şəxsi hesabınıza qaytarıldı.', 'success');
                  onCancelled?.();
                } catch (error: any) {
                  showToast(getApiErrorMessage(error, 'Ləğv etmək mümkün olmadı'), 'error');
                } finally {
                  setIsCancelling(false);
                }
              }}
              className="w-full text-red-600 border-red-200 hover:bg-red-50"
            >
              {isCancelling ? 'Ləğv edilir...' : 'Paketi ləğv et'}
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
