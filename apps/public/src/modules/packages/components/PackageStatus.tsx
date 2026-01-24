'use client';

import { UserPackage } from '@/shared/libs/api';
import { Card, Badge } from '@/design-system';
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

interface PackageStatusProps {
  userPackage: UserPackage;
}

export function PackageStatus({ userPackage }: PackageStatusProps) {
  const statusConfig = {
    pending: { label: 'Gözləyir', color: 'bg-yellow-100 text-yellow-800', icon: ClockIcon },
    active: { label: 'Aktiv', color: 'bg-green-100 text-green-800', icon: CheckCircleIcon },
    expired: { label: 'Bitmiş', color: 'bg-red-100 text-red-800', icon: XCircleIcon },
    cancelled: { label: 'Ləğv edilib', color: 'bg-gray-100 text-gray-800', icon: XCircleIcon },
  };

  const config = statusConfig[userPackage.status];
  const Icon = config.icon;

  const startDate = new Date(userPackage.startDate);
  const endDate = new Date(userPackage.endDate);
  const now = new Date();
  const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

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
          <span className="font-medium text-gray-900">
            {startDate.toLocaleDateString('az-AZ')}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Bitmə tarixi:</span>
          <span className="font-medium text-gray-900">
            {endDate.toLocaleDateString('az-AZ')}
          </span>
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
                {parseFloat(userPackage.serviceBalanceInitial).toFixed(2)} ₼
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
      </div>
    </Card>
  );
}
