'use client';

import { useState, useEffect } from 'react';
import { submitContactForm, isLoggedIn, getCurrentUser } from '@/shared/libs/api';
import { Input, Select, TextArea, Button, Alert } from '@/design-system';
import { Stack } from '@/design-system/layouts';

export default function ContactPage() {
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
      setError('Zəhmət olmasa bütün sahələri doldurun.');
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
      const errorMessage = err.response?.data?.message 
        || err.message 
        || 'Mesaj göndərilərkən xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.';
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
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Bizimlə əlaqə</h1>
          <p className="text-lg text-gray-600">
            Sualınız və ya təklifiniz varsa, bizimlə əlaqə saxlayın
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div className="bg-white rounded-lg shadow-sm p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Mesaj göndərin</h2>

            {submitted && (
              <Alert variant="success" className="mb-6">
                <div>
                  <p className="font-semibold">Mesajınız uğurla göndərildi!</p>
                  <p className="text-sm mt-1">Tezliklə sizinlə əlaqə saxlayacağıq.</p>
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
                  label="Ad Soyad"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Adınızı daxil edin"
                />

                <Input
                  id="email"
                  name="email"
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="email@example.com"
                />

                <Select
                  id="subject"
                  name="subject"
                  label="Mövzu"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  placeholder="Mövzu seçin"
                  options={[
                    { value: '', label: 'Mövzu seçin' },
                    { value: 'general', label: 'Ümumi sual' },
                    { value: 'listing', label: 'Elan haqqında' },
                    { value: 'payment', label: 'Ödəniş problemi' },
                    { value: 'technical', label: 'Texniki problem' },
                    { value: 'partnership', label: 'Əməkdaşlıq' },
                    { value: 'other', label: 'Digər' },
                  ]}
                />

                <TextArea
                  id="message"
                  name="message"
                  label="Mesaj"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  placeholder="Mesajınızı yazın..."
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={submitting}
                  isLoading={submitting}
                >
                  {submitting ? 'Göndərilir...' : 'Göndər'}
                </Button>
              </Stack>
            </form>
          </div>

          {/* Contact Information */}
          <div className="space-y-8">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Əlaqə məlumatları</h2>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">Email</h3>
                    <a href="mailto:support@apartments.az" className="text-blue-600 hover:underline">
                      support@apartments.az
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">Telefon</h3>
                    <p className="text-gray-700">+994 XX XXX XX XX</p>
                    <p className="text-sm text-gray-500">B.e - C. 09:00 - 18:00</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                    <h3 className="font-semibold text-gray-900 mb-1">Ünvan</h3>
                    <p className="text-gray-700">Bakı, Azərbaycan</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-2">İş saatları</h3>
              <div className="space-y-1 text-gray-700">
                <p>Bazar ertəsi - Cümə: 09:00 - 18:00</p>
                <p>Şənbə: 10:00 - 16:00</p>
                <p>Bazar: Bağlı</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
