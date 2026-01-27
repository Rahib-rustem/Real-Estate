# FileUpload Integration Example

## Integrating with CreateListingView

Here's how to integrate the FileUpload component with the listing create form:

### Step 1: Update ImagesSection Component

Replace the existing `ImagesSection.tsx` with this updated version:

```tsx
import { FileUploadView } from '@/shared/components';
import type { CreateListingFormData } from '../../../types';

interface ImagesSectionProps {
  isSimplifiedForm: boolean;
  isOfficeForm: boolean;
  isObjectForm: boolean;
  formData: CreateListingFormData;
  handleImageChange: (files: File[]) => void;
  handleRemoveImage: (index: number) => void;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function ImagesSection({
  isSimplifiedForm,
  isOfficeForm,
  isObjectForm,
  formData,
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

  const handleFilesChange = (uploadFiles: any[]) => {
    // Convert UploadFile[] to File[]
    const files = uploadFiles.map(uf => uf.file);
    handleImageChange(files);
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

      <FileUploadView
        maxFiles={30}
        minFiles={minImages}
        validationOptions={{
          maxSize: 10 * 1024 * 1024, // 10MB
          allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
        }}
        onFilesChange={handleFilesChange}
        onUploadError={(error) => {
          if (setFieldErrors) {
            setFieldErrors(prev => ({
              ...prev,
              images: error,
            }));
          }
        }}
      />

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
```

### Step 2: Update useCreateListing Hook (Optional - for auto-upload)

If you want to enable auto-upload when listing is created:

```tsx
// In useCreateListing.ts
import { FileUploadView, useFileUpload } from '@/shared/components/FileUpload';

// After listing is created:
const { files, uploadSingleFile } = useFileUpload({
  listingId: listing.id,
  autoUpload: false, // Manual control
});

// Upload files after listing creation
for (const uploadFile of files) {
  if (uploadFile.uploadStatus === 'pending') {
    await uploadSingleFile(uploadFile, listing.id);
  }
}
```

### Step 3: Handle File Removal

The FileUpload component handles removal internally, but you may want to sync with form data:

```tsx
const handleFilesChange = (uploadFiles: any[]) => {
  const files = uploadFiles.map(uf => uf.file);
  setFormData(prev => ({
    ...prev,
    images: files,
  }));
};
```

## Notes

1. **Install Dependencies**: Make sure to install `@dnd-kit` packages:
   ```bash
   npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
   ```

2. **File Format**: The component expects `File[]` in formData.images, which matches the current structure.

3. **Main Image**: The first image in the array is automatically the main image. Users can reorder by dragging.

4. **Validation**: The component handles validation automatically. Errors are shown in the drop zone.

5. **Upload States**: Each image shows its upload state (pending, uploading, completed, error).
