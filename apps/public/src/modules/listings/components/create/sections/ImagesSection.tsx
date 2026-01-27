'use client';

import { FileUploadView, type UploadFile } from '@/shared/components';
import type { CreateListingFormData } from '../../../types';

interface ImagesSectionProps {
  isSimplifiedForm: boolean;
  isOfficeForm: boolean;
  isObjectForm: boolean;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  handleImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleRemoveImage: (index: number) => void;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function ImagesSection({
  isSimplifiedForm,
  isOfficeForm,
  isObjectForm,
  formData,
  setFormData,
  handleImageChange,
  handleRemoveImage,
  fieldErrors = {},
  setFieldErrors,
}: ImagesSectionProps) {
  const minImages = isSimplifiedForm 
    ? 1 
    : isOfficeForm || isObjectForm
      ? 3 
      : 4;

  // Convert UploadFile[] to File[] and sync with form data
  const handleFilesChange = (uploadFiles: UploadFile[]) => {
    // Convert UploadFile[] to File[] maintaining the order
    const files = uploadFiles.map(uf => uf.file);
    
    const currentImages = formData.images || [];
    
    // Check if files were added (new files not in currentImages)
    const newFiles = files.filter(
      newFile => !currentImages.some(
        existingFile => 
          existingFile.name === newFile.name && 
          existingFile.size === newFile.size &&
          Math.abs((existingFile.lastModified || 0) - (newFile.lastModified || 0)) < 1000 // Same file if within 1 second
      )
    );
    
    if (newFiles.length > 0) {
      // New files added - use the existing handler
      const dataTransfer = new DataTransfer();
      newFiles.forEach(f => dataTransfer.items.add(f));
      
      const syntheticEvent = {
        target: {
          files: dataTransfer.files,
        },
      } as React.ChangeEvent<HTMLInputElement>;
      
      handleImageChange(syntheticEvent);
    } else {
      // Files were reordered or removed - sync the order/removal
      // Map uploadFiles to existing files in formData, maintaining order
      const syncedFiles = files.map(uploadFile => {
        // Find matching file in current images by name, size, and lastModified
        const match = currentImages.find(
          img => 
            img.name === uploadFile.name && 
            img.size === uploadFile.size &&
            Math.abs((img.lastModified || 0) - (uploadFile.lastModified || 0)) < 1000
        );
        return match || uploadFile; // Use existing file object if found, otherwise use new one
      });
      
      // Update formData with synced files (maintains order and handles removals)
      setFormData(prev => ({
        ...prev,
        images: syncedFiles,
      }));
    }
  };

  return (
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-4">
        Şəkil <span className="text-red-500">*</span>
      </h3>
      
      <div className="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 text-red-600 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-red-800 font-semibold mb-1">Qadağandır!</p>
            <p className="text-sm text-red-700">
              Skrinşotlar, çərçivəli fotolar, loqo və ya yazılar olan fotolar, bulanıq fotolar.
            </p>
          </div>
        </div>
      </div>

      {/* Advanced File Upload Component with Drag & Drop */}
      <FileUploadView
        maxFiles={30}
        minFiles={minImages}
        validationOptions={{
          maxSize: 10 * 1024 * 1024, // 10MB
          allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
        }}
        onFilesChange={(uploadFiles) => {
          handleFilesChange(uploadFiles);
          
          // Clear errors when files are added
          if (setFieldErrors && fieldErrors.images) {
            setFieldErrors(prev => {
              const newErrors = { ...prev };
              delete newErrors.images;
              return newErrors;
            });
          }
        }}
        onUploadError={(error) => {
          if (setFieldErrors) {
            setFieldErrors(prev => ({
              ...prev,
              images: error,
            }));
          }
        }}
      />

      {/* Display validation errors */}
      {fieldErrors.images && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600 flex items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {fieldErrors.images}
          </p>
        </div>
      )}
    </div>
  );
}

