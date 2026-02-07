'use client';

import { useState, useMemo } from 'react';
import { Elements, CardElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe, type StripeElements } from '@stripe/stripe-js';
import {
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Alert,
  Select,
  Card,
  type SelectOption,
} from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import {
  createPersonalAccountTopUpIntent,
  completePersonalAccountTransaction,
} from '@/shared/libs/api';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
  onTopUp: (amount: number, paymentMethod: string) => Promise<void>;
  onSuccess?: () => void;
}

const PAYMENT_METHODS: SelectOption[] = [
  { value: 'bank_card', label: 'Bank kartı' },
  { value: 'terminal', label: 'Terminallarda ödəniş' },
  { value: 'portmanat', label: 'Portmanat' },
];

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

interface TopUpFormProps extends TopUpModalProps {
  stripe: Stripe | null;
  elements: StripeElements | null;
  stripeUnavailable: boolean;
}

function TopUpForm({
  isOpen,
  onClose,
  currentBalance,
  onTopUp,
  onSuccess,
  stripe,
  elements,
  stripeUnavailable,
}: TopUpFormProps) {
  const { showToast } = useToast();
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('bank_card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCardError(null);

    const amountNum = parseFloat(amount);

    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      setError('Zəhmət olmasa düzgün məbləğ daxil edin');
      return;
    }

    if (amountNum < 1) {
      setError('Minimum məbləğ 1 AZN-dir');
      return;
    }

    if (amountNum > 10000) {
      setError('Maksimum məbləğ 10,000 AZN-dir');
      return;
    }

    try {
      setLoading(true);
      if (paymentMethod === 'bank_card') {
        if (stripeUnavailable || !stripe || !elements) {
          setError('Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.');
          return;
        }

        const intent = await createPersonalAccountTopUpIntent({
          amount: amountNum,
          paymentMethod: 'bank_card',
        });

        if (intent.paymentProvider !== 'stripe' || !intent.clientSecret) {
          await completePersonalAccountTransaction(intent.transaction.id);
          showToast('Balans uğurla artırıldı!', 'success');
          onSuccess?.();
          setAmount('');
          setPaymentMethod('bank_card');
          onClose();
          return;
        }

        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          setCardError('Kart məlumatları boşdur');
          return;
        }

        const result = await stripe.confirmCardPayment(intent.clientSecret, {
          payment_method: {
            card: cardElement,
          },
        });

        if (result.error) {
          setCardError(result.error.message || 'Ödəniş alınmadı');
          return;
        }

        if (result.paymentIntent?.status === 'succeeded') {
          showToast('Ödəniş uğurla tamamlandı. Balans yenilənir...', 'success');
          onSuccess?.();
          setAmount('');
          setPaymentMethod('bank_card');
          onClose();
          return;
        }

        showToast('Ödəniş emal olunur. Balans qısa müddətdə yenilənəcək.', 'info');
        onSuccess?.();
        setAmount('');
        setPaymentMethod('bank_card');
        onClose();
        return;
      }

      // Non-card methods: keep mock flow until provider is available
      await onTopUp(amountNum, paymentMethod);
      showToast('Balans uğurla artırıldı!', 'success');
      onSuccess?.();
      setAmount('');
      setPaymentMethod('bank_card');
      onClose();
    } catch (err: any) {
      const msg = err?.message || 'Balans artırılarkən xəta baş verdi';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [20, 50, 100, 200, 500];
  const newBalance = currentBalance + (parseFloat(amount) || 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showCloseButton
      className="w-full max-w-md max-h-[80vh]"
    >
      <ModalHeader>Şəxsi hesabın balansını artır</ModalHeader>
      <ModalBody className="flex-none">
        <form id="top-up-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Artırılacaq məbləğ, AZN"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min={1}
            max={10000}
            step={0.01}
            required
            error={error ?? undefined}
            containerClassName="w-full"
          />
          <div className="flex flex-wrap gap-2">
            {quickAmounts.map((q) => (
              <Button
                key={q}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(String(q))}
              >
                {q} ₼
              </Button>
            ))}
          </div>

          <Select
            label="Ödəniş üsulunu seç"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={PAYMENT_METHODS}
            required
            containerClassName="w-full"
          />

          {paymentMethod === 'bank_card' && !stripeUnavailable && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Kart məlumatları</label>
              <div className="rounded-md border border-gray-200 bg-white px-3 py-2">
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
              {(cardError || stripeUnavailable) && (
                <p className="text-xs text-red-600">
                  {cardError || 'Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.'}
                </p>
              )}
            </div>
          )}
          {paymentMethod === 'bank_card' && stripeUnavailable && (
            <Alert variant="error" className="text-sm">
              Stripe konfiqurasiyası yoxdur. Zəhmət olmasa daha sonra yenidən cəhd edin.
            </Alert>
          )}

          <Card padding="sm">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Cari balans</span>
              <span className="font-semibold text-gray-900">{currentBalance.toFixed(2)} ₼</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Yeni balans</span>
              <span className="font-semibold text-green-600">{newBalance.toFixed(2)} ₼</span>
            </div>
          </Card>

          <Alert variant="info" className="text-sm">
            «Balansı artır» düyməsini sıxmaqla siz İstifadəçi razılaşmasını və Ofertanı qəbul
            etdiyinizi təsdiqləmiş olursunuz.
          </Alert>
        </form>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
          Ləğv et
        </Button>
        <Button type="submit" variant="primary" disabled={loading || !amount} form="top-up-form">
          {loading ? 'Gözləyin...' : 'Balansı artır'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

function TopUpFormWithStripe(props: TopUpModalProps) {
  const stripe = useStripe();
  const elements = useElements();
  return (
    <TopUpForm
      {...props}
      stripe={stripe}
      elements={elements}
      stripeUnavailable={!stripeKey}
    />
  );
}

function TopUpFormNoStripe(props: TopUpModalProps) {
  return (
    <TopUpForm
      {...props}
      stripe={null}
      elements={null}
      stripeUnavailable={true}
    />
  );
}

export function TopUpModal(props: TopUpModalProps) {
  const shouldUseStripe = useMemo(() => !!stripePromise, []);
  if (shouldUseStripe && stripePromise) {
    return (
      <Elements stripe={stripePromise}>
        <TopUpFormWithStripe {...props} />
      </Elements>
    );
  }

  return <TopUpFormNoStripe {...props} />;
}
