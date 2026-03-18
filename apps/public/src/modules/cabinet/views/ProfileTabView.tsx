'use client';

import { useState } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import { Alert, Button, Input } from '@/design-system';
import { Stack } from '@/design-system/layouts';

interface ProfileTabViewProps {
  user: any;
}

export function ProfileTabView({ user }: ProfileTabViewProps) {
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
      setError(getApiErrorMessage(err, 'Profil yenilənərkən xəta baş verdi'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Şəxsi məlumatlar</h2>
        {!isEditing && (
          <Button
            variant="primary"
            onClick={() => setIsEditing(true)}
          >
            Düzəliş et
          </Button>
        )}
      </div>

      {!isEditing ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Adınız:</label>
            <p className="text-gray-900">{formData.firstName || 'Yoxdur'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">E-poçt ünvanı:</label>
            <p className="text-gray-900">{formData.email || 'Yoxdur'}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefon 1:</label>
            <p className="text-gray-900">{formData.phone}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Şifrə:</label>
            <p className="text-gray-900">**************</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profilə düzəliş et</h3>
            <p className="text-sm text-gray-600 mb-6">
              Düzəliş etmək istədiyiniz xanaları doldurun. Dəyişmək istəmədiyiniz xanaları boş saxlayın.
            </p>

            {error && (
              <Alert variant="error" className="mb-4">
                {error}
              </Alert>
            )}

            {success && (
              <Alert variant="success" className="mb-4">
                Profil uğurla yeniləndi!
              </Alert>
            )}

            <Stack gap={4}>
              <Input
                label="Adınız"
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Adınız"
              />

              <Input
                label="E-poçt ünvanı"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="E-poçt ünvanı"
              />

              <Input
                label="Telefon nömrəsi"
                type="tel"
                value={formData.phone}
                readOnly
                disabled
                placeholder="Telefon nömrəsi"
                helperText="Telefon nömrəsi dəyişdirilə bilməz"
              />

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-blue-800">Təhlükəsiz giriş</p>
                    <p className="text-sm text-blue-700 mt-1">
                      Hesabınıza giriş üçün telefon nömrənizə göndərilən OTP kod istifadə olunur.
                      Şifrə tələb olunmur - bu daha təhlükəsiz və rahat üsuldur.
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
                Ləğv et
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                isLoading={loading}
              >
                {loading ? 'Gözləyin...' : 'Dəyiş'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
