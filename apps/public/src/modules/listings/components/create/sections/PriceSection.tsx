import { ListingType } from '@/lib/apartments-shared';
import type { CreateListingFormData, RentalType } from '../../../types';
import { Button, Input, TextArea, Checkbox } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { cn } from '@/design-system/utils';
import { useI18n } from '@/shared/contexts/I18nContext';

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
  const { t } = useI18n();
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
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-6">{t('listings.priceAndInfo')} *</h3>
      <Stack gap={6}>
        {/* Additional Information */}
        <TextArea
          label={t('listings.additionalInfo')}
          rows={6}
          maxLength={3000}
          value={formData.additionalInfo || ''}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, additionalInfo: e.target.value }))
          }
          placeholder={t('listings.additionalInfoPlaceholder')}
          helperText={t('listings.charsRemaining').replace('{{count}}', String(characterCount))}
        />

        {/* Price Section */}
        <div>
          {/* Rental Period Options (only for Rent) */}
          {listingType === ListingType.RENT && (
            <div data-field-error="rentalType" className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                {t('listings.rentalPeriod')} <span className="text-error-500">*</span>
              </label>
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    clearFieldError('rentalType');
                    setRentalType('long_term');
                    setRentalTypeInForm('long_term');
                  }}
                  className={cn(
                    "px-6 py-2.5 rounded-md transition-all",
                    rentalType === 'long_term'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listings.longTerm')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    clearFieldError('rentalType');
                    setRentalType('daily');
                    setRentalTypeInForm('daily');
                  }}
                  className={cn(
                    "px-6 py-2.5 rounded-md transition-all",
                    rentalType === 'daily'
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listings.daily')}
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
              label={t('common.price')}
              required
              value={formData.price?.toString() || ''}
              onChange={(e) => {
                clearFieldError('price');
                setFormData((prev) => ({
                  ...prev,
                  price: parseFloat(e.target.value) || 0,
                }));
              }}
              placeholder="0"
              error={fieldErrors.price}
              rightElement={<span className="text-gray-600 font-semibold pr-1">₼</span>}
            />
          </div>

          {/* Sale Checkboxes (only for Sale) */}
          {listingType === ListingType.SALE && (
            <div className="mt-6 flex flex-wrap gap-6">
              <Checkbox
                label={t('listings.hasTitleDeed')}
                checked={formData.hasTitleDeed || false}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, hasTitleDeed: e.target.checked }))
                }
              />
              <Checkbox
                label={t('listings.hasMortgage')}
                checked={formData.hasMortgage || false}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, hasMortgage: e.target.checked }))
                }
              />
            </div>
          )}
        </div>
      </Stack>
    </div>
  );
}
