import type { CreateListingFormData } from '../../../types';

interface ImagesSectionProps {
  isSimplifiedForm: boolean;
  isOfficeForm: boolean;
  isObjectForm: boolean;
  formData: CreateListingFormData;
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
  handleImageChange,
  handleRemoveImage,
  fieldErrors = {},
  setFieldErrors,
}: ImagesSectionProps) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        Şəkil <span className="text-red-500">*</span>
      </label>
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <p className="text-red-700 font-semibold mb-2">Qadağandır!</p>
        <p className="text-sm text-red-600">
          Skrinşotlar, çərçivəli fotolar, loqo və ya yazılar olan fotolar, bulanıq fotolar.
        </p>
      </div>

      {/* Image Upload Area */}
      <div data-field-error="images" className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleImageChange}
          className="hidden"
          id="image-upload"
        />
        <label
          htmlFor="image-upload"
          className="cursor-pointer flex flex-col items-center"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <span className="text-gray-700 font-semibold">Şəkil əlavə etmək</span>
        </label>
      </div>

      <p className="mb-4 text-sm text-gray-500">
        Minimum {
          isSimplifiedForm 
            ? '1' 
            : isOfficeForm || isObjectForm
              ? '3' 
              : '4'
        } şəkil, maksimum 30 şəkil
      </p>
      {fieldErrors.images && (
        <p className="mb-4 text-sm text-red-600">{fieldErrors.images}</p>
      )}

      {/* Image Previews */}
      {formData.images && formData.images.length > 0 && (
        <div className="mt-4">
          <p className="text-sm text-green-600 font-medium mb-3">
            {formData.images.length} şəkil seçildi
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {formData.images.map((image, index) => (
              <div key={index} className="relative group">
                <div className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
                  <img
                    src={URL.createObjectURL(image)}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {/* Remove button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="absolute top-2 right-2 w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    aria-label="Remove image"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  {/* Primary badge */}
                  {index === 0 && (
                    <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                      Əsas
                    </div>
                  )}
                </div>
                <p className="mt-1 text-xs text-gray-500 truncate">{image.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

