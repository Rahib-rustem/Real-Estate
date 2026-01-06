import type { CreateListingFormData, OwnerType } from '../../../types';
import { formatPhoneNumber } from '../../../utils/phoneFormatter';

interface ContactSectionProps {
  loggedIn: boolean;
  currentUser: any;
  ownerType: OwnerType;
  setOwnerType: (type: OwnerType) => void;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

export function ContactSection({
  loggedIn,
  currentUser,
  ownerType,
  setOwnerType,
  formData,
  setFormData,
  fieldErrors = {},
  setFieldErrors,
}: ContactSectionProps) {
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
      <h3 className="text-lg font-bold text-gray-900 mb-4">
        Əlaqə məlumatları <span className="text-red-500">*</span>
      </h3>

      <div className="flex gap-4 mb-4">
        <button
          type="button"
          onClick={() => {
            setOwnerType('owner');
            setFormData((prev) => ({ ...prev, ownerType: 'owner' }));
          }}
          className={`px-6 py-3 rounded-lg font-semibold ${
            ownerType === 'owner' || formData.ownerType === 'owner'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700'
          }`}
        >
          Elanın sahibi
        </button>
        <button
          type="button"
          onClick={() => {
            setOwnerType('agent');
            setFormData((prev) => ({ ...prev, ownerType: 'agent' }));
          }}
          className={`px-6 py-3 rounded-lg font-semibold ${
            ownerType === 'agent'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-700'
          }`}
        >
          Mən vasitəçiyəm
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Ad <span className="text-red-500">*</span>
          </label>
          <div data-field-error="contactName">
            <input
              type="text"
              value={formData.contactName || ''}
              onChange={(e) => {
                clearFieldError('contactName');
                setFormData((prev) => ({ ...prev, contactName: e.target.value }));
              }}
              readOnly={loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName)}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) ? 'bg-gray-100 cursor-not-allowed' : ''
              } ${
                fieldErrors.contactName ? 'border-red-500' : 'border-gray-200'
              }`}
              title={loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) ? 'Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür' : ''}
            />
            {fieldErrors.contactName && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.contactName}</p>
            )}
            {!fieldErrors.contactName && loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) && (
              <p className="mt-1 text-xs text-gray-500">
                Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            E-mail <span className="text-red-500">*</span>
          </label>
          <div data-field-error="contactEmail">
            <input
              type="text"
              value={formData.contactEmail || ''}
              onChange={(e) => {
                clearFieldError('contactEmail');
                setFormData((prev) => ({ ...prev, contactEmail: e.target.value }));
              }}
              readOnly={loggedIn && currentUser && currentUser.profileData?.email}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                loggedIn && currentUser && currentUser.profileData?.email ? 'bg-gray-100 cursor-not-allowed' : ''
              } ${
                fieldErrors.contactEmail ? 'border-red-500' : 'border-gray-200'
              }`}
              title={loggedIn && currentUser && currentUser.profileData?.email ? 'Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür' : ''}
            />
            {fieldErrors.contactEmail && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.contactEmail}</p>
            )}
            {!fieldErrors.contactEmail && loggedIn && currentUser && currentUser.profileData?.email && (
              <p className="mt-1 text-xs text-gray-500">
                Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Telefon nömrəsi <span className="text-red-500">*</span>
          </label>
          <div data-field-error="contactPhone">
            <input
              type="text"
              value={formData.contactPhone || ''}
              onChange={(e) => {
                clearFieldError('contactPhone');
                const inputValue = e.target.value;
                // Only format if user is typing (not readOnly)
                if (!loggedIn) {
                  // Allow user to type freely, format on blur
                  setFormData((prev) => ({ ...prev, contactPhone: inputValue }));
                } else {
                  setFormData((prev) => ({ ...prev, contactPhone: inputValue }));
                }
              }}
              onBlur={(e) => {
                // Format on blur if not readOnly and has value
                if (!loggedIn && e.target.value && e.target.value.trim()) {
                  const formatted = formatPhoneNumber(e.target.value.trim());
                  setFormData((prev) => ({ ...prev, contactPhone: formatted }));
                }
              }}
              readOnly={loggedIn}
              className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                loggedIn ? 'bg-gray-100 cursor-not-allowed' : ''
              } ${
                fieldErrors.contactPhone ? 'border-red-500' : 'border-gray-200'
              }`}
              title={loggedIn ? 'Giriş etdiyiniz üçün bu sahə dəyişdirilə bilməz' : ''}
            />
            {fieldErrors.contactPhone && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.contactPhone}</p>
            )}
            {loggedIn && !fieldErrors.contactPhone && (
              <p className="mt-1 text-xs text-gray-500">
                Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

