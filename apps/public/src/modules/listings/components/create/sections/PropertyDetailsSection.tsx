import type { CreateListingFormData } from '../../../types';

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
    <div className="border-t-2 border-gray-100 pt-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Əmlak haqqında *</h3>
      
      {/* Office Type Selector - Only for Office */}
      {isOfficeForm && (
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Ofis növü
          </label>
          <div className="flex gap-4 flex-wrap">
            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'business_center' }))
              }
              className={`px-6 py-3 rounded-lg font-semibold ${
                formData.officeType === 'business_center'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Biznes mərkəzi
            </button>
            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'house_apartment' }))
              }
              className={`px-6 py-3 rounded-lg font-semibold ${
                formData.officeType === 'house_apartment'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Ev/Mənzil
            </button>
            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({ ...prev, officeType: 'villa' }))
              }
              className={`px-6 py-3 rounded-lg font-semibold ${
                formData.officeType === 'villa'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Villa
            </button>
          </div>
        </div>
      )}
      
      <div className={`grid gap-4 ${
        isSimplifiedForm 
          ? 'grid-cols-1' 
          : isHouseForm 
            ? 'grid-cols-1 md:grid-cols-3' 
            : isOfficeForm || isObjectForm
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-2 md:grid-cols-4'
      }`}>
        {/* Room Count */}
        {!isSimplifiedForm && !isOfficeForm && !isObjectForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Otaq sayı {!isHouseForm && <span className="text-red-500">*</span>}
            </label>
            <div data-field-error="roomCount">
              <input
                type="number"
                min="0"
                value={formData.roomCount || ''}
                onChange={(e) => {
                  clearFieldError('roomCount');
                  setFormData((prev) => ({
                    ...prev,
                    roomCount: parseInt(e.target.value) || undefined,
                  }));
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  fieldErrors.roomCount ? 'border-red-500' : 'border-gray-200'
                }`}
              />
              {fieldErrors.roomCount && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.roomCount}</p>
              )}
            </div>
          </div>
        )}

        {/* Area - Hide for Land (show sot instead) */}
        {!isLandForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sahə, m² <span className="text-red-500">*</span>
            </label>
            <div data-field-error="area">
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.area || ''}
                onChange={(e) => {
                  clearFieldError('area');
                  setFormData((prev) => ({
                    ...prev,
                    area: parseFloat(e.target.value) || undefined,
                  }));
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  fieldErrors.area ? 'border-red-500' : 'border-gray-200'
                }`}
              />
              {fieldErrors.area && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.area}</p>
              )}
            </div>
          </div>
        )}

        {/* Land Area in Sot - For Land category */}
        {isLandForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sahə, sot <span className="text-red-500">*</span>
            </label>
            <div data-field-error="landAreaSot">
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.landAreaSot || ''}
                onChange={(e) => {
                  clearFieldError('landAreaSot');
                  setFormData((prev) => ({
                    ...prev,
                    landAreaSot: parseFloat(e.target.value) || undefined,
                  }));
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  fieldErrors.landAreaSot ? 'border-red-500' : 'border-gray-200'
                }`}
              />
              {fieldErrors.landAreaSot && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.landAreaSot}</p>
              )}
            </div>
          </div>
        )}

        {/* Land Area in Sot - Only for Houses */}
        {isHouseForm && (
          <div data-field-error="landAreaSot">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Torpağın sahəsi, sot <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.landAreaSot || ''}
              onChange={(e) => {
                clearFieldError('landAreaSot');
                setFormData((prev) => ({
                  ...prev,
                  landAreaSot: parseFloat(e.target.value) || undefined,
                }));
              }}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                fieldErrors.landAreaSot ? 'border-red-500' : 'border-gray-200'
              }`}
            />
            {fieldErrors.landAreaSot && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.landAreaSot}</p>
            )}
          </div>
        )}

        {/* Floor - Hide for Garage, Land, Houses, Office, and Object */}
        {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Mərtəbə <span className="text-red-500">*</span>
            </label>
            <div data-field-error="floor">
              <input
                type="number"
                min="0"
                value={formData.floor || ''}
                onChange={(e) => {
                  clearFieldError('floor');
                  setFormData((prev) => ({
                    ...prev,
                    floor: parseInt(e.target.value) || undefined,
                  }));
                }}
                className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                  fieldErrors.floor ? 'border-red-500' : 'border-gray-200'
                }`}
              />
              {fieldErrors.floor && (
                <p className="mt-1 text-sm text-red-600">{fieldErrors.floor}</p>
              )}
            </div>
          </div>
        )}

        {/* Total Floors - Hide for Garage, Land, Houses, Office, and Object */}
        {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Mərtəbələrin sayı <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={formData.totalFloors || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  totalFloors: parseInt(e.target.value) || undefined,
                }))
              }
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {/* Renovation Status - Hide only for Garage and Land */}
      {!isSimplifiedForm && (
        <div className="mt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Təmir
          </label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({ ...prev, renovationStatus: 'renovated' }))
              }
              className={`px-6 py-3 rounded-lg font-semibold ${
                formData.renovationStatus === 'renovated'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Təmirli
            </button>
            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({ ...prev, renovationStatus: 'not_renovated' }))
              }
              className={`px-6 py-3 rounded-lg font-semibold ${
                formData.renovationStatus === 'not_renovated'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Təmirsiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

