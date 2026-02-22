/**
 * useFileUpload Hook
 * 
 * Main hook for managing file uploads with drag & drop, sorting, and upload state
 */

import { useState, useCallback, useRef } from 'react';
import { validateFiles, type FileValidationResult } from '../validation/fileValidation';
import { uploadFile as uploadFileMethod, type UploadResult } from '../methods/uploadMethods';
import type { FileValidationOptions } from '../validation/fileValidation';

export interface UploadFile {
  id: string;
  file: File;
  preview: string;
  uploadStatus: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  uploadProgress: number; // 0-100
  uploadError?: string;
  mediaId?: string;
}

export interface UseFileUploadOptions {
  listingId?: string;
  maxFiles?: number;
  minFiles?: number;
  validationOptions?: FileValidationOptions;
  autoUpload?: boolean;
  onUploadComplete?: (results: UploadResult[]) => void;
  onUploadError?: (error: string) => void;
  onFilesChange?: (files: UploadFile[]) => void;
}

export function useFileUpload(options: UseFileUploadOptions = {}) {
  const {
    listingId,
    maxFiles = 30,
    minFiles = 1,
    validationOptions = {},
    autoUpload = false,
    onUploadComplete,
    onUploadError,
    onFilesChange,
  } = options;

  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /**
   * Creates preview URL for a file
   */
  const createPreview = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }, []);

  /**
   * Adds files to the upload queue
   * Note: minFiles validation is skipped during file selection to allow users to select any number of files.
   * The minimum will be validated on form submit.
   */
  const addFiles = useCallback(
    async (newFiles: File[]) => {
      // Clear validation errors (but minFiles error will be recalculated after files are added)
      setValidationError(null);

      // Validate files (skip minFiles check - allow selecting any number, validate on submit)
      const validation = await validateFiles(
        newFiles,
        {
          maxFiles,
          minFiles,
          ...validationOptions,
        },
        true // skipMinFilesCheck = true - don't block selection based on minimum
      );

      if (!validation.valid) {
        setValidationError(validation.error || 'Validation failed');
        onUploadError?.(validation.error || 'Validation failed');
        return;
      }

      // Check if adding these files would exceed maxFiles
      const remainingSlots = maxFiles - files.length;
      if (remainingSlots <= 0) {
        const error = `Maksimum ${maxFiles} şəkil əlavə edə bilərsiniz`;
        setValidationError(error);
        onUploadError?.(error);
        return;
      }

      const filesToAdd = newFiles.slice(0, remainingSlots);

      // Create upload file objects with previews
      // Show loading state immediately for better UX (like binaz.az)
      
      // First, add files with processing status to show loading immediately
      const tempFiles: UploadFile[] = filesToAdd.map((file, index) => ({
        id: `${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`,
        file,
        preview: '',
        uploadStatus: 'processing' as const, // Show loading immediately
        uploadProgress: 0,
      }));

      // Update state immediately to show loading overlays
      // Use functional update to avoid stale closure issues
      const filesWithLoading = [...files, ...tempFiles];
      setFiles(filesWithLoading);
      // Don't call onFilesChange here - wait until processing is complete to avoid duplicates

      // Process files (create previews) - this simulates the "upload" process
      const uploadFiles: UploadFile[] = await Promise.all(
        tempFiles.map(async (tempFile, index) => {
          // Simulate processing delay for better UX (like binaz.az)
          await new Promise(resolve => setTimeout(resolve, 300 + index * 100));

          // Create preview
          const preview = await createPreview(tempFile.file);

          // Return final file (ready for actual upload on form submit)
          return {
            ...tempFile,
            preview,
            uploadStatus: 'pending' as const, // Ready for upload on form submit
          };
        })
      );

      // Update with final files (previews ready, status pending)
      // Use functional update to get the latest state and replace temp files with processed ones
      setFiles(prev => {
        // Get IDs of the files we just processed
        const processedIds = new Set(uploadFiles.map(f => f.id));
        // Keep existing files that aren't being replaced, then add processed files
        const existingFiles = prev.filter(f => !processedIds.has(f.id));
        return [...existingFiles, ...uploadFiles];
      });

      // Only call onFilesChange ONCE after processing is complete
      // Use the files we know are final (existing + newly processed)
      const finalFiles = [...files, ...uploadFiles];
      onFilesChange?.(finalFiles);

      // Auto-upload if enabled and listingId is available
      if (autoUpload && listingId) {
        uploadFiles.forEach((uploadFile) => {
          uploadSingleFile(uploadFile, listingId);
        });
      }
    },
    [files, maxFiles, minFiles, validationOptions, createPreview, autoUpload, listingId, onUploadError, onFilesChange]
  );

  /**
   * Uploads a single file
   */
  const uploadSingleFile = useCallback(
    async (uploadFile: UploadFile, listingId: string) => {
      // Update status to uploading
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? { ...f, uploadStatus: 'uploading', uploadProgress: 0 }
            : f
        )
      );

      try {
        const result = await uploadFileMethod(
          uploadFile.file,
          listingId,
          (progress) => {
            // Update progress
            setFiles((prev) =>
              prev.map((f) =>
                f.id === uploadFile.id
                  ? { ...f, uploadProgress: progress }
                  : f
              )
            );
          }
        );

        // Update status based on result
        setFiles((prev) =>
          prev.map((f) =>
            f.id === uploadFile.id
              ? {
                  ...f,
                  uploadStatus: result.success ? 'completed' : 'error',
                  uploadProgress: result.success ? 100 : 0,
                  uploadError: result.error,
                  mediaId: result.mediaId,
                }
              : f
          )
        );
      } catch (error: any) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === uploadFile.id
              ? {
                  ...f,
                  uploadStatus: 'error',
                  uploadError: error.message || 'Upload failed',
                }
              : f
          )
        );
      }
    },
    []
  );

  /**
   * Removes a file
   */
  const removeFile = useCallback(
    (id: string) => {
      setFiles((prev) => {
        const updated = prev.filter((f) => f.id !== id);
        onFilesChange?.(updated);
        return updated;
      });
    },
    [onFilesChange]
  );

  /**
   * Reorders files (for drag and drop sorting)
   */
  const reorderFiles = useCallback(
    (startIndex: number, endIndex: number) => {
      setFiles((prev) => {
        const result = Array.from(prev);
        const [removed] = result.splice(startIndex, 1);
        result.splice(endIndex, 0, removed);
        onFilesChange?.(result);
        return result;
      });
    },
    [onFilesChange]
  );

  /**
   * Sets a file as the main image (moves to first position)
   */
  const setMainImage = useCallback(
    (id: string) => {
      setFiles((prev) => {
        const fileIndex = prev.findIndex((f) => f.id === id);
        if (fileIndex === -1 || fileIndex === 0) return prev;

        const result = Array.from(prev);
        const [moved] = result.splice(fileIndex, 1);
        result.unshift(moved);
        onFilesChange?.(result);
        return result;
      });
    },
    [onFilesChange]
  );

  /**
   * Handles drag and drop
   */
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const droppedFiles = Array.from(e.dataTransfer.files).filter((file) =>
        file.type.startsWith('image/')
      );

      if (droppedFiles.length > 0) {
        addFiles(droppedFiles);
      }
    },
    [addFiles]
  );

  /**
   * Handles file input change
   */
  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      if (selectedFiles.length > 0) {
        addFiles(selectedFiles);
      }
      // Reset input
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    },
    [addFiles]
  );

  /**
   * Opens file picker
   */
  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  /**
   * Clears all files
   */
  const clearFiles = useCallback(() => {
    setFiles([]);
    setValidationError(null);
    onFilesChange?.([]);
  }, [onFilesChange]);

  /**
   * Gets main image (first file)
   */
  const mainImage = files[0] || null;

  /**
   * Gets other images (all except first)
   */
  const otherImages = files.slice(1);

  /**
   * Checks if can add more files
   */
  const canAddMore = files.length < maxFiles;

  /**
   * Validates minimum files requirement (for form submission)
   * This should be called on form submit to check if minimum files are selected
   */
  const validateMinFiles = useCallback((): FileValidationResult => {
    if (files.length < minFiles) {
      return {
        valid: false,
        error: `Kifayət qədər fayl seçilməyib. Minimum: ${minFiles} fayl`,
      };
    }
    return { valid: true };
  }, [files.length, minFiles]);

  return {
    files,
    isDragging,
    validationError, // Only show other validation errors (not minFiles by default)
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
    clearFiles,
    uploadSingleFile,
    validateMinFiles, // Export for form submission validation
  };
}
