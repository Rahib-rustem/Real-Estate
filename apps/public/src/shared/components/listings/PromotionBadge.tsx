'use client';

interface PromotionBadgeProps {
  type: 'top_placement' | 'featured' | 'highlight';
  position?: 'top-right' | 'bottom-right';
}

/**
 * PromotionBadge Component
 * Displays VIP, Premium, or Highlight badges on listing cards
 * Matches bina.az styling patterns
 */
export function PromotionBadge({ type, position = 'top-right' }: PromotionBadgeProps) {
  const positionClasses = position === 'top-right' ? 'top-2 right-2' : 'bottom-2 right-2';

  // VIP Badge (top_placement) - Red, bold, high contrast
  if (type === 'top_placement') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="bg-red-600 text-white px-3 py-1.5 rounded-md shadow-lg font-bold text-sm uppercase tracking-wide">
          VIP
        </div>
      </div>
    );
  }

  // Premium Badge (featured) - Gold star icon with "Premium" text
  if (type === 'featured') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center gap-1.5 bg-gradient-to-r from-yellow-500 to-yellow-600 text-white px-3 py-1.5 rounded-md shadow-lg font-semibold text-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
          </svg>
          <span>Premium</span>
        </div>
      </div>
    );
  }

  // Highlight badge - No visible badge, just visual treatment on card background
  return null;
}
