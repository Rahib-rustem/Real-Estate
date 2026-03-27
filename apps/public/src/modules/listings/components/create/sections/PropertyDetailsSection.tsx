import type { CreateListingFormData } from '../../../types';
import { Input, Button } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { cn } from '@/design-system/utils';

interface PropertyDetailsSectionProps {
  isSimplifiedForm: boolean;
  isLandForm: boolean;
  isHouseForm: boolean;
  isOfficeForm: boolean;
  isObjectForm: boolean;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function PropertyDetailsSection({
  isSimplifiedForm,
  isLandForm,
  isHouseForm,
  isOfficeForm,
  isObjectForm,
  formData,
  setFormData,
  fieldErrors = {},
  setFieldErrors,
}: PropertyDetailsSectionProps) {
  const parseOptionalInt = (raw: string): number | undefined => {
    if (raw === '' || raw === '-') return undefined;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) ? undefined : n;
  };

  const parseOptionalFloat = (raw: string): number | undefined => {
    if (raw === '' || raw === '-') return undefined;
    const n = Number.parseFloat(raw);
    return Number.isNaN(n) ? undefined : n;
  };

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
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-6">Əmlak haqqında *</h3>
      
      {/* Office Type Selector - Only for Office */}
      {isOfficeForm && (
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            Ofis növü
          </label>
          <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1 flex-wrap">
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'business_center' }))
              }
              className={cn(
                "px-6 py-2.5 rounded-md transition-all",
                formData.officeType === 'business_center'
                  ? "bg-blue-600 text-white shadow-sm" 
                  : "text-gray-700 hover:bg-white hover:text-gray-900"
              )}
            >
              Biznes mərkəzi
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'house_apartment' }))
              }
              className={cn(
                "px-6 py-2.5 rounded-md transition-all",
                formData.officeType === 'house_apartment'
                  ? "bg-blue-600 text-white shadow-sm" 
                  : "text-gray-700 hover:bg-white hover:text-gray-900"
              )}
            >
              Ev/Mənzil
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'villa' }))
              }
              className={cn(
                "px-6 py-2.5 rounded-md transition-all",
                formData.officeType === 'villa'
                  ? "bg-blue-600 text-white shadow-sm" 
                  : "text-gray-700 hover:bg-white hover:text-gray-900"
              )}
            >
              Villa
            </Button>
          </div>
        </div>
      )}
      
      <Stack gap={4}>
        <div className={`grid gap-4 ${
          isSimplifiedForm 
            ? 'grid-cols-1' 
            : isHouseForm 
              ? 'grid-cols-1 md:grid-cols-3' 
              : isOfficeForm || isObjectForm
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
        }`}>
          {/* Room Count */}
          {!isSimplifiedForm && !isObjectForm && (
            <div data-field-error="roomCount">
              <Input
                type="number"
                min={0}
                label="Otaq sayı"
                required={!isHouseForm}
                value={formData.roomCount?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('roomCount');
                  setFormData((prev) => ({
                    ...prev,
                    roomCount: parseOptionalInt(e.target.value),
                  }));
                }}
                error={fieldErrors.roomCount}
              />
            </div>
          )}

          {/* Area - Hide for Land (show sot instead) */}
          {!isLandForm && (
            <div data-field-error="area">
              <Input
                type="number"
                min={0}
                step={0.01}
                label="Sahə, m²"
                required
                value={formData.area?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('area');
                  setFormData((prev) => ({
                    ...prev,
                    area: parseOptionalFloat(e.target.value),
                  }));
                }}
                error={fieldErrors.area}
              />
            </div>
          )}

          {/* Land Area in Sot - For Land category */}
          {isLandForm && (
            <div data-field-error="landAreaSot">
              <Input
                type="number"
                min={0}
                step={0.01}
                label="Sahə, sot"
                required
                value={formData.landAreaSot?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('landAreaSot');
                  setFormData((prev) => ({
                    ...prev,
                    landAreaSot: parseOptionalFloat(e.target.value),
                  }));
                }}
                error={fieldErrors.landAreaSot}
              />
            </div>
          )}

          {/* Land Area in Sot - Only for Houses */}
          {isHouseForm && (
            <div data-field-error="landAreaSot">
              <Input
                type="number"
                min={0}
                step={0.01}
                label="Torpağın sahəsi, sot"
                required
                value={formData.landAreaSot?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('landAreaSot');
                  setFormData((prev) => ({
                    ...prev,
                    landAreaSot: parseFloat(e.target.value) || undefined,
                  }));
                }}
                error={fieldErrors.landAreaSot}
              />
            </div>
          )}

          {/* Floor - Hide for Garage, Land, Houses, Office, and Object */}
          {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
            <div data-field-error="floor">
              <Input
                type="number"
                min={0}
                label="Mərtəbə"
                required
                value={formData.floor?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('floor');
                  setFormData((prev) => ({
                    ...prev,
                    floor: parseOptionalInt(e.target.value),
                  }));
                }}
                error={fieldErrors.floor}
              />
            </div>
          )}

          {/* Total Floors - Hide for Garage, Land, Houses, Office, and Object */}
          {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
            <div data-field-error="totalFloors">
              <Input
                type="number"
                min={0}
                label="Mərtəbələrin sayı"
                required
                value={formData.totalFloors?.toString() || ''}
                onChange={(e) => {
                  clearFieldError('totalFloors');
                  setFormData((prev) => ({
                    ...prev,
                    totalFloors: parseOptionalInt(e.target.value),
                  }));
                }}
                error={fieldErrors.totalFloors}
              />
            </div>
          )}
        </div>

        {/* Renovation Status - Hide only for Garage and Land */}
        {!isSimplifiedForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Təmir vəziyyəti
            </label>
            <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, renovationStatus: 'renovated' }))
                }
                className={cn(
                  "px-6 py-2.5 rounded-md transition-all",
                  formData.renovationStatus === 'renovated'
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "text-gray-700 hover:bg-white hover:text-gray-900"
                )}
              >
                Təmirli
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, renovationStatus: 'not_renovated' }))
                }
                className={cn(
                  "px-6 py-2.5 rounded-md transition-all",
                  formData.renovationStatus === 'not_renovated'
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "text-gray-700 hover:bg-white hover:text-gray-900"
                )}
              >
                Təmirsiz
              </Button>
            </div>
          </div>
        )}
      </Stack>
    </div>
  );
}
