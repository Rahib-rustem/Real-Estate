/**
 * FileUploadView
 * 
 * Main view component for file upload with drag & drop and sorting
 */

'use client';

import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors, 
  DragOverlay,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, rectSortingStrategy } from '@dnd-kit/sortable';
import { useFileUpload, type UploadFile } from '../hooks/useFileUpload';
import { SortableImageItem } from '../components/SortableImageItem';
import { DropZone } from '../components/DropZone';
import type { FileValidationOptions } from '../validation/fileValidation';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useState, useMemo, useCallback, type CSSProperties } from 'react';

// DragOverlay Content Component
interface DragOverlayContentProps {
  file: UploadFile;
  isDraggingOverMain: boolean;
  activeIsMain: boolean;
}

const DRAG_OVERLAY_STYLE: CSSProperties = {
  transform: 'rotate(2deg) translateZ(0)',
  pointerEvents: 'none',
  userSelect: 'none',
  willChange: 'transform',
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
};

const DRAG_OVERLAY_IMAGE_STYLE: CSSProperties = {
  pointerEvents: 'none',
  userSelect: 'none',
  transform: 'translateZ(0)',
};

function DragOverlayContent({ file, isDraggingOverMain, activeIsMain }: DragOverlayContentProps) {
  const isMainSize = isDraggingOverMain && !activeIsMain;
  const width = isMainSize ? 'w-64' : 'w-32';
  const aspectRatio = isMainSize ? '4/3' : '1/1';

  return (
    <div
      className={`${width} opacity-95`}
      style={{
        ...DRAG_OVERLAY_STYLE,
        aspectRatio,
      }}
    >
      <img
        src={file.preview}
        alt={file.file.name}
        className="w-full h-full object-cover rounded-md border-2 border-blue-500 shadow-xl"
        draggable={false}
        style={DRAG_OVERLAY_IMAGE_STYLE}
      />
    </div>
  );
}

export interface FileUploadViewProps {
  listingId?: string;
  maxFiles?: number;
  minFiles?: number;
  validationOptions?: FileValidationOptions;
  autoUpload?: boolean;
  initialFiles?: File[];
  onFilesChange?: (files: UploadFile[]) => void;
  onUploadComplete?: (results: unknown[]) => void;
  onUploadError?: (error: string) => void;
  disabled?: boolean;
  className?: string;
}

// Constants
const DRAG_ACTIVATION_DISTANCE = 3;
const DROP_ANIMATION_DURATION = 200;
const AUTO_SCROLL_THRESHOLD = { x: 0.2, y: 0.2 };
const AUTO_SCROLL_ACCELERATION = 10;
const AUTO_SCROLL_INTERVAL = 5;

export function FileUploadView({
  listingId,
  maxFiles = 30,
  minFiles = 1,
  validationOptions = {},
  autoUpload = false,
  onFilesChange,
  onUploadComplete,
  onUploadError,
  disabled = false,
  className,
}: FileUploadViewProps) {
  const { t } = useI18n();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const {
    files,
    isDragging,
    validationError,
    inputRef,
    mainImage,
    otherImages,
    canAddMore,
    addFiles,
    removeFile,
    reorderFiles,
    setMainImage,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileInputChange,
    openFilePicker,
  } = useFileUpload({
    listingId,
    maxFiles,
    minFiles,
    validationOptions,
    autoUpload,
    onUploadComplete,
    onUploadError,
    onFilesChange,
  });

  // DnD Kit sensors with optimized settings for smooth dragging
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: DRAG_ACTIVATION_DISTANCE,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  }, []);

  const handleDndDragOver = useCallback((event: DragOverEvent) => {
    setOverId(event.over?.id as string | null ?? null);
  }, []);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverId(null);

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = files.findIndex((f) => f.id === active.id);
    const newIndex = files.findIndex((f) => f.id === over.id);
    
    if (oldIndex !== -1 && newIndex !== -1) {
      reorderFiles(oldIndex, newIndex);
    }
  }, [files, reorderFiles]);

  const activeFile = useMemo(() => {
    return activeId ? files.find((f) => f.id === activeId) ?? null : null;
  }, [activeId, files]);

  const isDraggingOverMain = overId === mainImage?.id;
  const activeIsMain = activeId === mainImage?.id;

  const sortableItems = useMemo(() => files.map((f) => f.id), [files]);

  return (
    <div className={className}>
      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
        disabled={disabled}
      />

      {/* All Images - Main and Others in one sortable context */}
      {files.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDndDragOver}
          onDragEnd={handleDragEnd}
          autoScroll={{
            threshold: AUTO_SCROLL_THRESHOLD,
            acceleration: AUTO_SCROLL_ACCELERATION,
            interval: AUTO_SCROLL_INTERVAL,
          }}
        >
          <SortableContext
            items={sortableItems}
            strategy={rectSortingStrategy}
          >
            {/* Main Image (Larger) */}
            {mainImage && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                  {t('common.fileUpload.mainImage') || 'Əsas şəkil'}
                </h4>
                <div className="w-full max-w-sm">
                  <SortableImageItem
                    file={mainImage}
                    isMain={true}
                    onRemove={removeFile}
                    mainImageId={mainImage.id}
                  />
                </div>
              </div>
            )}

            {/* Other Images Grid */}
            {otherImages.length > 0 && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">
                  {t('common.fileUpload.otherImages') || 'Digər şəkillər'} ({otherImages.length})
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {otherImages.map((file) => (
                    <div key={file.id} className="w-full aspect-square">
                      <SortableImageItem
                        file={file}
                        isMain={false}
                        onRemove={removeFile}
                        mainImageId={mainImage?.id}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SortableContext>
          <DragOverlay
            dropAnimation={{
              duration: DROP_ANIMATION_DURATION,
              easing: 'ease-out',
            }}
            style={{ cursor: 'grabbing' }}
          >
            {activeFile && (
              <DragOverlayContent
                file={activeFile}
                isDraggingOverMain={isDraggingOverMain}
                activeIsMain={activeIsMain}
              />
            )}
          </DragOverlay>
        </DndContext>
      )}

      {/* Drop Zone */}
      <DropZone
        isDragging={isDragging}
        canAddMore={canAddMore}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={openFilePicker}
        disabled={disabled}
        error={validationError}
        minFiles={minFiles}
        maxFiles={maxFiles}
        currentCount={files.length}
      />

      {/* Info Message */}
      {files.length > 0 && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            {t('common.fileUpload.dragDropHint') || 'Şəkilləri sürükləyərək sıralaya bilərsiniz. İlk şəkil əsas şəkil olacaq və daha böyük görünəcək.'}
          </p>
        </div>
      )}
    </div>
  );
}
