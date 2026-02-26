/**
 * SortableImageItem Component
 * 
 * Individual image item with drag handle and actions
 */

'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDndContext } from '@dnd-kit/core';
import { UploadFile } from '../hooks/useFileUpload';
import { cn } from '@/design-system/utils';
import { useMemo, type CSSProperties } from 'react';

export interface SortableImageItemProps {
  file: UploadFile;
  isMain?: boolean;
  onRemove: (id: string) => void;
  showMainBadge?: boolean;
  mainImageId?: string;
}

// Constants
const TRANSITION_DURATION = '150ms';
const TRANSITION_EASING = 'cubic-bezier(0.2, 0, 0.2, 1)';
const DEFAULT_TRANSITION = `transform ${TRANSITION_DURATION} ${TRANSITION_EASING}`;

const IMAGE_STYLE: CSSProperties = {
  pointerEvents: 'none',
  userSelect: 'none',
};

const REMOVE_BUTTON_STYLE: CSSProperties = {
  zIndex: 10000,
  width: '20px',
  height: '20px',
  minWidth: '20px',
  minHeight: '20px',
  maxWidth: '20px',
  maxHeight: '20px',
};

const SVG_STYLE: CSSProperties = {
  width: '12px',
  height: '12px',
};

export function SortableImageItem({
  file,
  isMain = false,
  onRemove,
  showMainBadge = true,
  mainImageId,
}: SortableImageItemProps) {
  // All images are draggable now
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: file.id });

  const { active } = useDndContext();
  const isAnyDragActive = Boolean(active);

  const itemStyle = useMemo(() => {
    const baseTransform = CSS.Transform.toString(transform);
    const transformValue = baseTransform 
      ? `${baseTransform} translateZ(0)` 
      : 'translateZ(0)';

    return {
      transform: transformValue,
      transition: isDragging ? 'none' : (transition || DEFAULT_TRANSITION),
      opacity: isDragging ? 0 : 1,
      willChange: isDragging ? ('transform, opacity' as const) : ('auto' as const),
      pointerEvents: isDragging ? 'none' : 'auto',
      backfaceVisibility: 'hidden' as const,
      WebkitBackfaceVisibility: 'hidden' as const,
    } satisfies CSSProperties;
  }, [transform, transition, isDragging]);

  return (
    <div
      ref={setNodeRef}
      style={itemStyle}
      className={cn(
        'relative group rounded-lg overflow-visible border-2 w-full h-full',
        isMain
          ? 'border-blue-500 shadow-lg'
          : 'border-gray-200 hover:border-gray-300',
        isDragging && 'z-50 cursor-grabbing',
        file.uploadStatus === 'error' && 'border-red-500',
        !isDragging && 'cursor-grab',
        // Optimize for smooth dragging
        'select-none'
      )}
      {...attributes}
      {...listeners}
    >
      {/* Image */}
      <div
        className={cn(
          'relative bg-gray-100 w-full overflow-hidden rounded-md',
          isMain ? 'aspect-[4/3]' : 'aspect-square w-full'
        )}
      >
        {file.preview ? (
          <img
            src={file.preview}
            alt={file.file.name}
            className="w-full h-full object-cover rounded-md"
            draggable={false}
            style={IMAGE_STYLE}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500 text-sm rounded-md">
            {file.file.name}
          </div>
        )}

        {/* Loading Overlay - Show during upload and processing */}
        {(file.uploadStatus === 'uploading' || file.uploadStatus === 'processing') && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center rounded-md z-40">
            <div className="w-10 h-10 border-3 border-white border-t-transparent rounded-full animate-spin mb-2" />
            {file.uploadStatus === 'uploading' && (
              <span className="text-white text-sm font-medium">
                {file.uploadProgress}%
              </span>
            )}
            {file.uploadStatus === 'processing' && (
              <span className="text-white text-sm font-medium">İşlənir...</span>
            )}
          </div>
        )}

        {/* Error Overlay */}
        {file.uploadStatus === 'error' && (
          <div className="absolute inset-0 bg-red-500/80 flex items-center justify-center">
            <div className="text-white text-xs text-center px-2">
              {file.uploadError || 'Xəta'}
            </div>
          </div>
        )}

        {/* Success Badge */}
        {file.uploadStatus === 'completed' && (
          <div className="absolute top-2 left-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center z-20">
            <svg
              className="w-4 h-4 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}

        {/* Main Badge */}
        {isMain && showMainBadge && (
          <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded font-semibold z-20">
            Əsas
          </div>
        )}

        {/* Remove Button - Hide while any drag is active, white background with always-visible red X */}
        {!isAnyDragActive && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onRemove(file.id);
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
            }}
            className="absolute top-1.5 right-1.5 bg-white/95 backdrop-blur-sm rounded-full hover:bg-white transition-all duration-200 shadow-md hover:shadow-lg z-50 flex items-center justify-center"
            style={REMOVE_BUTTON_STYLE}
            aria-label="Şəkli sil"
          >
            <svg
              className="text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              style={SVG_STYLE}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* File Name - Hide during drag */}
      {!isAnyDragActive && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
          <p className="text-white text-xs truncate">{file.file.name}</p>
        </div>
      )}
    </div>
  );
}
