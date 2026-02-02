'use client';

import { cn } from '@/design-system/utils';
import { ListingQuotaStatus } from '@/shared/libs/api';

interface ListingQuotaWarningProps {
  status: ListingQuotaStatus | null;
  className?: string;
  onUpgradeClick?: () => void;
}

export function ListingQuotaWarning({ status, className, onUpgradeClick }: ListingQuotaWarningProps) {
  if (!status || status.warningLevel === 'normal' || status.warningLevel === 'unlimited') {
    return null;
  }

  const warningStyles = {
    warning: {
      container: 'bg-amber-50 border-amber-200 text-amber-800',
      icon: 'text-amber-600',
      progressBg: 'bg-amber-200',
      progressBar: 'bg-amber-500',
    },
    critical: {
      container: 'bg-orange-50 border-orange-200 text-orange-800',
      icon: 'text-orange-600',
      progressBg: 'bg-orange-200',
      progressBar: 'bg-orange-500',
    },
    exhausted: {
      container: 'bg-red-50 border-red-200 text-red-800',
      icon: 'text-red-600',
      progressBg: 'bg-red-200',
      progressBar: 'bg-red-500',
    },
  };

  const styles = warningStyles[status.warningLevel as 'warning' | 'critical' | 'exhausted'];

  return (
    <div className={cn('rounded-lg border p-4', styles.container, className)}>
      <div className="flex items-start gap-3">
        <div className={cn('flex-shrink-0 text-xl', styles.icon)}>
          {status.warningLevel === 'exhausted' ? '!' : ''}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-sm">
              Elan limiti
            </h4>
            <span className="text-sm font-medium">
              {status.used} / {status.quota}
            </span>
          </div>

          {/* Progress bar */}
          <div className={cn('w-full h-2 rounded-full mb-2', styles.progressBg)}>
            <div
              className={cn('h-full rounded-full transition-all', styles.progressBar)}
              style={{ width: `${Math.min(status.percentUsed, 100)}%` }}
            />
          </div>

          <p className="text-sm">
            {status.messageAz}
          </p>

          {onUpgradeClick && status.warningLevel !== 'normal' && (
            <button
              onClick={onUpgradeClick}
              className={cn(
                'mt-3 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                status.warningLevel === 'exhausted'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : status.warningLevel === 'critical'
                  ? 'bg-orange-600 text-white hover:bg-orange-700'
                  : 'bg-amber-600 text-white hover:bg-amber-700'
              )}
            >
              Paketi yenilə
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Compact version for inline display
export function ListingQuotaCompact({ status }: { status: ListingQuotaStatus | null }) {
  if (!status || status.warningLevel === 'unlimited') {
    return null;
  }

  const colorStyles = {
    normal: 'text-green-600',
    warning: 'text-amber-600',
    critical: 'text-orange-600',
    exhausted: 'text-red-600',
  };

  return (
    <div className={cn('flex items-center gap-2 text-sm', colorStyles[status.warningLevel as keyof typeof colorStyles])}>
      <span className="font-medium">
        {status.remaining} elan qaldı
      </span>
      {status.warningLevel !== 'normal' && (
        <span className="text-xs">
          ({status.percentUsed}% istifadə olunub)
        </span>
      )}
    </div>
  );
}
