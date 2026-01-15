'use client';

interface PromotionBadgeProps {
  type: 'top_placement' | 'featured' | 'highlight';
  position?: 'top-right' | 'bottom-right';
}

/**
 * PromotionBadge Component
 * Displays VIP, Premium, or Marked badges on listing cards
 * Features modern gradients and sophisticated icons (distinct from bina.az)
 */
export function PromotionBadge({ type, position = 'top-right' }: PromotionBadgeProps) {
  const positionClasses = position === 'top-right' ? 'top-2 right-2' : 'bottom-2 right-2';

  // VIP Badge (top_placement) - Gold gradient with crown icon
  if (type === 'top_placement') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center gap-1.5 bg-gradient-vip text-white px-3 py-1.5 rounded-lg shadow-vip font-bold text-sm uppercase tracking-wide">
          {/* Crown icon */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.6 18.6 20 18 20H6C5.4 20 5 19.6 5 19V18H19V19Z" />
          </svg>
          <span>VIP</span>
        </div>
      </div>
    );
  }

  // Premium Badge (featured) - Blue-teal gradient with diamond icon
  if (type === 'featured') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center gap-1.5 bg-gradient-premium text-white px-3 py-1.5 rounded-lg shadow-premium font-semibold text-sm">
          {/* Diamond icon */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M12 2L2 7L12 22L22 7L12 2ZM12 5.86L17.71 8.79L12 17.21L6.29 8.79L12 5.86Z" />
          </svg>
          <span>Premium</span>
        </div>
      </div>
    );
  }

  // Marked/Highlight badge - Purple gradient with star icon
  if (type === 'highlight') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center gap-1.5 bg-gradient-marked text-white px-3 py-1.5 rounded-lg shadow-marked font-semibold text-sm">
          {/* Star icon */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
          </svg>
          <span>Marked</span>
        </div>
      </div>
    );
  }

  return null;
}
