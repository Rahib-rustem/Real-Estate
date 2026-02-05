'use client';

import { useCallback, useState } from 'react';
import { useTusUpload, formatBytes, TusUploadStatus } from '../../hooks/useTusUpload';
import { cn } from '@/design-system/utils';

interface VideoUploaderProps {
  listingId: string;
  onUploadComplete?: (mediaId: string) => void;
  onFileSelect?: (file: File | null) => void;
  maxSizeMB?: number;
  acceptedFormats?: string[];
  className?: string;
}

const STATUS_MESSAGES: Record<TusUploadStatus, string> = {
  idle: 'Video seçin',
  creating: 'Yükləmə hazırlanır...',
  uploading: 'Yüklənir...',
  paused: 'Dayandırılıb',
  processing: 'Emal olunur...',
  completed: 'Tamamlandı!',
  error: 'Xəta baş verdi',
};

export function VideoUploader({
  listingId,
  onUploadComplete,
  onFileSelect,
  maxSizeMB = 500,
  acceptedFormats = ['video/mp4', 'video/webm', 'video/quicktime'],
  className,
}: VideoUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const {
    status,
    progress,
    bytesUploaded,
    bytesTotal,
    error,
    canResume,
    upload,
    pause,
    resume,
    cancel,
    reset,
  } = useTusUpload({
    listingId,
    mediaType: 'video',
    onComplete: (mediaId) => {
      onUploadComplete?.(mediaId);
    },
    onError: (err) => {
      console.error('Video upload error:', err);
    },
  });

  const handleFileSelect = useCallback((file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      onFileSelect?.(null);
      reset();
      return;
    }

    // Validate file type
    if (!acceptedFormats.includes(file.type)) {
      alert(`Dəstəklənməyən format. İcazə verilən: ${acceptedFormats.join(', ')}`);
      return;
    }

    // Validate file size
    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      alert(`Fayl çox böyükdür. Maksimum: ${maxSizeMB}MB`);
      return;
    }

    setSelectedFile(file);
    onFileSelect?.(file);
  }, [acceptedFormats, maxSizeMB, onFileSelect, reset]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFileSelect(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] || null;
    if (file) handleFileSelect(file);
  };

  const handleStartUpload = () => {
    if (selectedFile) upload(selectedFile);
  };

  const handleRemove = () => {
    cancel();
    setSelectedFile(null);
    onFileSelect?.(null);
  };

  const isUploading = status === 'uploading' || status === 'creating';
  const isPaused = status === 'paused';
  const isComplete = status === 'completed';
  const isProcessing = status === 'processing';
  const hasError = status === 'error';

  return (
    <div className={cn('space-y-4', className)}>
      {/* Drop Zone */}
      {!selectedFile && status === 'idle' && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={cn(
            'relative rounded-xl border-2 border-dashed p-8 text-center transition-all duration-200',
            dragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100'
          )}
        >
          <input
            type="file"
            accept={acceptedFormats.join(',')}
            onChange={handleInputChange}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <div className="space-y-2">
            <div className="mx-auto h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center">
              <svg className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-700">
              Video faylını buraya sürükləyin
            </p>
            <p className="text-xs text-gray-500">
              və ya <span className="text-primary-600 font-medium">klikləyin</span> seçmək üçün
            </p>
            <p className="text-xs text-gray-400 mt-2">
              MP4, WebM, MOV • Maks {maxSizeMB}MB
            </p>
          </div>
        </div>
      )}

      {/* Selected File / Upload Progress */}
      {selectedFile && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          {/* File Info */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className={cn(
                'flex-shrink-0 h-10 w-10 rounded-lg flex items-center justify-center',
                isComplete ? 'bg-green-100' : hasError ? 'bg-red-100' : 'bg-blue-100'
              )}>
                {isComplete ? (
                  <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : hasError ? (
                  <svg className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-gray-500">
                  {formatBytes(selectedFile.size)}
                  {isUploading && ` • ${formatBytes(bytesUploaded)} / ${formatBytes(bytesTotal)}`}
                </p>
              </div>
            </div>

            {/* Status Badge */}
            <div className={cn(
              'flex-shrink-0 px-2.5 py-1 rounded-full text-xs font-medium',
              isComplete ? 'bg-green-100 text-green-700' :
              hasError ? 'bg-red-100 text-red-700' :
              isUploading ? 'bg-blue-100 text-blue-700' :
              isPaused ? 'bg-yellow-100 text-yellow-700' :
              isProcessing ? 'bg-purple-100 text-purple-700' :
              'bg-gray-100 text-gray-700'
            )}>
              {STATUS_MESSAGES[status]}
            </div>
          </div>

          {/* Progress Bar */}
          {(isUploading || isPaused || isProcessing) && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                <span>{progress}%</span>
                {canResume && isPaused && (
                  <span className="text-yellow-600">Davam etmək mümkündür</span>
                )}
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    isProcessing ? 'bg-purple-500 animate-pulse' :
                    isPaused ? 'bg-yellow-500' :
                    'bg-blue-500'
                  )}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {hasError && error && (
            <div className="mt-3 p-3 bg-red-50 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
              {canResume && (
                <p className="text-xs text-red-600 mt-1">
                  Yükləməni davam etdirmək mümkündür
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {status === 'idle' && (
              <>
                <button
                  onClick={handleStartUpload}
                  className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Yükləməyə başla
                </button>
                <button
                  onClick={handleRemove}
                  className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Sil
                </button>
              </>
            )}

            {isUploading && (
              <button
                onClick={pause}
                className="px-4 py-2 bg-yellow-100 text-yellow-700 text-sm font-medium rounded-lg hover:bg-yellow-200 transition-colors"
              >
                Dayandır
              </button>
            )}

            {isPaused && (
              <>
                <button
                  onClick={resume}
                  className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Davam et
                </button>
                <button
                  onClick={handleRemove}
                  className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Ləğv et
                </button>
              </>
            )}

            {hasError && canResume && (
              <>
                <button
                  onClick={resume}
                  className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Yenidən cəhd et
                </button>
                <button
                  onClick={handleRemove}
                  className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Ləğv et
                </button>
              </>
            )}

            {hasError && !canResume && (
              <button
                onClick={handleRemove}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Başqa fayl seç
              </button>
            )}

            {isComplete && (
              <button
                onClick={handleRemove}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Başqa video seç
              </button>
            )}

            {(isUploading || isPaused) && (
              <button
                onClick={handleRemove}
                className="px-4 py-2 text-gray-500 text-sm hover:text-gray-700 transition-colors"
              >
                Ləğv et
              </button>
            )}
          </div>
        </div>
      )}

      {/* Help Text */}
      <div className="text-xs text-gray-500 space-y-1">
        <p>✓ Böyük fayllar avtomatik olaraq hissələrə bölünür</p>
        <p>✓ Əlaqə kəsilərsə yükləmə davam etdirilə bilər</p>
        <p>✓ Tövsiyə: MP4, 720p və ya 1080p, 15-60 saniyə</p>
      </div>
    </div>
  );
}

export default VideoUploader;
