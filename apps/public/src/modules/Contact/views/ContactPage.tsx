'use client';

import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import { submitContactForm, isLoggedIn, getCurrentUser } from '@/shared/libs/api';
import { Input, Select, TextArea, Button, Alert } from '@/design-system';
import { Stack } from '@/design-system/layouts';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function ContactPage() {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-fill form with user data if logged in
  useEffect(() => {
    if (isLoggedIn()) {
      const user = getCurrentUser();
      if (user) {
        // Build full name from firstName and lastName
        const firstName = user.profileData?.firstName || '';
        const lastName = user.profileData?.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();
        
        // Pre-fill name and email if they exist
        setFormData((prev) => ({
          ...prev,
          name: fullName || prev.name,
          email: user.profileData?.email || prev.email,
        }));
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setError(t('contact.fillAllFields'));
      return;
    }

    setSubmitting(true);
    setError(null);
    setSubmitted(false);

    try {
      const result = await submitContactForm(formData);
      
      if (result && result.ticketNumber) {
        setSubmitted(true);
        setFormData({ name: '', email: '', subject: '', message: '' });
        setTimeout(() => {
          setSubmitted(false);
        }, 5000);
      } else {
        throw new Error('Unexpected response format');
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('contact.sendError'));
      setError(errorMessage);
      setSubmitted(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('contact.title')}</h1>
          <p className="text-lg text-gray-600">
            {t('contact.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div className="bg-white rounded-lg shadow-sm p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('contact.sendMessage')}</h2>

            {submitted && (
              <Alert variant="success" className="mb-6">
                <div>
                  <p className="font-semibold">{t('contact.messageSentSuccess')}</p>
                  <p className="text-sm mt-1">{t('contact.contactSoon')}</p>
                </div>
              </Alert>
            )}

            {error && (
              <Alert variant="error" className="mb-6">
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Stack gap={6}>
                <Input
                  id="name"
                  name="name"
                  label={t('contact.nameLabel')}
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder={t('contact.namePlaceholder')}
                />

                <Input
                  id="email"
                  name="email"
                  label={t('common.email')}
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder={t('common.emailPlaceholder')}
                />

                <Select
                  id="subject"
                  name="subject"
                  label={t('common.subject')}
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  placeholder={t('contact.subjectPlaceholder')}
                  options={[
                    { value: '', label: t('contact.subjectPlaceholder') },
                    { value: 'general', label: t('contact.subjectOptions.general') },
                    { value: 'listing', label: t('contact.subjectOptions.listing') },
                    { value: 'payment', label: t('contact.subjectOptions.payment') },
                    { value: 'technical', label: t('contact.subjectOptions.technical') },
                    { value: 'partnership', label: t('contact.subjectOptions.partnership') },
                    { value: 'other', label: t('contact.subjectOptions.other') },
                  ]}
                />

                <TextArea
                  id="message"
                  name="message"
                  label={t('common.message')}
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  placeholder={t('contact.messagePlaceholder')}
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={submitting}
                  isLoading={submitting}
                >
                  {submitting ? t('contact.sending') : t('common.submit')}
                </Button>
              </Stack>
            </form>
          </div>

          {/* Contact Information */}
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('contact.contactInfo')}</h2>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{t('common.email')}</h3>
                    <a href="mailto:support@apartments.az" className="text-primary-600 hover:underline">
                      support@apartments.az
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{t('common.phone')}</h3>
                    <p className="text-gray-700">+994 XX XXX XX XX</p>
                    <p className="text-sm text-gray-500">{t('contact.phoneHours')}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{t('common.address')}</h3>
                    <p className="text-gray-700">{t('contact.addressValue')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-primary-50 border border-primary-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-2">{t('contact.workingHours')}</h3>
              <div className="space-y-1 text-gray-700">
                <p>{t('contact.workingHoursWeek')}</p>
                <p>{t('contact.workingHoursSat')}</p>
                <p>{t('contact.workingHoursSun')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
