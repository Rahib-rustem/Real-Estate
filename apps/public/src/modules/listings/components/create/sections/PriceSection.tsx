import { ListingType } from '@apartments/shared';
import type { CreateListingFormData, RentalType } from '../../../types';
import { Button, Input, TextArea, Checkbox } from '@/design-system';
import { Stack } from '@/design-system/layouts';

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

  const characterCount = 3000 - (formData.additionalInfo?.length || 0);

  return (
    <Stack gap={6}>
      {/* Additional Information */}
      <TextArea
        label="Əlavə məlumat"
        rows={6}
        maxLength={3000}
        value={formData.additionalInfo || ''}
        onChange={(e) =>
          setFormData((prev) => ({ ...prev, additionalInfo: e.target.value }))
        }
        placeholder="Daşınmaz əmlak barədə ətraflı məlumatı qeyd edin. Telefon nömrənizi, e-mail və şirkət şərtlərini qeyd etməyin."
        helperText={`${characterCount} simvol qalıb`}
      />

      {/* Price Section */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Qiymət <span className="text-error-500">*</span>
        </label>

        {/* Rental Period Options (only for Rent) */}
        {listingType === ListingType.RENT && (
          <div data-field-error="rentalType" className="mb-4">
            <div className="flex gap-3">
              <Button
                type="button"
                variant={rentalType === 'long_term' ? 'primary' : 'outline'}
                onClick={() => {
                  clearFieldError('rentalType');
                  setRentalType('long_term');
                  setRentalTypeInForm('long_term');
                }}
              >
                Uzunmüddətli
              </Button>
              <Button
                type="button"
                variant={rentalType === 'daily' ? 'primary' : 'outline'}
                onClick={() => {
                  clearFieldError('rentalType');
                  setRentalType('daily');
                  setRentalTypeInForm('daily');
                }}
              >
                Günlük
              </Button>
            </div>
            {fieldErrors.rentalType && (
              <p className="mt-2 text-sm text-error-600">{fieldErrors.rentalType}</p>
            )}
          </div>
        )}

        {/* Price Input */}
        <div data-field-error="price">
          <Input
            type="number"
            min={0}
            step={0.01}
            value={formData.price || ''}
            onChange={(e) => {
              clearFieldError('price');
              setFormData((prev) => ({
                ...prev,
                price: parseFloat(e.target.value) || 0,
              }));
            }}
            placeholder="Qiymət, ₼"
            error={fieldErrors.price}
            rightElement={<span className="text-gray-500 font-medium">₼</span>}
          />
        </div>

        {/* Sale Checkboxes (only for Sale) */}
        {listingType === ListingType.SALE && (
          <div className="mt-4 flex flex-wrap gap-6">
            <Checkbox
              label="Çıxarış var"
              checked={formData.hasTitleDeed || false}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, hasTitleDeed: e.target.checked }))
              }
            />
            <Checkbox
              label="İpoteka var"
              checked={formData.hasMortgage || false}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, hasMortgage: e.target.checked }))
              }
            />
          </div>
        )}
      </div>
    </Stack>
  );
}
