'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe, type StripeElements } from '@stripe/stripe-js';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Alert,
  Loading,
  Select,
  type SelectOption,
} from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import {
  getPromotionPricingForListing,
  createPromotionPayment,
  schedulePromotion,
  type ListingResponse,
  type PromotionPricingWithDiscount,
} from '@/shared/libs/api';
import { useServiceBalance } from '../hooks';
import { usePersonalAccount } from '../hooks/usePersonalAccount';
import { getPromotionDisplay } from '@/shared/constants/promotionDisplay';

// bina.az order: İrəli çək 3, VIP et 5, Premium 7 AZN
const PROMOTION_TYPES = [
  {
    value: 'HIGHLIGHT',
    label: getPromotionDisplay('highlight').labelAz,
    description: 'Elanınız xüsusi fon rəngi ilə vurğulanacaq',
    icon: getPromotionDisplay('highlight').icon,
    color: 'bg-yellow-50 border-yellow-200',
  },
  {
    value: 'FEATURED',
    label: `VIP Elan`,
    description: 'Elanınız əsas səhifədə VIP bölməsində görünəcək',
    icon: getPromotionDisplay('featured').icon,
    color: 'bg-purple-50 border-purple-200',
  },
  {
    value: 'TOP_PLACEMENT',
    label: `Premium Elan`,
    description: 'Elanınız həmişə axtarış nəticələrinin ən yuxarısında görünəcək',
    icon: getPromotionDisplay('top_placement').icon,
    color: 'bg-blue-50 border-blue-200',
  },
];

interface PromotionPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: ListingResponse;
  entityType?: 'residential_complex' | 'agency' | 'individual_agent';
  entityId?: string;
  onSuccess?: () => void;
}

function PromotionPurchaseModalWithStripe(props: PromotionPurchaseModalProps) {
  const stripe = useStripe();
  const elements = useElements();
  return (
    <PromotionPurchaseModalInner
      {...props}
      stripe={stripe}
      elements={elements}
      stripeUnavailable={!stripeKey}
    />
  );
}

function PromotionPurchaseModalNoStripe(props: PromotionPurchaseModalProps) {
  return (
    <PromotionPurchaseModalInner
      {...props}
      stripe={null}
      elements={null}
      stripeUnavailable={true}
    />
  );
}

export function PromotionPurchaseModal(props: PromotionPurchaseModalProps) {
  const shouldUseStripe = useMemo(() => !!stripePromise, []);
  if (shouldUseStripe && stripePromise) {
    return (
      <Elements stripe={stripePromise}>
        <PromotionPurchaseModalWithStripe {...props} />
      </Elements>
    );
  }
  return <PromotionPurchaseModalNoStripe {...props} />;
}

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

interface PromotionPurchaseModalInnerProps extends PromotionPurchaseModalProps {
  stripe: Stripe | null;
  elements: StripeElements | null;
  stripeUnavailable: boolean;
}

