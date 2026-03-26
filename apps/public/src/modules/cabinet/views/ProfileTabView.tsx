'use client';

import { useState } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import { Alert, Button, Input } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ProfileTabViewProps {
  user: any;
}

export function ProfileTabView({ user }: ProfileTabViewProps) {
  const { t } = useI18n();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.profileData?.firstName || '',
    email: user?.profileData?.email || '',
    phone: user?.mobileNumber || '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      // Note: Password change removed - customers use OTP-based authentication
      // Update profile
      const profileUpdate: any = {};
      if (formData.firstName) profileUpdate.firstName = formData.firstName;
      if (formData.email) profileUpdate.email = formData.email;

      if (Object.keys(profileUpdate).length > 0) {
        const { updateProfile } = await import('@/shared/libs/api');
        await updateProfile(profileUpdate);

        // Update local storage user
        const updatedUser = {
          ...user,
          profileData: {
            ...user.profileData,
            ...profileUpdate,
          },
        };
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }

        setSuccess(true);
        setTimeout(() => {
          setIsEditing(false);
          setSuccess(false);
          window.location.reload(); // Refresh to show updated data
        }, 1500);
      } else {
        setIsEditing(false);
      }
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('cabinet.profileUpdateError')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">{t('cabinet.personalInfo')}</h2>
        {!isEditing && (
          <Button
            variant="primary"
            onClick={() => setIsEditing(true)}
          >
            {t('cabinet.edit')}
          </Button>
        )}
      </div>

      {!isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('cabinet.yourName')}:</label>
            <p className="text-gray-900">{formData.firstName || t('cabinet.notAvailable')}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.email')}:</label>
            <p className="text-gray-900">{formData.email || t('cabinet.notAvailable')}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.phone')}:</label>
            <p className="text-gray-900">{formData.phone}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.password')}:</label>
            <p className="text-gray-900">**************</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('cabinet.editProfile')}</h3>
            <p className="text-sm text-gray-600 mb-6">
              {t('cabinet.editProfileHint')}
            </p>

            {error && (
              <Alert variant="error" className="mb-4">
                {error}
              </Alert>
            )}

            {success && (
              <Alert variant="success" className="mb-4">
                {t('cabinet.profileUpdateSuccess')}
              </Alert>
            )}

            <Stack gap={4}>
              <Input
                label={t('cabinet.yourName')}
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder={t('cabinet.profileNamePlaceholder')}
              />

              <Input
                label={t('common.email')}
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t('common.emailPlaceholder')}
              />

              <Input
                label={t('common.phone')}
                type="tel"
                value={formData.phone}
                readOnly
                disabled
                placeholder={t('common.phone')}
                helperText={t('cabinet.phoneCannotChange')}
              />

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-blue-800">{t('cabinet.secureLogin')}</p>
                    <p className="text-sm text-blue-700 mt-1">
                      {t('cabinet.secureLoginHint')}
                    </p>
                  </div>
                </div>
              </div>
            </Stack>

            <div className="flex gap-4 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setError(null);
                  setSuccess(false);
                  setFormData({
                    firstName: user?.profileData?.firstName || '',
                    email: user?.profileData?.email || '',
                    phone: user?.mobileNumber || '',
                  });
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                isLoading={loading}
              >
                {loading ? t('cabinet.wait') : t('cabinet.save')}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
