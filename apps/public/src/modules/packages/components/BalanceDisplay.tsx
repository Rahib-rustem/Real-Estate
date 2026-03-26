'use client';

import { useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@apartments/shared';
import { ServiceBalance, ListingBalance, topUpServiceBalance } from '@/shared/libs/api';
import { Card, Loading, Button, Input, Modal, ModalHeader, ModalBody, ModalFooter } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import { usePersonalAccount } from '../hooks/usePersonalAccount';

// Using simple SVG icons instead of lucide-react
const WalletIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
  </svg>
);

const FileTextIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

// Plus icon
const PlusIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

export interface IndividualAgentQuotaDisplay {
  quota: number;
  used: number;
  remaining: number;
}

interface BalanceDisplayProps {
  serviceBalance?: ServiceBalance | null;
  listingBalance?: ListingBalance | null;
  /** Fərdi agent: show only "Elan kvotası: X qaldı" (no service balance) */
  individualAgentQuota?: IndividualAgentQuotaDisplay | null;
  loading?: boolean;
  entityType?: 'residential_complex' | 'agency' | 'individual_agent';
  entityId?: string;
  onBalanceUpdated?: () => void;
}

export function BalanceDisplay({ serviceBalance, listingBalance, individualAgentQuota, loading, entityType, entityId, onBalanceUpdated }: BalanceDisplayProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const { account } = usePersonalAccount();
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState(10);
  const [isTopUpLoading, setIsTopUpLoading] = useState(false);

  const personalBalance = account ? Number(account.balance) : 0;
  const canTopUp = entityType && entityId && personalBalance > 0;

  const handleTopUp = async () => {
    if (!entityType || !entityId) return;
    // Service balance top-up only applies to agency and residential_complex
    if (entityType === 'individual_agent') return;

    try {
      setIsTopUpLoading(true);
      await topUpServiceBalance(entityType, entityId, topUpAmount);
      showToast(t('cabinet.topUpSuccess').replace('{{amount}}', String(topUpAmount)), 'success');
      setShowTopUpModal(false);
      setTopUpAmount(10);
      onBalanceUpdated?.();
    } catch (error: any) {
      showToast(getApiErrorMessage(error, t('common.error')), 'error');
    } finally {
      setIsTopUpLoading(false);
    }
  };
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6">
          <Loading />
        </Card>
        {listingBalance != null && (
          <Card className="p-6">
            <Loading />
          </Card>
        )}
      </div>
    );
  }

  // Fərdi agent: only quota card, no service balance
  if (individualAgentQuota != null) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500 rounded-lg">
                <FileTextIcon />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600">{t('cabinet.listingQuota')}</h3>
                <p className="text-xs text-gray-500">{t('cabinet.fromIndividualPackage')}</p>
              </div>
            </div>
          </div>
          <div className="text-3xl font-bold text-gray-900 mb-2">
            {individualAgentQuota.remaining} {t('cabinet.remaining')}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {individualAgentQuota.used} / {individualAgentQuota.quota} {t('cabinet.listingsUsed')}
          </p>
          {individualAgentQuota.quota > 0 && (
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.max(0, (individualAgentQuota.remaining / individualAgentQuota.quota) * 100)}%`,
                }}
              />
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {serviceBalance != null && (
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-lg text-white">
                <WalletIcon />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600">{t('cabinet.serviceBalance')}</h3>
                <p className="text-xs text-gray-500">{t('cabinet.forPromotions')}</p>
              </div>
            </div>
            {canTopUp && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowTopUpModal(true)}
                className="text-xs"
                leftIcon={<PlusIcon />}
              >
                {t('cabinet.increase')}
              </Button>
            )}
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {serviceBalance ? parseFloat(serviceBalance.balance).toFixed(2) : '0.00'} ₼
          </div>
          {serviceBalance && (
            <p className="text-xs text-gray-500 mt-2">
              {t('cabinet.lastUpdated')} {new Date(serviceBalance.lastUpdated).toLocaleDateString('az-AZ')}
            </p>
          )}
        </Card>
      )}

      {listingBalance != null && (
        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500 rounded-lg">
                <FileTextIcon />
              </div>
              <div>
                <h3 className="text-sm font-medium text-gray-600">{t('cabinet.listingQuota')}</h3>
                <p className="text-xs text-gray-500">{t('cabinet.forFreeListings')}</p>
              </div>
            </div>
          </div>
          {listingBalance && listingBalance.quota != null ? (
            <>
              <div className="text-3xl font-bold text-gray-900 mb-2">
                {(listingBalance.quota || 0) - (listingBalance.used || 0)} / {listingBalance.quota || 0}
              </div>
              {listingBalance.quota > 0 && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{
                      width: `${(((listingBalance.quota || 0) - (listingBalance.used || 0)) / (listingBalance.quota || 1)) * 100}%`,
                    }}
                  />
                </div>
              )}
              <p className="text-xs text-gray-500 mt-2">
                {listingBalance.used || 0} {t('cabinet.listingsUsed')}
              </p>
            </>
          ) : (
            <div className="text-3xl font-bold text-gray-900">0 / 0</div>
          )}
        </Card>
      )}

      {/* Service Balance Top-up Modal */}
      <Modal
        isOpen={showTopUpModal}
        onClose={() => setShowTopUpModal(false)}
        size="md"
        className="w-full max-w-md"
        showCloseButton
      >
        <ModalHeader>{t('cabinet.topUpServiceBalance')}</ModalHeader>
        <ModalBody className="space-y-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">{t('cabinet.personalBalance')}</p>
            <p className="text-2xl font-bold text-blue-600">{personalBalance.toFixed(2)} ₼</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('cabinet.amountToTopUp')}
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {[5, 10, 20, 50, 100].map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  variant="outline"
                  onClick={() => setTopUpAmount(amount)}
                  disabled={amount > personalBalance}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    topUpAmount === amount
                      ? 'bg-blue-600 text-white'
                      : amount > personalBalance
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {amount} ₼
                </Button>
              ))}
            </div>
            <Input
              type="number"
              min={1}
              max={personalBalance}
              value={String(topUpAmount)}
              onChange={(e) => setTopUpAmount(Math.min(Number(e.target.value), personalBalance))}
              className="w-full"
            />
          </div>

          {topUpAmount > personalBalance && (
            <p className="text-sm text-red-600">
              {t('cabinet.insufficientBalance')}
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => setShowTopUpModal(false)}
            disabled={isTopUpLoading}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={handleTopUp}
            disabled={isTopUpLoading || topUpAmount <= 0 || topUpAmount > personalBalance}
          >
            {isTopUpLoading ? t('auth.wait') : `${topUpAmount} ₼ ${t('cabinet.increase')}`}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
