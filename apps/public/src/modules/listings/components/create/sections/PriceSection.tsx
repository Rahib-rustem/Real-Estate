import { ListingType } from '@apartments/shared';
import type { CreateListingFormData, RentalType } from '../../../types';

interface PriceSectionProps {
  listingType: ListingType;
  rentalType: RentalType;
  setRentalType: (type: RentalType) => void;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  setRentalTypeInForm: (type: RentalType) => void;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function PriceSection({
  listingType,
  rentalType,
  setRentalType,
  formData,
  setFormData,
  setRentalTypeInForm,
  fieldErrors = {},
  setFieldErrors,
}: PriceSectionProps) {
  const clearFieldError = (field: string) => {
    if (setFieldErrors) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };
  return (
    <>
      {/* Additional Information */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Əlavə məlumat
        </label>
        <textarea
          rows={6}
          maxLength={3000}
          value={formData.additionalInfo || ''}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, additionalInfo: e.target.value }))
          }
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          placeholder="Daşınmaz əmlak barədə ətraflı məlumatı qeyd edin. Telefon nömrənizi, e-mail və şirkət şərtlərini qeyd etməyin."
        />
        <p className="mt-2 text-sm text-gray-500">
          {3000 - (formData.additionalInfo?.length || 0)} simvol qalıb
        </p>
      </div>

      {/* Price */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Qiymət <span className="text-red-500">*</span>
        </label>
        
        {/* Rental Period Options (only for Rent) */}
        {listingType === ListingType.RENT && (
          <div data-field-error="rentalType" className="mb-4">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  clearFieldError('rentalType');
                  setRentalType('long_term');
                  setRentalTypeInForm('long_term');
                }}
                className={`px-6 py-3 rounded-lg font-semibold ${
                  rentalType === 'long_term'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Uzunmüddətli
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFieldError('rentalType');
                  setRentalType('daily');
                  setRentalTypeInForm('daily');
                }}
                className={`px-6 py-3 rounded-lg font-semibold ${
                  rentalType === 'daily'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Günlük
              </button>
            </div>
            {fieldErrors.rentalType && (
              <p className="mt-2 text-sm text-red-600">{fieldErrors.rentalType}</p>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <div data-field-error="price" className="flex-1">
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.price || ''}
              onChange={(e) => {
                clearFieldError('price');
                setFormData((prev) => ({
                  ...prev,
                  price: parseFloat(e.target.value) || 0,
                }));
              }}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                fieldErrors.price ? 'border-red-500' : 'border-gray-200'
              }`}
              placeholder="Qiymət, ₼"
            />
            {fieldErrors.price && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.price}</p>
            )}
          </div>
        </div>
        
        {/* Sale Checkboxes (only for Sale) */}
        {listingType === ListingType.SALE && (
          <div className="mt-4 flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.hasTitleDeed || false}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, hasTitleDeed: e.target.checked }))
                }
                className="w-5 h-5"
              />
              <span className="text-gray-700">Çıxarış var</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.hasMortgage || false}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, hasMortgage: e.target.checked }))
                }
                className="w-5 h-5"
              />
              <span className="text-gray-700">İpoteka var</span>
            </label>
          </div>
        )}
      </div>
    </>
  );
}

