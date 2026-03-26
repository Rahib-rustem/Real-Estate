import { useEffect } from 'react';
import type { CreateListingFormData, OwnerType } from '../../../types';
import { formatPhoneNumber } from '../../../utils/phoneFormatter';
import { Button, Input } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { cn } from '@/design-system/utils';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ContactSectionProps {
  loggedIn: boolean;
  currentUser: any;
  ownerType: OwnerType;
  setOwnerType: (type: OwnerType) => void;
  formData: CreateListingFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateListingFormData>>;
  fieldErrors?: Record<string, string>;
  setFieldErrors?: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  /** When true (e.g. Yaşayış kompleksi creating listing), hide "Kimdir?" owner/agent choice */
  hideOwnerType?: boolean;
  /** Agency name to show when agent creating (readonly) */
  agencyName?: string;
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
  hideOwnerType = false,
  agencyName,
}: ContactSectionProps) {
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

  // Readonly per field: only when user has already added that data in their profile
  const isNameReadOnly = loggedIn && currentUser?.mobileNumber && (currentUser.profileData?.firstName || currentUser.profileData?.lastName);
  const isEmailReadOnly = loggedIn && currentUser?.mobileNumber && currentUser.profileData?.email;
  const isPhoneReadOnly = loggedIn && currentUser?.mobileNumber;

  // Auto-fill from profile when user has the data (and make readonly next time)
  useEffect(() => {
    if (!loggedIn || !currentUser) return;
    const firstName = currentUser.profileData?.firstName || '';
    const lastName = currentUser.profileData?.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || firstName || lastName;
    const userEmail = currentUser.profileData?.email || '';
    const userMobile = currentUser.mobileNumber || '';

    setFormData((prev) => ({
      ...prev,
      contactName: fullName || prev.contactName,
      contactEmail: userEmail || prev.contactEmail,
      contactPhone: userMobile ? formatPhoneNumber(userMobile) : prev.contactPhone,
    }));
  }, [loggedIn, currentUser?.id, currentUser?.mobileNumber, currentUser?.profileData?.firstName, currentUser?.profileData?.lastName, currentUser?.profileData?.email]);

  // Display: formData with fallback from currentUser when field is readonly
  const displayName = formData.contactName || (isNameReadOnly && currentUser
    ? `${(currentUser.profileData?.firstName || '')} ${(currentUser.profileData?.lastName || '')}`.trim() || currentUser.profileData?.firstName || currentUser.profileData?.lastName || ''
    : '');
  const displayEmail = formData.contactEmail || (isEmailReadOnly && currentUser ? (currentUser.profileData?.email || '') : '');
  const displayPhone = formData.contactPhone || (isPhoneReadOnly && currentUser?.mobileNumber ? formatPhoneNumber(currentUser.mobileNumber) : '');

  return (
    <div>
      <h3 className="text-lg font-bold text-gray-900 mb-6">
        {t('listings.contactInfo')} <span className="text-error-500">*</span>
      </h3>

      {/* Owner Type Selection - hidden for Yaşayış kompleksi (listing is always from the complex) */}
      {!hideOwnerType && (
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-700 mb-3">
            {t('listings.whoIs')} <span className="text-error-500">*</span>
          </label>
          <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOwnerType('owner');
                setFormData((prev) => ({ ...prev, ownerType: 'owner' }));
              }}
              className={cn(
                "px-6 py-2.5 rounded-md transition-all",
                (ownerType === 'owner' || formData.ownerType === 'owner')
                  ? "bg-blue-600 text-white shadow-sm" 
                  : "text-gray-700 hover:bg-white hover:text-gray-900"
              )}
            >
              {t('listings.listingOwner')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setOwnerType('agent');
                setFormData((prev) => ({ ...prev, ownerType: 'agent' }));
              }}
              className={cn(
                "px-6 py-2.5 rounded-md transition-all",
                ownerType === 'agent'
                  ? "bg-blue-600 text-white shadow-sm" 
                  : "text-gray-700 hover:bg-white hover:text-gray-900"
              )}
            >
              {t('listings.iAmAgent')}
            </Button>
          </div>
        </div>
      )}

      <Stack gap={4}>
        {/* Name Field */}
        <div data-field-error="contactName">
          <Input
            label={t('listings.contactName')}
            required
            value={displayName}
            onChange={(e) => {
              clearFieldError('contactName');
              setFormData((prev) => ({ ...prev, contactName: e.target.value }));
            }}
            disabled={isNameReadOnly}
            error={fieldErrors.contactName}
            helperText={
              !fieldErrors.contactName && isNameReadOnly
                ? t('listings.profileFieldHint')
                : undefined
            }
          />
        </div>

        {/* Email Field */}
        <div data-field-error="contactEmail">
          <Input
            label={t('common.email')}
            type="email"
            required
            value={displayEmail}
            onChange={(e) => {
              clearFieldError('contactEmail');
              setFormData((prev) => ({ ...prev, contactEmail: e.target.value }));
            }}
            disabled={isEmailReadOnly}
            error={fieldErrors.contactEmail}
            helperText={
              !fieldErrors.contactEmail && isEmailReadOnly
                ? t('listings.profileFieldHint')
                : undefined
            }
          />
        </div>

        {/* Phone Field */}
        <div data-field-error="contactPhone">
          <Input
            label={t('common.phone')}
            type="tel"
            required
            value={displayPhone}
            onChange={(e) => {
              clearFieldError('contactPhone');
              const inputValue = e.target.value;
              setFormData((prev) => ({ ...prev, contactPhone: inputValue }));
            }}
            onBlur={(e) => {
              // Format on blur if not readOnly and has value
              if (!loggedIn && e.target.value && e.target.value.trim()) {
                const formatted = formatPhoneNumber(e.target.value.trim());
                setFormData((prev) => ({ ...prev, contactPhone: formatted }));
              }
            }}
            disabled={isPhoneReadOnly}
            error={fieldErrors.contactPhone}
            helperText={
              !fieldErrors.contactPhone && isPhoneReadOnly
                ? t('listings.profileFieldHint')
                : undefined
            }
          />
        </div>

        {/* Agency name (readonly) when agent creating listing */}
        {agencyName && (
          <div data-field-error="agencyName">
            <Input
              label={t('listings.agency')}
              value={agencyName}
              disabled
              helperText={t('listings.agencyFromProfile')}
            />
          </div>
        )}
      </Stack>
    </div>
  );
}
