'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Input, Button } from '@/design-system';

export function RegisterForm() {
  const { t } = useI18n();
  const router = useRouter();
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Customer registration uses OTP flow - redirect to login
      router.push('/login');
    } catch (err: any) {
      if (err.response?.status === 409) {
        setError('Bu mobil nömrə artıq qeydiyyatdan keçib');
      } else if (err.response?.data?.messageAz || err.response?.data?.message) {
        setError(err.response.data.messageAz || err.response.data.message);
      } else {
        setError('Qeydiyyat zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Logo and Title */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center justify-center space-x-2 mb-6">
            <div className="w-12 h-12 bg-primary-900 rounded-lg flex items-center justify-center">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-primary-900">{t('common.siteName')}</span>
          </Link>
          <h2 className="text-3xl font-bold text-primary-900">{t('auth.register')}</h2>
          <p className="mt-2 text-primary-600">{t('auth.registerSubtitle')}</p>
        </div>

        {/* Register Form */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Info Message */}
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm">
              <p>{t('auth.registerOtpRedirect')}</p>
            </div>

            {/* Mobile Number Field */}
            <div>
              <Input
                id="mobileNumber"
                name="mobileNumber"
                type="tel"
                required
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="+994501234567"
                label={t('auth.mobileRequired')}
                leftElement={
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                }
              />
            </div>

            {/* First Name Field (Optional) */}
            <div>
              <Input
                id="firstName"
                name="firstName"
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t('auth.firstNamePlaceholder')}
                label={t('auth.firstNameOptional')}
              />
            </div>

            {/* Last Name Field (Optional) */}
            <div>
              <Input
                id="lastName"
                name="lastName"
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={t('auth.lastNamePlaceholder')}
                label={t('auth.lastNameOptional')}
              />
            </div>

            {/* Password Field (Optional - not used in OTP flow but kept for UI consistency) */}
            <div>
              <Input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholderUser')}
                label={t('auth.passwordOptional')}
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              isLoading={loading}
              fullWidth
              className="py-3 bg-accent-green hover:bg-green-600 focus:ring-accent-green"
            >
              {loading ? t('auth.wait') : t('auth.submitRegister')}
            </Button>
          </form>

          {/* Login Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-primary-600">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link href="/login" className="font-semibold text-primary-900 hover:text-primary-700 transition-colors">
                {t('auth.login')}
              </Link>
            </p>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center">
          <Link href="/" className="text-sm text-primary-600 hover:text-primary-900 transition-colors">
            {t('common.goHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}

