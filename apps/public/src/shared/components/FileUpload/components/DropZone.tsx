/**
 * DropZone Component
 * 
 * Drag and drop zone for file uploads
 */

'use client';

import { cn } from '@/design-system/utils';

export interface DropZoneProps {
  isDragging: boolean;
  canAddMore: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  onClick: () => void;
  disabled?: boolean;
  error?: string | null;
  minFiles?: number;
  maxFiles?: number;
  currentCount?: number;
}

export function DropZone({
  isDragging,
  canAddMore,
  onDragOver,
  onDragLeave,
  onDrop,
  onClick,
  disabled = false,
  error,
  minFiles = 1,
  maxFiles = 30,
  currentCount = 0,
}: DropZoneProps) {
  if (!canAddMore) {
    return null;
  }

  return (
    <div
      onClick={disabled ? undefined : onClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'relative border-2 border-dashed rounded-xl p-12',
        'flex flex-col items-center justify-center text-center',
        'cursor-pointer transition-all duration-200',
        isDragging
          ? 'border-blue-500 bg-blue-50 scale-105'
          : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50',
        disabled && 'opacity-50 cursor-not-allowed',
        error && 'border-red-500 bg-red-50'
      )}
    >
      {/* Upload Icon */}
      <div
        className={cn(
          'w-16 h-16 rounded-full flex items-center justify-center mb-4 transition-colors',
          isDragging
            ? 'bg-blue-100'
            : 'bg-gray-100 group-hover:bg-gray-200'
        )}
      >
        <svg
          className={cn(
            'w-8 h-8 transition-colors',
            isDragging ? 'text-blue-600' : 'text-gray-400'
          )}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
      </div>

      {/* Text */}
      <p
        className={cn(
          'text-lg font-semibold mb-2 transition-colors',
          isDragging ? 'text-blue-600' : 'text-gray-700'
        )}
      >
        {isDragging
          ? 'Şəkilləri bura buraxın'
          : 'Şəkil əlavə etmək üçün klikləyin və ya sürükləyin'}
      </p>

      <p className="text-sm text-gray-500 mb-1">
        PNG, JPG, GIF, WebP - maksimum 10MB
      </p>

      <p className="text-xs text-gray-400">
        {currentCount > 0 && `${currentCount} / `}
        {maxFiles} şəkil (minimum {minFiles})
      </p>

      {/* Error Message */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-lg">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
    </div>
  );
}
