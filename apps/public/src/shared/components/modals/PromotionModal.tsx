'use client';

import { useState, useEffect, useMemo } from 'react';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe, type StripeElements } from '@stripe/stripe-js';
import { createPromotionPayment } from '@/shared/libs/api';
import { usePersonalAccount } from '@/modules/packages/hooks/usePersonalAccount';
import { getPromotionDisplay } from '@/shared/constants/promotionDisplay';

interface PromotionModalProps {
  listingId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultSelectedType?: string;
}

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

interface PromotionModalInnerProps extends PromotionModalProps {
  stripe: Stripe | null;
  elements: StripeElements | null;
  stripeUnavailable: boolean;
}

function PromotionModalInner({
  listingId,
  isOpen,
  onClose,
  onSuccess,
  defaultSelectedType,
  stripe,
  elements,
  stripeUnavailable,
}: PromotionModalInnerProps) {
  const [selectedType, setSelectedType] = useState<string>(defaultSelectedType || '');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'bank_card' | 'portmanat' | 'personal_balance'>('bank_card');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [cardError, setCardError] = useState<string>('');
  const { account, loading: accountLoading } = usePersonalAccount();

  const promotionCatalog = useMemo(
    () => ({
      HIGHLIGHT: {
        title: 'Elanı irəli çək',
        description:
          'Elan bütün və Yeni tikili almaq elanlarının axtarış nəticələrinin içində birinci yerə qalxacaq.',
        accent: 'bg-yellow-50 border-yellow-200',
        plans: [
          { id: 'highlight-1', label: '1 dəfə', price: 3 },
          { id: 'highlight-3', label: '3 dəfə (24 saatdan bir)', price: 6, oldPrice: 9 },
          { id: 'highlight-5', label: '5 dəfə (24 saatdan bir)', price: 9, oldPrice: 15 },
          { id: 'highlight-10', label: '10 dəfə (24 saatdan bir)', price: 15, oldPrice: 30 },
        ],
      },
      FEATURED: {
        title: 'VIP Elan',
        description:
          'Elan VIP bölməsində və Yeni tikili almaq elanlarının axtarış nəticələrinin içində təsadüfi qaydada göstəriləcək.',
        accent: 'bg-purple-50 border-purple-200',
        highlight: {
          before: '1 DƏFƏ İRƏLİ ÇƏK',
          now: 'HƏR GÜN İRƏLİ ÇƏK',
          bonus: 'BONUS',
        },
        plans: [
          { id: 'vip-1', label: '1 gün', note: '2 irəli çək (8 saatdan bir)', price: 5 },
          { id: 'vip-5', label: '5 gün', price: 15, oldPrice: 25 },
          { id: 'vip-15', label: '15 gün', price: 25, oldPrice: 75 },
          { id: 'vip-30', label: '30 gün', price: 35, oldPrice: 150 },
        ],
      },
      TOP_PLACEMENT: {
        title: 'Premium Elan',
        description:
          'Elan əsas səhifədə göstəriləcək və xidmətin aktivlik müddətinin sonunadək orada qalacaq.',
        accent: 'bg-blue-50 border-blue-200',
        highlight: {
          before: '1 DƏFƏ İRƏLİ ÇƏK + VIP',
          now: 'HƏR GÜN İRƏLİ ÇƏK + VIP',
          bonus: 'BONUS',
        },
        plans: [
          { id: 'premium-1', label: '1 gün', note: '3 irəli çək (8 saatdan bir)', price: 7 },
          { id: 'premium-5', label: '5 gün', price: 20, oldPrice: 35 },
          { id: 'premium-15', label: '15 gün', price: 40, oldPrice: 105 },
          { id: 'premium-30', label: '30 gün', price: 60, oldPrice: 210 },
        ],
      },
    }),
    [],
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedType(defaultSelectedType || '');
    }
  }, [isOpen, defaultSelectedType]);

  useEffect(() => {
    if (!selectedType) return;
    const plans = promotionCatalog[selectedType as keyof typeof promotionCatalog]?.plans || [];
    setSelectedPlanId(plans[0]?.id || '');
  }, [selectedType, promotionCatalog]);

  const handlePromote = async () => {
    if (!selectedType) {
      setError('Zəhmət olmasa promosyon növü seçin');
      return;
    }

    if (!selectedPlanId) {
      setError('Xidmətin müddətini seçin');
      return;
    }

    setIsLoading(true);
    setError('');
    setCardError('');

    try {
      const plan = promotionCatalog[selectedType as keyof typeof promotionCatalog]?.plans.find(
        item => item.id === selectedPlanId,
      );
      if (!plan) {
        setError('Xidmətin müddətini seçin');
        setIsLoading(false);
        return;
      }

      if (paymentMethod === 'personal_balance') {
        const balance = account?.balance ?? 0;
        if (plan && balance < plan.price) {
          setError('Şəxsi hesab balansı kifayət etmir');
          setIsLoading(false);
          return;
        }
      }

      const paymentIntent = await createPromotionPayment(listingId, selectedType, {
        paymentMethod,
      });

      if ((paymentIntent as any).paidWithServiceBalance || (paymentIntent as any).promotion) {
        if (onSuccess) onSuccess();
        onClose();
        return;
      }

      if (paymentIntent.clientSecret && paymentMethod === 'bank_card') {
        if (stripeUnavailable || !stripe || !elements) {
          setCardError('Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.');
          setIsLoading(false);
          return;
        }
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          setCardError('Kart məlumatları boşdur');
          setIsLoading(false);
          return;
        }
        const confirmation = await stripe.confirmCardPayment(paymentIntent.clientSecret, {
          payment_method: { card: cardElement },
        });
        if (confirmation.error) {
          setCardError(confirmation.error.message || 'Ödəniş uğursuz oldu');
          setIsLoading(false);
          return;
        }
        if (onSuccess) onSuccess();
        onClose();
        return;
      }

      if (paymentIntent.status === 'completed') {
        if (onSuccess) onSuccess();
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
    { key: 'HIGHLIGHT' },
    { key: 'FEATURED' },
    { key: 'TOP_PLACEMENT' },
  ];

  const selectedConfig = selectedType ? promotionCatalog[selectedType as keyof typeof promotionCatalog] : null;

  const formatPrice = (value: number) =>
    new Intl.NumberFormat('az-AZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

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
              <h2 className="text-2xl font-bold text-gray-900">
                {selectedConfig?.title || 'Elanı irəli çək'}
              </h2>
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

            <div className="space-y-4">
              {promotionTypes.map(({ key }) => {
                const promo = promotionCatalog[key as keyof typeof promotionCatalog];
                if (!promo) return null;

                const display = getPromotionDisplay(key);
                const isSelected = selectedType === key;
                const borderClass = isSelected ? 'border-gray-900 shadow-sm' : 'border-gray-200';

                return (
                  <button
                    key={key}
                    onClick={() => setSelectedType(key)}
                    className={`w-full text-left p-4 border rounded-xl transition-all ${borderClass} ${promo.accent}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="text-2xl flex-shrink-0" aria-hidden>
                          {display.icon}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900">{promo.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">{promo.description}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="flex-shrink-0 text-green-600">
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedConfig && (
              <div className="mt-6 space-y-6">
                <p className="text-sm text-gray-700">{selectedConfig.description}</p>

                {selectedConfig.highlight && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-gray-200 p-3 text-center">
                      <div className="text-xs text-gray-500 uppercase">Əvvəl</div>
                      <div className="text-sm font-semibold text-gray-900 mt-1">
                        {selectedConfig.highlight.before}
                      </div>
                    </div>
                    <div className="rounded-lg border border-gray-900 bg-gray-900 text-white p-3 text-center">
                      <div className="text-xs uppercase opacity-80">İndi</div>
                      <div className="text-sm font-semibold mt-1">{selectedConfig.highlight.now}</div>
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-center">
                      <div className="text-xs text-amber-700 uppercase">Bonus</div>
                      <div className="text-sm font-semibold text-amber-900 mt-1">
                        {selectedConfig.highlight.bonus}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-xs font-semibold text-gray-500 tracking-wide uppercase mb-3">
                    Xidmətin müddətini seçin
                  </div>
                  <div className="space-y-2">
                    {selectedConfig.plans.map(plan => (
                      <button
                        key={plan.id}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`w-full flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-all ${
                          selectedPlanId === plan.id
                            ? 'border-gray-900 bg-gray-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold text-gray-900">{plan.label}</div>
                          {plan.note && <div className="text-xs text-gray-500 mt-1">{plan.note}</div>}
                        </div>
                        <div className="text-right">
                          {plan.oldPrice && (
                            <div className="text-xs text-gray-400 line-through">
                              {formatPrice(plan.oldPrice)} AZN
                            </div>
                          )}
                          <div className="text-sm font-semibold text-gray-900">
                            {formatPrice(plan.price)} AZN
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-gray-500 tracking-wide uppercase mb-3">
                    Ödəniş üsulunu seçin
                  </div>
                  {paymentMethod === 'bank_card' && stripeUnavailable && (
                    <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                      Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'bank_card', label: 'Bank kartı' },
                      { id: 'portmanat', label: 'Portmanat' },
                      {
                        id: 'personal_balance',
                        label: `Şəxsi hesab (${accountLoading ? '...' : `${formatPrice(account?.balance ?? 0)} AZN`})`,
                      },
                    ].map(method => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id as typeof paymentMethod)}
                        className={`rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                          paymentMethod === method.id
                            ? 'border-gray-900 bg-gray-900 text-white'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {method.label}
                      </button>
                    ))}
                  </div>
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

                <p className="text-xs text-gray-500">
                  «Ödə» düyməsini sıxmaqla siz bina.az-ın İstifadəçi razılaşmasını və Ofertanı qəbul etdiyinizi təsdiqləmiş olursunuz.
                </p>
              </div>
            )}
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
              disabled={!selectedType || !selectedPlanId || isLoading}
              className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-black disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Gözləyin...' : 'Ödə'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PromotionModalWithStripe(props: PromotionModalProps) {
  const stripe = useStripe();
  const elements = useElements();
  return (
    <PromotionModalInner
      {...props}
      stripe={stripe}
      elements={elements}
      stripeUnavailable={!stripeKey}
    />
  );
}

function PromotionModalNoStripe(props: PromotionModalProps) {
  return (
    <PromotionModalInner
      {...props}
      stripe={null}
      elements={null}
      stripeUnavailable={true}
    />
  );
}

export function PromotionModal(props: PromotionModalProps) {
  const shouldUseStripe = useMemo(() => !!stripePromise, []);
  if (shouldUseStripe && stripePromise) {
    return (
      <Elements stripe={stripePromise}>
        <PromotionModalWithStripe {...props} />
      </Elements>
    );
  }
  return <PromotionModalNoStripe {...props} />;
}
