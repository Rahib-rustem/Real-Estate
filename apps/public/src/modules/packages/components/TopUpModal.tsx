'use client';

import { useState } from 'react';
import { Modal, Button, Input, Alert, Select, type SelectOption } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
  onTopUp: (amount: number, paymentMethod: string) => Promise<void>;
}

const PAYMENT_METHODS = [
  { value: 'bank_card', label: 'Bank kartı' },
  { value: 'terminal', label: 'Terminallarda ödəniş' },
  { value: 'portmanat', label: 'Portmanat' },
];

export function TopUpModal({ isOpen, onClose, currentBalance, onTopUp }: TopUpModalProps) {
  const { showToast } = useToast();
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('bank_card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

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
      await onTopUp(amountNum, paymentMethod);
      showToast('Balans uğurla artırıldı!', 'success');
      setAmount('');
      setPaymentMethod('bank_card');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Balans artırılarkən xəta baş verdi');
      showToast(err.message || 'Balans artırılarkən xəta baş verdi', 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [20, 50, 100, 200, 500];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Şəxsi hesabın balansını artır" size="md">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Artırılacaq məbləğ, AZN:
          </label>
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min="1"
            max="10000"
            step="0.01"
            required
            className="w-full"
          />
          <div className="flex gap-2 mt-2 flex-wrap">
            {quickAmounts.map((quickAmount) => (
              <Button
                key={quickAmount}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAmount(quickAmount.toString())}
              >
                {quickAmount} ₼
              </Button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ödəniş üsulunu seç:
          </label>
          <Select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={PAYMENT_METHODS}
            className="w-full"
          />
        </div>

        {error && (
          <Alert variant="error">{error}</Alert>
        )}

        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-600">Cari balans:</span>
            <span className="font-semibold text-gray-900">{currentBalance.toFixed(2)} ₼</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Yeni balans:</span>
            <span className="font-semibold text-green-600">
              {(currentBalance + (parseFloat(amount) || 0)).toFixed(2)} ₼
            </span>
          </div>
        </div>

        <Alert variant="info" className="text-xs">
          «Balansı artır» düyməsini sıxmaqla siz İstifadəçi razılaşmasını və Ofertanı qəbul etdiyinizi təsdiqləmiş olursunuz.
        </Alert>

        <div className="flex gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={loading || !amount}
            className="flex-1"
          >
            {loading ? 'Gözləyin...' : 'Balansı artır'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
          >
            Ləğv et
          </Button>
        </div>
      </form>
    </Modal>
  );
}
