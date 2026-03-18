'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Input, Select, Card, Alert, type SelectOption } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import { getApiErrorMessage } from '@apartments/shared';
import { submitBusinessApplication } from '@/shared/libs/api';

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

const SERVICE_TYPE_OPTIONS: SelectOption[] = [
  { value: 'agency', label: 'Agentlik' },
  { value: 'residential_complex', label: 'Yaşayış Kompleksi' },
  { value: 'individual_agent', label: 'Fərdi agent (Vasitəçi)' },
];

export default function BusinessApplyPage() {
  const router = useRouter();
  const { showToast } = useToast();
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
      setError('Ad və soyad daxil edilməlidir');
      return;
    }
    if (!formData.mobileNumber.trim()) {
      setError('Mobil nömrə daxil edilməlidir');
      return;
    }
    if (!formData.email.trim()) {
      setError('E-poçt ünvanı daxil edilməlidir');
      return;
    }
    if (!formData.serviceType) {
      setError('Xidmət növü seçilməlidir');
      return;
    }
    if (formData.serviceType !== 'individual_agent' && !formData.companyName.trim()) {
      setError('Şirkət adı daxil edilməlidir');
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Düzgün e-poçt ünvanı daxil edin');
      return;
    }

    // Mobile number validation (should be digits)
    const mobileRegex = /^[0-9+\-\s()]+$/;
    if (!mobileRegex.test(formData.mobileNumber)) {
      setError('Düzgün mobil nömrə daxil edin');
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
      
      showToast('Müraciətiniz uğurla göndərildi! Tezliklə sizinlə əlaqə saxlayacağıq.', 'success');
      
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
      const msg = getApiErrorMessage(err, 'Müraciət göndərilərkən xəta baş verdi');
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
            Biznes üçün müraciət
          </h1>
          <p className="text-xl text-gray-600">
            Agentlik və ya Yaşayış Kompleksi səhifəsi yaratmaq üçün müraciət edin
          </p>
        </div>

        {/* Info Section */}
        <Card className="p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Biznes səhifəsi nədir?
          </h2>
          <div className="space-y-4 text-gray-700">
            <p>
              Biznes səhifəsi - bu, kommersiya fəaliyyəti ilə məşğul olan istifadəçilər üçün özəl olaraq hazırlanmış səhifədir. 
              Siz Agentlik və ya Yaşayış Kompleksi səhifəsi yarada bilərsiniz.
            </p>
            
            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BuildingIcon />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Yaşayış Kompleksi
                  </h3>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Brendləşdirilmiş səhifə</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>&ldquo;Kompleks&rdquo; nişanı elanlarda</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Axtarış nəticələrində xüsusi sətir</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Paketlər və xidmətlər</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <BriefcaseIcon />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Agentlik
                  </h3>
                </div>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Brendləşdirilmiş səhifə</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>&ldquo;Agentlik&rdquo; nişanı elanlarda</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Elan balansı və kvotası</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon />
                    <span>Paketlər və xidmətlər</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded">
              <p className="text-sm text-gray-700">
                <strong>Qeyd:</strong> Müraciətiniz göndərildikdən sonra satış şöbəsi sizinlə əlaqə saxlayacaq və 
                səhifənizin yaradılması prosesini başladacaq. Təxmini müddət: 1-3 iş günü.
              </p>
            </div>
          </div>
        </Card>

        {/* Application Form */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            Müraciət forması
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="error">{error}</Alert>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ad və soyad <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ad və soyadınızı daxil edin"
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mobil nömrə <span className="text-red-500">*</span>
              </label>
              <Input
                type="tel"
                value={formData.mobileNumber}
                onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                placeholder="+994 XX XXX XX XX"
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                E-poçt ünvanı <span className="text-red-500">*</span>
              </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="misal@email.com"
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Xidmət növü <span className="text-red-500">*</span>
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
                placeholder="Xidmət növünü seçin"
                required
                className="w-full"
              />
            </div>

            {formData.serviceType !== 'individual_agent' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Şirkət adı <span className="text-red-500">*</span>
                </label>
                <Input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="Şirkətinizin adını daxil edin"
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
                {loading ? 'Göndərilir...' : 'Müraciət göndər'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                Geri
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center">
              Müraciət göndərməklə siz <Link href="/terms" className="text-blue-600 hover:underline">İstifadəçi razılaşması</Link> və{' '}
              <Link href="/privacy" className="text-blue-600 hover:underline">Məxfilik siyasəti</Link> ilə razılaşırsınız.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}
