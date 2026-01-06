import { GooglePlacesAutocomplete } from '@/shared/components/GooglePlacesAutocomplete';
import { GoogleMap } from '@/shared/components/GoogleMap';
import type { City, District, Township } from '@/shared/libs/api';
import type { CreateListingFormData } from '../../../types';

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
      {/* City */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Şəhər <span className="text-red-500">*</span>
        </label>
        <div data-field-error="address.city">
          <select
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
            className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white ${
              fieldErrors['address.city'] ? 'border-red-500' : 'border-gray-200'
            }`}
          >
            <option value="">Seçin</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
          {fieldErrors['address.city'] && (
            <p className="mt-1 text-sm text-red-600">{fieldErrors['address.city']}</p>
          )}
        </div>
      </div>

      {/* District - Show only if city has districts */}
      {districts.length > 0 && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Rayon <span className="text-red-500">*</span>
          </label>
          <div data-field-error="district">
            <select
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
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white ${
                fieldErrors.district ? 'border-red-500' : 'border-gray-200'
              }`}
            >
              <option value="">Seçin</option>
              {districts.map((district) => (
                <option key={district.id} value={district.id}>
                  {district.name}
                </option>
              ))}
            </select>
            {fieldErrors.district && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.district}</p>
            )}
          </div>
        </div>
      )}

      {/* Township - Show only if a district is selected AND that district has townships */}
      {selectedDistrictId && townships.length > 0 && (
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Qəsəbə <span className="text-red-500">*</span>
          </label>
          <div data-field-error="township">
            <select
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
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white ${
                fieldErrors.township ? 'border-red-500' : 'border-gray-200'
              }`}
            >
              <option value="">Seçin</option>
              {townships.map((township) => (
                <option key={township.id} value={township.id}>
                  {township.name}
                </option>
              ))}
            </select>
            {fieldErrors.township && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.township}</p>
            )}
          </div>
        </div>
      )}

      {/* Address */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Ünvan (dəqiq yerləşmə) <span className="text-red-500">*</span>
        </label>
        <div data-field-error="address.street">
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
            placeholder="Ünvan axtarın və ya əl ilə daxil edin"
            className="mb-2"
          />
          {fieldErrors['address.street'] && (
            <p className="mt-1 text-sm text-red-600">{fieldErrors['address.street']}</p>
          )}
          {!fieldErrors['address.street'] && (
            <p className="text-xs text-gray-500">
              Google autocomplete istifadə edin və ya ünvanı əl ilə daxil edin
            </p>
          )}
        </div>
      </div>

      {/* Map */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="block text-sm font-semibold text-gray-700">
            Xəritədə yerləşmə seçin
          </label>
          {!showMap && (
            <button
              type="button"
              onClick={() => setShowMap(true)}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Xəritəni aç
            </button>
          )}
          {showMap && (
            <button
              type="button"
              onClick={() => setShowMap(false)}
              className="text-sm text-gray-600 hover:text-gray-700 font-medium"
            >
              Xəritəni bağla
            </button>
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
              <p className="text-sm text-gray-500">Xəritədə yerləşmə seçmək üçün xəritəni açın</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

