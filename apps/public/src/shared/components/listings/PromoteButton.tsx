'use client';

import { useState } from 'react';
import { PromotionModal } from '../modals/PromotionModal';

interface PromoteButtonProps {
  listingId: string;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  onSuccess?: () => void;
}

export function PromoteButton({
  listingId,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  onSuccess,
}: PromoteButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const variantClasses = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-white hover:bg-gray-50 text-blue-600 border-2 border-blue-600',
  };

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`
          ${sizeClasses[size]}
          ${variantClasses[variant]}
          ${fullWidth ? 'w-full' : ''}
          font-semibold rounded-lg transition-colors duration-200
          flex items-center justify-center gap-2
        `}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        Elanı irəli çək
      </button>

      <PromotionModal
        listingId={listingId}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          if (onSuccess) {
            onSuccess();
          }
        }}
      />
    </>
  );
}
