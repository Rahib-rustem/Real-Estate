import { useI18n } from '@/shared/contexts/I18nContext';
import { GooglePlacesAutocomplete } from '@/shared/components/GooglePlacesAutocomplete';
import { GoogleMap } from '@/shared/components/GoogleMap';
import type { City, District, Township } from '@/shared/libs/api';
import type { CreateListingFormData } from '../../../types';
import { Button, Select } from '@/design-system';
import { Stack } from '@/design-system/layouts';

interface LocationSectionProps {
  cities: City[];
  districts: District[];
  townships: Township[];
  selectedCityId: string;
  setSelectedCityId: (id: string) => void;
  selectedDistrictId: string;
  setSelectedDistrictId: (id: string) => void;
  selectedTownshipId: string;
  setSelectedTownshipId: (id: string) => void;
  showMap: boolean;
  setShowMap: (show: boolean) => void;
  selectedLocation: { lat: number; lng: number } | null;
  setSelectedLocation: (location: { lat: number; lng: number } | null) => void;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function LocationSection({
  cities,
  districts,
  townships,
  selectedCityId,
  setSelectedCityId,
  selectedDistrictId,
  setSelectedDistrictId,
  selectedTownshipId,
  setSelectedTownshipId,
  showMap,
  setShowMap,
  selectedLocation,
  setSelectedLocation,
  formData,
  setFormData,
  fieldErrors = {},
  setFieldErrors,
}: LocationSectionProps) {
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
  return (
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-6">{t('filter.location')} *</h3>
      <Stack gap={4}>
        {/* City */}
        <div data-field-error="address.city">
        <Select
          label={t('common.city')}
          required
          value={selectedCityId}
          onChange={(e) => {
            clearFieldError('address.city');
            const cityId = e.target.value;
            setSelectedCityId(cityId);
            const selectedCity = cities.find(c => c.id === cityId);
            setFormData((prev) => ({
              ...prev,
              address: { ...prev.address, city: selectedCity?.name || '' },
            }));
          }}
          options={[
            { value: '', label: t('common.select') },
            ...cities.map((city) => ({
              value: city.id,
              label: city.name,
            })),
          ]}
          error={fieldErrors['address.city']}
        />
      </div>

      {/* District - Show only if city has districts */}
      {districts.length > 0 && (
        <div data-field-error="district">
          <Select
            label={t('common.district')}
            required
            value={selectedDistrictId}
            onChange={(e) => {
              clearFieldError('district');
              const districtId = e.target.value;
              setSelectedDistrictId(districtId);
              const selectedDistrict = districts.find(d => d.id === districtId);
              setFormData((prev) => ({
                ...prev,
                district: selectedDistrict?.name || '',
              }));
            }}
            options={[
              { value: '', label: t('common.select') },
              ...districts.map((district) => ({
                value: district.id,
                label: district.name,
              })),
            ]}
            error={fieldErrors.district}
          />
        </div>
      )}

      {/* Township - Show only if a district is selected AND that district has townships */}
      {selectedDistrictId && townships.length > 0 && (
        <div data-field-error="township">
          <Select
            label={t('common.township')}
            required
            value={selectedTownshipId}
            onChange={(e) => {
              clearFieldError('township');
              setSelectedTownshipId(e.target.value);
              const selectedTownship = townships.find(t => t.id === e.target.value);
              // Store township name in formData if needed
              setFormData((prev) => ({
                ...prev,
                // Add township to formData if your API expects it
              }));
            }}
            options={[
              { value: '', label: t('common.select') },
              ...townships.map((township) => ({
                value: township.id,
                label: township.name,
              })),
            ]}
            error={fieldErrors.township}
          />
        </div>
      )}

      {/* Address */}
      <div data-field-error="address.street">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          {t('listings.addressExact')} <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <GooglePlacesAutocomplete
          value={formData.address.street || ''}
          onChange={(value) => {
            clearFieldError('address.street');
            setFormData((prev) => ({
              ...prev,
              address: { ...prev.address, street: value },
            }));
          }}
          onPlaceSelect={(place) => {
            clearFieldError('address.street');
            setFormData((prev) => ({
              ...prev,
              address: {
                ...prev.address,
                street: place.formattedAddress || place.name,
                lat: place.lat,
                lng: place.lng,
              },
            }));
            setSelectedLocation({ lat: place.lat, lng: place.lng });
            setShowMap(true);
          }}
          placeholder={t('listings.addressSearchPlaceholder')}
          className="mb-2"
        />
        </div>
        {fieldErrors['address.street'] && (
          <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {fieldErrors['address.street']}
          </p>
        )}
        {!fieldErrors['address.street'] && (
          <p className="text-xs text-gray-500 mt-1.5">
            {t('listings.addressHint')}
          </p>
        )}
      </div>

      {/* Map */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <label className="block text-sm font-semibold text-gray-700">
            {t('listings.selectLocationOnMap')}
          </label>
          {!showMap && (
            <Button
              type="button"
              variant="link"
              onClick={() => setShowMap(true)}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              {t('listings.openMap')}
            </Button>
          )}
          {showMap && (
            <Button
              type="button"
              variant="link"
              onClick={() => setShowMap(false)}
              className="text-sm text-gray-600 hover:text-gray-700 font-medium transition-colors"
            >
              {t('listings.closeMap')}
            </Button>
          )}
        </div>
        {showMap ? (
          <GoogleMap
            onLocationSelect={(location) => {
              // Only update coordinates, do NOT change the address field
              setFormData((prev) => ({
                ...prev,
                address: {
                  ...prev.address,
                  lat: location.lat,
                  lng: location.lng,
                },
              }));
              setSelectedLocation({ lat: location.lat, lng: location.lng });
            }}
            initialCenter={
              selectedLocation || (formData.address.lat && formData.address.lng)
                ? selectedLocation || { lat: formData.address.lat!, lng: formData.address.lng! }
                : { lat: 40.4093, lng: 49.8671 }
            }
            markerPosition={selectedLocation || (formData.address.lat && formData.address.lng ? { lat: formData.address.lat, lng: formData.address.lng } : null)}
            height="400px"
          />
        ) : (
          <div className="w-full h-64 border-2 border-gray-200 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center">
            <div className="text-center">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p className="text-sm text-gray-500">{t('map.openMapToSelectLocation')}</p>
            </div>
          </div>
        )}
      </div>
      </Stack>
    </div>
  );
}

