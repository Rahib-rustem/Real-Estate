'use client';

import { useState, useEffect } from 'react';
import { getPromotionPricing, createPromotionPayment, PromotionPricing } from '@/shared/libs/api';

interface PromotionModalProps {
  listingId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultSelectedType?: string;
}

export function PromotionModal({ listingId, isOpen, onClose, onSuccess, defaultSelectedType }: PromotionModalProps) {
  const [pricing, setPricing] = useState<Record<string, PromotionPricing> | null>(null);
  const [selectedType, setSelectedType] = useState<string>(defaultSelectedType || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      loadPricing();
      setSelectedType(defaultSelectedType || '');
    }
  }, [isOpen, defaultSelectedType]);

  const loadPricing = async () => {
    try {
      const data = await getPromotionPricing();
      setPricing(data);
    } catch (err) {
      setError('Qiymətlər yüklənmədi');
    }
  };

  const handlePromote = async () => {
    if (!selectedType) {
      setError('Zəhmət olmasa promosyon növü seçin');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Create payment intent
      const paymentIntent = await createPromotionPayment(listingId, selectedType);

      // Check if Stripe integration is available (clientSecret present)
      if (paymentIntent.clientSecret) {
        // TODO: Implement Stripe Elements integration
        // For now, show message to install Stripe
        setError(
          'Stripe ödəniş inteqrasiyası hazırlanır. Hal-hazırda ödənişlər mock rejimdədir. ' +
          'Stripe.js yükləmək üçün: npm install @stripe/stripe-js @stripe/react-stripe-js'
        );
        setIsLoading(false);
        return;
      }

      // Mock mode - simulate successful payment
      if (paymentIntent.status === 'completed') {
        // Show success message with toast notification instead of alert
        const selectedPricing = pricing?.[selectedType];
        const successMessage = `✅ Ödəniş uğurlu!\n\n` +
          `Məbləğ: ${paymentIntent.amount} AZN\n` +
          `Promosyon: ${selectedPricing?.nameAz}\n` +
          `Müddət: ${selectedPricing?.durationDays} gün\n\n` +
          `Promosyon aktivləşdirildi! 🎉`;

        alert(successMessage);

        if (onSuccess) {
          onSuccess();
        }
        onClose();
      } else {
        setError('Ödəniş uğursuz oldu. Zəhmət olmasa yenidən cəhd edin.');
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setError(err.response?.data?.message || 'Ödəniş zamanı xəta baş verdi');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const promotionTypes = [
    {
      key: 'HIGHLIGHT',
      icon: '✨',
      color: 'bg-yellow-50 border-yellow-200',
      selectedColor: 'bg-yellow-100 border-yellow-400',
    },
    {
      key: 'FEATURED',
      icon: '⭐',
      color: 'bg-blue-50 border-blue-200',
      selectedColor: 'bg-blue-100 border-blue-400',
    },
    {
      key: 'TOP_PLACEMENT',
      icon: '🏆',
      color: 'bg-purple-50 border-purple-200',
      selectedColor: 'bg-purple-100 border-purple-400',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Elanı irəli çək</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-4">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {!pricing ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {promotionTypes.map(({ key, icon, color, selectedColor }) => {
                  const promo = pricing[key];
                  if (!promo) return null;

                  const isSelected = selectedType === key;

                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedType(key)}
                      className={`w-full text-left p-4 border-2 rounded-lg transition-all ${
                        isSelected ? selectedColor : color
                      } hover:shadow-md`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-2xl">{icon}</span>
                            <h3 className="text-lg font-semibold text-gray-900">
                              {promo.nameAz}
                            </h3>
                          </div>
                          <p className="text-sm text-gray-600 mb-2">
                            {promo.descriptionAz}
                          </p>
                          <div className="flex items-center gap-3 text-sm">
                            <span className="font-medium text-gray-700">
                              Müddət: {promo.durationDays} gün
                            </span>
                            <span className="text-gray-400">•</span>
                            <span className="text-2xl font-bold text-gray-900">
                              {promo.price} AZN
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          {isSelected && (
                            <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Info */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <div className="flex gap-2">
                <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">Məlumat:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Promosyon dərhal aktivləşir</li>
                    <li>7 gün ərzində aktiv olacaq</li>
                    <li>İstənilən vaxt ləğv edə bilərsiniz</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-200 flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
              disabled={isLoading}
            >
              Ləğv et
            </button>
            <button
              onClick={handlePromote}
              disabled={!selectedType || isLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Gözləyin...' : 'Ödəniş et'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
