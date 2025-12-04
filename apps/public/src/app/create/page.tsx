'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createListing } from '@/lib/api';
import { CreateListingDto, ListingType } from '@apartments/shared';

export default function CreateListingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState<CreateListingDto>({
    title: '',
    description: '',
    price: 0,
    listingType: ListingType.RENT,
    address: {
      country: '',
      region: '',
      city: '',
      street: '',
      postalCode: '',
    },
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setFormData((prev) => ({
        ...prev,
        address: {
          ...prev.address,
          [addressField]: value,
        },
      }));
    } else if (name === 'price') {
      setFormData((prev) => ({
        ...prev,
        [name]: parseFloat(value) || 0,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const listing = await createListing(formData);
      // Show success message
      alert('Elan yaradıldı və yoxlanmaq üçün göndərildi! Təsdiq edildikdən sonra sizə bildiriş göndəriləcək.');
      router.push('/');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Elan yaratmaq mümkün olmadı. Zəhmət olmasa yenidən cəhd edin.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-full mb-4">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
            Əmlakınızı yerləşdirin
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Elanınızı yaratmaq üçün aşağıdakı məlumatları doldurun
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg mb-8 flex items-start shadow-sm">
            <svg
              className="w-6 h-6 text-red-500 mr-3 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-red-800 mb-1">Xəta</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-xl p-8 md:p-10"
        >
          <div className="space-y-8">
            {/* Basic Information Section */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                <span className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full mr-3 text-sm font-bold">
                  1
                </span>
                Əsas məlumat
              </h2>

              <div className="space-y-5">
                {/* Listing Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Elan növü <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.RENT }))}
                      className={`p-4 border-2 rounded-xl transition-all ${
                        formData.listingType === ListingType.RENT
                          ? 'border-primary-900 bg-primary-50 shadow-md'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-center mb-2">
                        <svg className={`w-8 h-8 ${formData.listingType === ListingType.RENT ? 'text-primary-900' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      </div>
                      <div className={`font-bold ${formData.listingType === ListingType.RENT ? 'text-primary-900' : 'text-gray-700'}`}>
                        İcarə
                      </div>
                      <div className="text-xs text-gray-500 mt-1">Aylıq icarə</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.SALE }))}
                      className={`p-4 border-2 rounded-xl transition-all ${
                        formData.listingType === ListingType.SALE
                          ? 'border-primary-900 bg-primary-50 shadow-md'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-center mb-2">
                        <svg className={`w-8 h-8 ${formData.listingType === ListingType.SALE ? 'text-primary-900' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className={`font-bold ${formData.listingType === ListingType.SALE ? 'text-primary-900' : 'text-gray-700'}`}>
                        Satış
                      </div>
                      <div className="text-xs text-gray-500 mt-1">Birdəfəlik ödəniş</div>
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label
                    htmlFor="title"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Əmlakın adı <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    required
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Məsələn: Şəhər mərkəzində 2 otaqlı geniş mənzil"
                  />
                  <p className="mt-2 text-sm text-gray-500">
                    Əmlakınızı təsvir edən cəlbedici başlıq yazın
                  </p>
                </div>

                {/* Description */}
                <div>
                  <label
                    htmlFor="description"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Əmlakın təsviri <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    required
                    value={formData.description}
                    onChange={handleChange}
                    rows={6}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors resize-none"
                    placeholder="Əmlakınızı ətraflı təsvir edin. Rahat şərait, yaxın obyektlər və unikal xüsusiyyətləri daxil edin..."
                  />
                  <p className="mt-2 text-sm text-gray-500">
                    Minimum 50 simvol. Ətraflı və dəqiq olun.
                  </p>
                </div>

                {/* Price */}
                <div>
                  <label
                    htmlFor="price"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    {formData.listingType === ListingType.RENT ? 'Aylıq icarə haqqı' : 'Satış qiyməti'} <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3.5 text-gray-500 font-semibold text-lg">
                      ₼
                    </span>
                    <input
                      type="number"
                      id="price"
                      name="price"
                      required
                      min="0"
                      step="1"
                      value={formData.price || ''}
                      onChange={handleChange}
                      className="w-full pl-10 pr-20 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-lg font-semibold"
                      placeholder={formData.listingType === ListingType.RENT ? '1,500' : '150,000'}
                    />
                    {formData.listingType === ListingType.RENT && (
                      <span className="absolute right-4 top-3.5 text-gray-500 text-sm">
                        /ay
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-gray-500">
                    {formData.listingType === ListingType.RENT
                      ? 'Aylıq icarə məbləğini AZN ilə daxil edin'
                      : 'Satış qiymətini AZN ilə daxil edin'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Address Section */}
            <div className="border-t-2 border-gray-100 pt-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                <span className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full mr-3 text-sm font-bold">
                  2
                </span>
                Ünvan məlumatları
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Country */}
                <div>
                  <label
                    htmlFor="country"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Ölkə <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="country"
                    name="address.country"
                    required
                    value={formData.address.country}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Məsələn: Azərbaycan"
                  />
                </div>

                {/* Region */}
                <div>
                  <label
                    htmlFor="region"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Rayon/Vilayət
                  </label>
                  <input
                    type="text"
                    id="region"
                    name="address.region"
                    value={formData.address.region || ''}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Məsələn: Bakı"
                  />
                </div>

                {/* City */}
                <div>
                  <label
                    htmlFor="city"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Şəhər <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="city"
                    name="address.city"
                    required
                    value={formData.address.city}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Məsələn: Bakı"
                  />
                </div>

                {/* Postal Code */}
                <div>
                  <label
                    htmlFor="postalCode"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Poçt kodu
                  </label>
                  <input
                    type="text"
                    id="postalCode"
                    name="address.postalCode"
                    value={formData.address.postalCode || ''}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 94102"
                  />
                </div>

                {/* Street */}
                <div className="md:col-span-2">
                  <label
                    htmlFor="street"
                    className="block text-sm font-semibold text-gray-700 mb-2"
                  >
                    Küçə ünvanı <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="street"
                    name="address.street"
                    required
                    value={formData.address.street}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Məsələn: Nizami küçəsi 123, Mənzil 4B"
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex flex-col sm:flex-row gap-4 pt-8 border-t-2 border-gray-100">
              <button
                type="button"
                onClick={() => router.back()}
                className="px-8 py-4 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
              >
                Ləğv et
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transform hover:scale-[1.02] transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Elan yaradılır...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Elanı yarat və göndər
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Info Box */}
        <div className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100 shadow-sm">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-bold text-blue-900 mb-2">
                Elan prosesi necə işləyir
              </h3>
              <ol className="text-sm text-blue-800 space-y-2">
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center mr-2 text-xs font-bold">1</span>
                  <span>Əmlakınız haqqında bütün tələb olunan məlumatları doldurun</span>
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center mr-2 text-xs font-bold">2</span>
                  <span>Elanınız avtomatik olaraq admin tərəfindən yoxlanmaq üçün göndərilir</span>
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center mr-2 text-xs font-bold">3</span>
                  <span>Komandamız 24 saat ərzində keyfiyyətli elanları yoxlayır və təsdiq edir</span>
                </li>
                <li className="flex items-start">
                  <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center mr-2 text-xs font-bold">4</span>
                  <span>Təsdiq edildikdən sonra elanınız dərc olunur və hamı tərəfindən görünür!</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}