function PromotionPurchaseModalInner({
  isOpen,
  onClose,
  listing,
  entityType,
  entityId,
  onSuccess,
  stripe,
  elements,
  stripeUnavailable,
}: PromotionPurchaseModalInnerProps) {
  const { showToast } = useToast();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [pricing, setPricing] = useState<PromotionPricingWithDiscount[]>([]);
  const [loadingPricing, setLoadingPricing] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'service_balance' | 'personal_balance' | 'bank_card'>('service_balance');
  const [cardError, setCardError] = useState<string | null>(null);

  // Scheduling state
  const [startOption, setStartOption] = useState<'now' | 'scheduled'>('now');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [scheduledTime, setScheduledTime] = useState<string>('09:00');

  const { balance: serviceBalance } = useServiceBalance(entityType, entityId);
  const { account: personalAccount } = usePersonalAccount();

  const serviceBalanceAmount = serviceBalance ? Number(serviceBalance.balance) : 0;
  const personalBalanceAmount = personalAccount ? Number(personalAccount.balance) : 0;

  // Set default scheduled date to tomorrow
  useEffect(() => {
    if (isOpen && !scheduledDate) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      setScheduledDate(tomorrow.toISOString().split('T')[0]);
    }
  }, [isOpen, scheduledDate]);

  // Get minimum date (tomorrow)
  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  // Get scheduled date as Date object
  const getScheduledDateTime = (): Date | null => {
    if (!scheduledDate || !scheduledTime) return null;
    const [year, month, day] = scheduledDate.split('-').map(Number);
    const [hours, minutes] = scheduledTime.split(':').map(Number);
    return new Date(year, month - 1, day, hours, minutes);
  };

  // Fetch pricing when modal opens
  useEffect(() => {
    if (isOpen && listing.id) {
      setLoadingPricing(true);
      getPromotionPricingForListing(listing.id)
        .then(setPricing)
        .catch((err) => {
          console.error('Error fetching pricing:', err);
          setPricing([]);
        })
        .finally(() => setLoadingPricing(false));
    }
  }, [isOpen, listing.id]);

  const selectedPricing = pricing.find(p => p.type.toUpperCase() === selectedType);
  const selectedTypeConfig = PROMOTION_TYPES.find(t => t.value === selectedType);

  const canPayWithServiceBalance = serviceBalanceAmount >= (selectedPricing?.finalPrice || 0);
  const canPayWithPersonalBalance = personalBalanceAmount >= (selectedPricing?.finalPrice || 0);

  const handlePurchase = async () => {
    if (!selectedType || !selectedPricing) return;

    try {
      setCardError(null);
      setPurchasing(true);

      if (startOption === 'scheduled') {
        // Schedule the promotion
        const scheduledDateTime = getScheduledDateTime();
        if (!scheduledDateTime) {
          showToast('Tarix və vaxt seçin', 'error');
          return;
        }

        const promotionType = selectedType.toLowerCase() as 'highlight' | 'featured' | 'top_placement';
        const scheduleResult = await schedulePromotion(
          listing.id,
          promotionType,
          scheduledDateTime,
          paymentMethod as 'service_balance' | 'personal_balance' | 'bank_card',
        );

        if (paymentMethod === 'bank_card' && (scheduleResult as any).clientSecret) {
          if (stripeUnavailable || !stripe || !elements) {
            setCardError('Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.');
            return;
          }
          const cardElement = elements.getElement(CardElement);
          if (!cardElement) {
            setCardError('Kart məlumatları boşdur');
            return;
          }
          const confirmation = await stripe.confirmCardPayment((scheduleResult as any).clientSecret, {
            payment_method: { card: cardElement },
          });
          if (confirmation.error) {
            setCardError(confirmation.error.message || 'Ödəniş uğursuz oldu');
            return;
          }
        }

        showToast(
          `Promosiya ${scheduledDateTime.toLocaleDateString('az-AZ')} tarixinə planlaşdırıldı!`,
          'success'
        );
        onSuccess?.();
        onClose();
      } else {
        // Immediate promotion
        const result = await createPromotionPayment(listing.id, selectedType, {
          paymentMethod:
            paymentMethod === 'personal_balance'
              ? 'personal_balance'
              : paymentMethod === 'bank_card'
                ? 'bank_card'
                : undefined,
        });

        if (result.promotion || result.paidWithServiceBalance) {
          showToast('Promosiya uğurla aktivləşdirildi!', 'success');
          onSuccess?.();
          onClose();
        } else if (paymentMethod === 'bank_card' && result.clientSecret) {
          if (stripeUnavailable || !stripe || !elements) {
            setCardError('Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.');
            return;
          }
          const cardElement = elements.getElement(CardElement);
          if (!cardElement) {
            setCardError('Kart məlumatları boşdur');
            return;
          }
          const confirmation = await stripe.confirmCardPayment(result.clientSecret, {
            payment_method: { card: cardElement },
          });
          if (confirmation.error) {
            setCardError(confirmation.error.message || 'Ödəniş uğursuz oldu');
            return;
          }
          showToast('Promosiya uğurla aktivləşdirildi!', 'success');
          onSuccess?.();
          onClose();
        } else {
          showToast('Promosiya yaradıldı, ödəniş gözlənilir', 'info');
        }
      }
    } catch (err: any) {
      const msg = err.response?.data?.messageAz || err.response?.data?.message || err.message || 'Promosiya alına bilmədi';
      showToast(msg, 'error');
    } finally {
      setPurchasing(false);
    }
  };

  const paymentOptions: SelectOption[] = [];
  if (entityType && entityId && serviceBalanceAmount > 0) {
    paymentOptions.push({
      value: 'service_balance',
      label: `Xidmət balansı (${serviceBalanceAmount.toFixed(2)} ₼)`,
    });
  }
  paymentOptions.push({
    value: 'personal_balance',
    label: `Şəxsi hesab (${personalBalanceAmount.toFixed(2)} ₼)`,
  });
  paymentOptions.push({
    value: 'bank_card',
    label: 'Bank kartı',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" showCloseButton>
      <ModalHeader>Elanı Promosiya Et</ModalHeader>
      <ModalBody>
        <div className="space-y-6">
          {/* Listing Info */}
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
              {listing.images?.[0] ? (
                <Image
                  src={listing.images[0]}
                  alt={listing.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h4 className="font-medium text-gray-900 truncate">{listing.title}</h4>
              <p className="text-sm text-gray-500">
                {listing.price?.toLocaleString()} ₼
                {listing.location && ` • ${[listing.location.city, listing.location.district].filter(Boolean).join(', ')}`}
              </p>
            </div>
          </div>

          {/* Promotion Type Selection */}
          <div>
            <h4 className="font-medium text-gray-900 mb-3">Promosiya növünü seçin</h4>
            {loadingPricing ? (
              <Loading />
            ) : (
              <div className="grid gap-3">
                {PROMOTION_TYPES.map((type) => {
                  const pricingInfo = pricing.find(p => p.type.toUpperCase() === type.value);
                  const isSelected = selectedType === type.value;

                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setSelectedType(type.value)}
                      className={`p-4 rounded-lg border-2 text-left transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50'
                          : `${type.color} hover:border-gray-300`
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{type.icon}</span>
                          <div>
                            <div className="font-medium text-gray-900">{type.label}</div>
                            <div className="text-sm text-gray-600">{type.description}</div>
                            <div className="text-xs text-gray-500 mt-1">Müddət: 7 gün</div>
                          </div>
                        </div>
                        <div className="text-right">
                          {pricingInfo ? (
                            <>
                              {pricingInfo.discount > 0 && (
                                <div className="text-xs text-gray-400 line-through">
                                  {pricingInfo.basePrice.toFixed(2)} ₼
                                </div>
                              )}
                              <div className="font-bold text-gray-900">
                                {pricingInfo.finalPrice.toFixed(2)} ₼
                              </div>
                              {pricingInfo.discount > 0 && (
                                <div className="text-xs text-green-600">
                                  -{pricingInfo.discount}% endirim
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="text-gray-500">—</div>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment Method */}
          {selectedType && selectedPricing && (
            <div>
              <Select
                label="Ödəniş üsulu"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'service_balance' | 'personal_balance' | 'bank_card')}
                options={paymentOptions}
              />

              {paymentMethod === 'service_balance' && !canPayWithServiceBalance && (
                <Alert variant="warning" className="mt-2">
                  Xidmət balansı kifayət deyil. Şəxsi hesabdan ödəyin və ya paket alın.
                </Alert>
              )}

              {paymentMethod === 'personal_balance' && !canPayWithPersonalBalance && (
                <Alert variant="warning" className="mt-2">
                  Şəxsi hesab balansı kifayət deyil. Balansı artırın.
                </Alert>
              )}

              {paymentMethod === 'bank_card' && stripeUnavailable && (
                <Alert variant="error" className="mt-2">
                  Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.
                </Alert>
              )}

              {paymentMethod === 'bank_card' && !stripeUnavailable && (
                <div className="mt-3">
                  <label className="text-sm font-medium text-gray-700">Kart məlumatları</label>
                  <div className="mt-2 rounded-md border border-gray-200 bg-white px-3 py-2">
                    <CardElement
                      options={{
                        hidePostalCode: true,
                        style: {
                          base: {
                            fontSize: '14px',
                            color: '#111827',
                            '::placeholder': { color: '#9CA3AF' },
                          },
                        },
                      }}
                    />
                  </div>
                  {cardError && (
                    <p className="mt-1 text-xs text-red-600">{cardError}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Start Option - Now or Scheduled */}
          {selectedType && selectedPricing && (
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Başlama vaxtı</h4>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStartOption('now')}
                  className={`flex-1 p-3 rounded-lg border-2 text-center transition-all ${
                    startOption === 'now'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-lg mb-1">⚡</div>
                  <div className="font-medium text-gray-900">İndi Başla</div>
                  <div className="text-xs text-gray-500">Dərhal aktivləşdir</div>
                </button>
                <button
                  type="button"
                  onClick={() => setStartOption('scheduled')}
                  className={`flex-1 p-3 rounded-lg border-2 text-center transition-all ${
                    startOption === 'scheduled'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-lg mb-1">📅</div>
                  <div className="font-medium text-gray-900">Planlaşdır</div>
                  <div className="text-xs text-gray-500">Gələcək tarixə qur</div>
                </button>
              </div>

              {/* Date and Time Picker for Scheduled */}
              {startOption === 'scheduled' && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tarix
                      </label>
                      <input
                        type="date"
                        value={scheduledDate}
                        min={getMinDate()}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Vaxt
                      </label>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={(e) => setScheduledTime(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Promosiya seçilmiş tarix və vaxtda avtomatik aktivləşəcək. Ödəniş indi çıxılacaq.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Summary */}
          {selectedType && selectedPricing && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Seçilmiş promosiya:</span>
                <span className="font-medium">{selectedTypeConfig?.label}</span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-gray-600">Qiymət:</span>
                <span className="font-bold text-lg">{selectedPricing.finalPrice.toFixed(2)} ₼</span>
              </div>
              {selectedPricing.discount > 0 && (
                <div className="flex justify-between items-center mt-1">
                  <span className="text-gray-600">Paket endirimi:</span>
                  <span className="text-green-600">-{selectedPricing.discount}%</span>
                </div>
              )}
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-200">
                <span className="text-gray-600">Başlama:</span>
                <span className="font-medium">
                  {startOption === 'now' ? (
                    'Dərhal'
                  ) : (
                    <>
                      {scheduledDate && new Date(scheduledDate).toLocaleDateString('az-AZ')} {scheduledTime}
                    </>
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
      </ModalBody>
      <ModalFooter>
        <Button variant="outline" onClick={onClose} disabled={purchasing}>
          Ləğv et
        </Button>
        <Button
          variant="primary"
          onClick={handlePurchase}
          disabled={
            !selectedType ||
            purchasing ||
            (paymentMethod === 'service_balance' && !canPayWithServiceBalance) ||
            (paymentMethod === 'personal_balance' && !canPayWithPersonalBalance) ||
            (paymentMethod === 'bank_card' && stripeUnavailable) ||
            (startOption === 'scheduled' && !scheduledDate)
          }
        >
          {purchasing
            ? 'Gözləyin...'
            : startOption === 'scheduled'
            ? 'Planlaşdır'
            : 'Promosiya et'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
