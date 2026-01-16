import { forwardRef, useState, useCallback, useRef, HTMLAttributes } from 'react';
import { cn } from '@/design-system/utils';
import { Button } from '../Button';

/**
 * ImageUpload Component
 *
 * Drag-and-drop image upload with preview and validation.
 *
 * @example
 * <ImageUpload
 *   onUpload={(files) => handleUpload(files)}
 *   maxFiles={5}
 *   maxSize={5 * 1024 * 1024}
 *   accept={['image/jpeg', 'image/png']}
 * />
 */

export interface ImageUploadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onUpload'> {
  /**
   * Callback when files are selected
   */
  onUpload?: (files: File[]) => void;

  /**
   * Callback when files are removed
   */
  onRemove?: (index: number) => void;

  /**
   * Maximum number of files
   * @default 1
   */
  maxFiles?: number;

  /**
   * Maximum file size in bytes
   * @default 10MB
   */
  maxSize?: number;

  /**
   * Accepted file types
   * @default ['image/*']
   */
  accept?: string[];

  /**
   * Initial preview URLs
   */
  initialPreviews?: string[];

  /**
   * Show file names
   */
  showFileName?: boolean;

  /**
   * Custom placeholder text
   */
  placeholder?: string;

  /**
   * Disabled state
   */
  disabled?: boolean;

  /**
   * Error message
   */
  error?: string;

  /**
   * Loading state
   */
  isLoading?: boolean;

  /**
   * Aspect ratio for preview (e.g., '16/9', '4/3', '1/1')
   */
  aspectRatio?: string;
}

interface PreviewFile {
  file?: File;
  preview: string;
  name: string;
}

export const ImageUpload = forwardRef<HTMLDivElement, ImageUploadProps>(
  (
    {
      className,
      onUpload,
      onRemove,
      maxFiles = 1,
      maxSize = 10 * 1024 * 1024,
      accept = ['image/*'],
      initialPreviews = [],
      showFileName = false,
      placeholder = 'Drop images here or click to upload',
      disabled = false,
      error,
      isLoading = false,
      aspectRatio,
      ...props
    },
    ref
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [previews, setPreviews] = useState<PreviewFile[]>(
      initialPreviews.map((url) => ({ preview: url, name: 'Uploaded image' }))
    );
    const [uploadError, setUploadError] = useState<string | null>(null);

    const validateFile = useCallback(
      (file: File): string | null => {
        if (maxSize && file.size > maxSize) {
          return `File "${file.name}" is too large. Max size is ${(maxSize / 1024 / 1024).toFixed(1)}MB`;
        }

        const isAccepted = accept.some((type) => {
          if (type === 'image/*') return file.type.startsWith('image/');
          return file.type === type;
        });

        if (!isAccepted) {
          return `File "${file.name}" is not an accepted format`;
        }

        return null;
      },
      [maxSize, accept]
    );

    const handleFiles = useCallback(
      (files: FileList | null) => {
        if (!files || disabled || isLoading) return;

        const fileArray = Array.from(files);
        const remainingSlots = maxFiles - previews.length;

        if (remainingSlots <= 0) {
          setUploadError(`Maximum ${maxFiles} file(s) allowed`);
          return;
        }

        const filesToProcess = fileArray.slice(0, remainingSlots);
        const newPreviews: PreviewFile[] = [];
        const validFiles: File[] = [];

        for (const file of filesToProcess) {
          const error = validateFile(file);
          if (error) {
            setUploadError(error);
            return;
          }

          const reader = new FileReader();
          reader.onload = () => {
            newPreviews.push({
              file,
              preview: reader.result as string,
              name: file.name,
            });

            if (newPreviews.length === filesToProcess.length) {
              setPreviews((prev) => [...prev, ...newPreviews]);
              validFiles.push(...filesToProcess);
              onUpload?.(validFiles);
              setUploadError(null);
            }
          };
          reader.readAsDataURL(file);
        }
      },
      [disabled, isLoading, maxFiles, previews.length, validateFile, onUpload]
    );

    const handleDragOver = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      },
      [handleFiles]
    );

    const handleInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFiles(e.target.files);
        // Reset input so same file can be selected again
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      },
      [handleFiles]
    );

    const handleRemove = useCallback(
      (index: number) => {
        setPreviews((prev) => prev.filter((_, i) => i !== index));
        onRemove?.(index);
      },
      [onRemove]
    );

    const openFileDialog = () => {
      if (!disabled && !isLoading) {
        inputRef.current?.click();
      }
    };

    const displayError = error || uploadError;
    const canAddMore = previews.length < maxFiles;

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {/* Previews Grid */}
        {previews.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-4">
            {previews.map((preview, index) => (
              <div
                key={index}
                className={cn(
                  'relative group rounded-lg overflow-hidden border border-gray-200',
                  aspectRatio ? `aspect-[${aspectRatio}]` : 'aspect-square'
                )}
              >
                <img
                  src={preview.preview}
                  alt={preview.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors"
                    aria-label="Remove image"
                  >
                    <svg
                      className="w-5 h-5 text-error-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
                {showFileName && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1">
                    <p className="text-xs text-white truncate">{preview.name}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Drop Zone */}
        {canAddMore && (
          <div
            onClick={openFileDialog}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              'relative border-2 border-dashed rounded-lg p-8',
              'flex flex-col items-center justify-center text-center',
              'cursor-pointer transition-colors',
              isDragging
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-300 hover:border-gray-400',
              disabled && 'opacity-50 cursor-not-allowed',
              displayError && 'border-error-500'
            )}
          >
            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              multiple={maxFiles > 1}
              accept={accept.join(',')}
              onChange={handleInputChange}
              disabled={disabled || isLoading}
            />

            {isLoading ? (
              <div className="flex flex-col items-center">
                <svg
                  className="animate-spin h-10 w-10 text-primary-600 mb-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <p className="text-gray-600">Uploading...</p>
              </div>
            ) : (
              <>
                <svg
                  className="w-12 h-12 text-gray-400 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <p className="text-gray-600 mb-2">{placeholder}</p>
                <p className="text-sm text-gray-500">
                  {accept.includes('image/*')
                    ? 'PNG, JPG, GIF, WebP'
                    : accept.join(', ')}
                  {' up to '}
                  {(maxSize / 1024 / 1024).toFixed(0)}MB
                </p>
                {maxFiles > 1 && (
                  <p className="text-sm text-gray-500 mt-1">
                    {previews.length}/{maxFiles} files
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Error Message */}
        {displayError && (
          <p className="mt-2 text-sm text-error-600">{displayError}</p>
        )}
      </div>
    );
  }
);

ImageUpload.displayName = 'ImageUpload';
