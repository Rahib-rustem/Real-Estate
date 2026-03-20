'use client';

import { useState } from 'react';
import { PromotionModal } from '../modals/PromotionModal';
import { Button } from '@/design-system';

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

  return (
    <>
      <Button
        variant={variant === 'primary' ? 'primary' : 'outline'}
        size={size}
        fullWidth={fullWidth}
        onClick={() => setIsModalOpen(true)}
        leftIcon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        }
        className={variant === 'secondary' ? 'border-2 border-blue-600 text-blue-600' : ''}
      >
        Elanı irəli çək
      </Button>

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
