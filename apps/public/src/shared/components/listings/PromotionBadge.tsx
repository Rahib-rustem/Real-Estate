'use client';

interface PromotionBadgeProps {
  type: 'top_placement' | 'featured' | 'highlight';
  position?: 'top-right' | 'bottom-right';
}

/**
 * PromotionBadge Component
 * Displays VIP, Premium, or Marked badges on listing cards
 * Features modern gradients and sophisticated icons
 */
export function PromotionBadge({ type, position = 'top-right' }: PromotionBadgeProps) {
  const positionClasses = position === 'top-right' ? 'top-2 right-2' : 'bottom-2 right-2';

  // VIP Badge (top_placement) - Gold gradient with crown icon (icon only, smaller)
  if (type === 'top_placement') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center justify-center bg-gradient-vip text-white p-1.5 rounded-lg shadow-vip">
          {/* Crown icon - smaller */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5ZM19 19C19 19.6 18.6 20 18 20H6C5.4 20 5 19.6 5 19V18H19V19Z" />
          </svg>
        </div>
      </div>
    );
  }

  // Premium Badge (featured) - Blue-teal gradient with diamond icon (icon only, smaller)
  if (type === 'featured') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center justify-center bg-gradient-premium text-white p-1.5 rounded-lg shadow-premium">
          {/* Diamond icon - smaller */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M12 2L2 7L12 22L22 7L12 2ZM12 5.86L17.71 8.79L12 17.21L6.29 8.79L12 5.86Z" />
          </svg>
        </div>
      </div>
    );
  }

  // Highlight badge - Purple gradient with star icon (icon only, smaller)
  if (type === 'highlight') {
    return (
      <div className={`absolute ${positionClasses} z-20`}>
        <div className="flex items-center justify-center bg-gradient-marked text-white p-1.5 rounded-lg shadow-marked">
          {/* Star icon - smaller */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-white">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
          </svg>
        </div>
      </div>
    );
  }

  return null;
}
