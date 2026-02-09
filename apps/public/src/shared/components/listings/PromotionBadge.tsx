'use client';

import { getPromotionDisplay } from '@/shared/constants/promotionDisplay';

interface PromotionBadgeProps {
  type: 'top_placement' | 'featured' | 'highlight';
  position?: 'top-right' | 'bottom-right';
}

/**
 * PromotionBadge Component
 * Uses shared promotion display so the same icon (⭐ 👑 💎) shows everywhere:
 * listing cards, cabinet "my listings", modal, active/scheduled promotion cards.
 */
export function PromotionBadge({ type, position = 'top-right' }: PromotionBadgeProps) {
  const config = getPromotionDisplay(type);
  const positionClasses = position === 'top-right' ? 'top-2 right-2' : 'bottom-2 right-2';

  return (
    <div className={`absolute ${positionClasses} z-20`}>
      <div
        className={`flex items-center justify-center ${config.color} text-sm w-7 h-7 rounded-lg shadow-sm`}
        title={config.labelAz}
      >
        <span className="leading-none" aria-hidden>
          {config.icon}
        </span>
      </div>
    </div>
  );
}
