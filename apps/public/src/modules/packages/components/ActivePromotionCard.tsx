'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Badge, Button } from '@/design-system';
import type { UserPromotion } from '@/shared/libs/api';

const PROMOTION_TYPE_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  highlight: { label: 'Vurğulanmış', color: 'bg-yellow-100 text-yellow-800', icon: '⭐' },
  HIGHLIGHT: { label: 'Vurğulanmış', color: 'bg-yellow-100 text-yellow-800', icon: '⭐' },
  featured: { label: 'Seçilmiş', color: 'bg-blue-100 text-blue-800', icon: '🏆' },
  FEATURED: { label: 'Seçilmiş', color: 'bg-blue-100 text-blue-800', icon: '🏆' },
  top_placement: { label: 'VIP', color: 'bg-purple-100 text-purple-800', icon: '👑' },
  TOP_PLACEMENT: { label: 'VIP', color: 'bg-purple-100 text-purple-800', icon: '👑' },
};

const STATUS_CONFIG: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'default' }> = {
  active: { label: 'Aktiv', variant: 'success' },
  ACTIVE: { label: 'Aktiv', variant: 'success' },
  inactive: { label: 'Deaktiv', variant: 'default' },
  INACTIVE: { label: 'Deaktiv', variant: 'default' },
  expired: { label: 'Müddəti bitib', variant: 'error' },
  EXPIRED: { label: 'Müddəti bitib', variant: 'error' },
};

interface ActivePromotionCardProps {
  promotion: UserPromotion;
  onRenew?: (promotion: UserPromotion) => void;
}

export function ActivePromotionCard({ promotion, onRenew }: ActivePromotionCardProps) {
  const typeConfig = PROMOTION_TYPE_CONFIG[promotion.type] || { label: promotion.type, color: 'bg-gray-100 text-gray-800', icon: '📌' };
  const statusConfig = STATUS_CONFIG[promotion.status] || { label: promotion.status, variant: 'default' as const };
  const isExpiringSoon = (promotion.daysRemaining ?? 0) <= 2 && promotion.status === 'active';
  const isActive = promotion.status === 'active' || promotion.status === 'ACTIVE';

  return (
    <div className={`border rounded-lg p-4 ${isExpiringSoon ? 'border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-start gap-4">
        {/* Listing Image */}
        <div className="relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
          {promotion.listing?.images?.[0] ? (
            <Image
              src={promotion.listing.images[0]}
              alt={promotion.listing.title || 'Elan'}
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeConfig.color}`}>
              {typeConfig.icon} {typeConfig.label}
            </span>
            <Badge variant={statusConfig.variant} size="sm">
              {statusConfig.label}
            </Badge>
          </div>

          <h4 className="font-medium text-gray-900 truncate">
            {promotion.listing?.title || 'Elan silinib'}
          </h4>

          {promotion.listing?.location && (
            <p className="text-sm text-gray-500 truncate">
              {[promotion.listing.location.city, promotion.listing.location.district].filter(Boolean).join(', ')}
            </p>
          )}

          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span>
              Başlama: {new Date(promotion.startAt).toLocaleDateString('az-AZ')}
            </span>
            <span>
              Bitmə: {new Date(promotion.endAt).toLocaleDateString('az-AZ')}
            </span>
          </div>

          {isActive && (
            <div className="mt-2">
              {isExpiringSoon ? (
                <span className="text-sm font-medium text-orange-600">
                  ⚠️ {promotion.daysRemaining} gün qalıb
                </span>
              ) : (
                <span className="text-sm text-green-600">
                  {promotion.daysRemaining} gün qalıb
                </span>
              )}
            </div>
          )}

          {/* Stats */}
          {promotion.meta && (
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
              <span title="Göstərilmə sayı">
                👁️ {promotion.meta.impressions || 0}
              </span>
              <span title="Klik sayı">
                👆 {promotion.meta.clicks || 0}
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          {promotion.listing?.id && (
            <Link
              href={`/listings/${promotion.listing.id}`}
              target="_blank"
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Elana bax →
            </Link>
          )}
          {(isExpiringSoon || !isActive) && onRenew && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onRenew(promotion)}
              className="text-xs"
            >
              Yenilə
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
