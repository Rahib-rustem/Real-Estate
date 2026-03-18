'use client';

import { useState } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import { Card, Badge, Button } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import type { ScheduledPromotion } from '@/shared/libs/api';
import { cancelScheduledPromotion } from '@/shared/libs/api';
import { getPromotionDisplay } from '@apartments/shared';

interface ScheduledPromotionCardProps {
  promotion: ScheduledPromotion;
  onCancelled?: () => void;
}

export function ScheduledPromotionCard({ promotion, onCancelled }: ScheduledPromotionCardProps) {
  const { showToast } = useToast();
  const [cancelling, setCancelling] = useState(false);

  const typeConfig = getPromotionDisplay(promotion.type);

  const startDate = new Date(promotion.startAt);
  const endDate = new Date(promotion.endAt);
  const now = new Date();
  const daysUntilStart = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  const handleCancel = async () => {
    if (!confirm('Bu planlaşdırılmış promosiyanı ləğv etmək istəyirsiniz? Ödəniş geri qaytarılacaq.')) {
      return;
    }

    try {
      setCancelling(true);
      await cancelScheduledPromotion(promotion.id);
      showToast('Planlaşdırılmış promosiya ləğv edildi və ödəniş geri qaytarıldı', 'success');
      onCancelled?.();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, 'Promosiya ləğv edilə bilmədi'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="text-2xl">{typeConfig.icon}</div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-gray-900">
                Elan
              </h4>
              <Badge className={typeConfig.color}>{typeConfig.label}</Badge>
              <Badge className="bg-orange-100 text-orange-800">Planlaşdırılıb</Badge>
            </div>
            <div className="mt-2 space-y-1 text-sm text-gray-600">
              <div className="flex items-center gap-4">
                <span>
                  <strong>Başlayacaq:</strong>{' '}
                  {startDate.toLocaleDateString('az-AZ', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span className="text-orange-600 font-medium">
                  {daysUntilStart} gün qalıb
                </span>
              </div>
              <div>
                <strong>Bitəcək:</strong>{' '}
                {endDate.toLocaleDateString('az-AZ', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </div>
              {promotion.meta?.budget && (
                <div>
                  <strong>Ödənildi:</strong> {promotion.meta.budget.toFixed(2)} ₼
                </div>
              )}
            </div>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          disabled={cancelling}
          className="text-red-600 border-red-200 hover:bg-red-50"
        >
          {cancelling ? 'Ləğv edilir...' : 'Ləğv et'}
        </Button>
      </div>
    </Card>
  );
}
