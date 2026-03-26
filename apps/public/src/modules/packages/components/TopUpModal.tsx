'use client';

import { useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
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
import { getApiErrorMessage } from '@apartments/shared';
import { useToast } from '@/shared/contexts/ToastContext';
import { createPersonalAccountTopUpIntent } from '@/shared/libs/api';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
  onTopUp: (amount: number, paymentMethod: string) => Promise<void>;
  onSuccess?: () => void;
}

export function TopUpModal({
  isOpen,
  onClose,
  currentBalance,
  onTopUp,
  onSuccess,
}: TopUpModalProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const paymentMethods: SelectOption[] = [
    { value: 'bank_card', label: t('packages.bankCard') },
    { value: 'terminal', label: t('packages.terminalPayment') },
    { value: 'portmanat', label: t('packages.portmanat') },
  ];
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('bank_card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(amount);

    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      setError(t('packages.enterValidAmount'));
      return;
    }

    if (amountNum < 1) {
      setError(t('packages.minAmount'));
      return;
    }

    if (amountNum > 10000) {
      setError(t('packages.maxAmount'));
      return;
    }

    try {
      setLoading(true);

      if (paymentMethod === 'bank_card') {
        // Create payment order on the server, then redirect to bank's HPP
        const result = await createPersonalAccountTopUpIntent({
          amount: amountNum,
          paymentMethod: 'bank_card',
        });

        if (result.paymentUrl) {
          // Redirect user to the bank's hosted payment page
          // After payment, the bank redirects back to our /payment-callback
          // which verifies and redirects to /cabinet/balance?success=true
          showToast(t('packages.redirectingToPayment'), 'info');
          window.location.href = result.paymentUrl;
          return;
        }

        // Mock provider — no redirect needed, payment auto-completes
        showToast(t('packages.topUpSuccessToast'), 'success');
        onSuccess?.();
        setAmount('');
        setPaymentMethod('bank_card');
        onClose();
        return;
      }

      // Non-card methods (terminal, portmanat)
      await onTopUp(amountNum, paymentMethod);
      showToast('Balans uğurla artırıldı!', 'success');
      onSuccess?.();
      setAmount('');
      setPaymentMethod('bank_card');
      onClose();
    } catch (err: any) {
      const msg = getApiErrorMessage(err, t('packages.topUpError'));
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
      <ModalHeader>{t('packages.topUpPersonalBalance')}</ModalHeader>
      <ModalBody className="flex-none">
        <form id="top-up-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t('packages.amountLabel')}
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
            label={t('packages.selectPaymentMethod')}
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={paymentMethods}
            required
            containerClassName="w-full"
          />

          {paymentMethod === 'bank_card' && (
            <Alert variant="info" className="text-sm">
              «Balansı artır» düyməsini sıxdıqdan sonra siz bankın təhlükəsiz ödəniş
              səhifəsinə yönləndiriləcəksiniz.
            </Alert>
          )}

          <Card padding="sm">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">{t('packages.currentBalance')}</span>
              <span className="font-semibold text-gray-900">{currentBalance.toFixed(2)} ₼</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">{t('packages.newBalance')}</span>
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
          {t('common.cancel')}
        </Button>
        <Button type="submit" variant="primary" disabled={loading || !amount} form="top-up-form">
          {loading ? t('auth.wait') : t('cabinet.topUpBalance')}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
