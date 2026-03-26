'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Input, Select, Card, Alert, type SelectOption } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@apartments/shared';
import { submitBusinessApplication } from '@/shared/libs/api';
import { useI18n } from '@/shared/contexts/I18nContext';

// SVG Icons
const BuildingIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const BriefcaseIcon = () => (
  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

export default function BusinessApplyPage() {
  const { t } = useI18n();
  const router = useRouter();
  const { showToast } = useToast();
  const SERVICE_TYPE_OPTIONS: SelectOption[] = [
    { value: 'agency', label: t('business.agency') },
    { value: 'residential_complex', label: t('business.residentialComplex') },
    { value: 'individual_agent', label: t('business.individualAgent') },
  ];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<{
    name: string;
    mobileNumber: string;
    email: string;
    serviceType: 'agency' | 'residential_complex' | 'individual_agent' | '';
    companyName: string;
  }>({
    name: '',
    mobileNumber: '',
    email: '',
    serviceType: '',
    companyName: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.name.trim()) {
      setError(t('business.nameRequired'));
      return;
    }
    if (!formData.mobileNumber.trim()) {
      setError(t('business.mobileRequired'));
      return;
    }
    if (!formData.email.trim()) {
      setError(t('business.emailRequired'));
      return;
    }
    if (!formData.serviceType) {
      setError(t('business.serviceTypeRequired'));
      return;
    }
    if (formData.serviceType !== 'individual_agent' && !formData.companyName.trim()) {
      setError(t('business.companyNameRequired'));
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError(t('business.validEmail'));
      return;
    }

    // Mobile number validation (should be digits)
    const mobileRegex = /^[0-9+\-\s()]+$/;
    if (!mobileRegex.test(formData.mobileNumber)) {
      setError(t('business.validMobile'));
      return;
    }

    try {
      setLoading(true);
      
      // Call API endpoint
      await submitBusinessApplication({
        ...formData,
        serviceType: formData.serviceType as 'agency' | 'residential_complex' | 'individual_agent',
        companyName: formData.serviceType === 'individual_agent' ? undefined : formData.companyName,
      });
      
      showToast(t('business.submitSuccess'), 'success');
      
      // Reset form
      setFormData({
        name: '',
        mobileNumber: '',
        email: '',
        serviceType: '',
        companyName: '',
      });
      
      // Redirect to cabinet after 2 seconds
      setTimeout(() => {
        router.push('/cabinet?tab=biznes');
      }, 2000);
    } catch (err: any) {
      const msg = getApiErrorMessage(err, t('business.submitError'));
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            {t('business.applyTitle')}
          </h1>
          <p className="text-xl text-gray-600">
            {t('business.applySubtitle')}
          </p>
        </div>

        {/* Info Section */}
        <Card className="p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {t('business.whatIsTitle')}
          </h2>
          <div className="space-y-4 text-gray-700">
            <p>
              {t('business.whatIsDescription')}
            </p>
            
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BuildingIcon />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {t('business.residentialComplex')}
                  </h3>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.brandedPage')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.complexTag')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.specialSearchRow')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.packagesAndServices')}</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <BriefcaseIcon />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {t('business.agency')}
                  </h3>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.brandedPage')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.agencyTag')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.listingBalanceQuota')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>{t('business.packagesAndServices')}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
              <p className="text-sm text-gray-700">
                <strong>{t('business.note')}</strong> {t('business.noteText')}
              </p>
            </div>
          </div>
        </Card>

        {/* Application Form */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            {t('business.applicationForm')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="error">{error}</Alert>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('business.nameLabel')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t('business.namePlaceholder')}
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('business.mobileLabel')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="tel"
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                placeholder={t('business.mobilePlaceholder')}
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('business.emailLabel')} <span className="text-red-500">*</span>
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder={t('business.emailPlaceholder')}
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('business.serviceTypeLabel')} <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.serviceType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    serviceType: e.target.value as 'agency' | 'residential_complex' | 'individual_agent' | '',
                    companyName: e.target.value === 'individual_agent' ? '' : formData.companyName,
                  })
                }
                options={SERVICE_TYPE_OPTIONS}
                placeholder={t('business.serviceTypePlaceholder')}
                required
                className="w-full"
              />
            </div>

            {formData.serviceType !== 'individual_agent' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('business.companyNameLabel')} <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder={t('business.companyNamePlaceholder')}
                  required
                  className="w-full"
                />
              </div>
            )}

            <div className="flex gap-4">
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="flex-1"
              >
                {loading ? t('business.sending') : t('business.submitButton')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                {t('business.back')}
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center">
              {t('business.termsNote')} <Link href="/terms" className="text-blue-600 hover:underline">{t('business.termsLink')}</Link> {t('business.and')}{' '}
              <Link href="/privacy" className="text-blue-600 hover:underline">{t('business.privacyLink')}</Link> {t('business.termsSuffix')}
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
