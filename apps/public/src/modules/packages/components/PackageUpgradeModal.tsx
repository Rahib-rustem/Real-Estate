'use client';

import { useState } from 'react';
import { getApiErrorMessage } from '@apartments/shared';
import { Modal, ModalHeader, Button, Alert, Loading } from '@/design-system';
import { usePackageUpgrade } from '../hooks/usePackages';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { UpgradeOption, UserPackage } from '@/shared/libs/api';

interface PackageUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPackageId: string;
  onSuccess?: (newPackage: UserPackage) => void;
}

export function PackageUpgradeModal({
  isOpen,
  onClose,
  currentPackageId,
  onSuccess,
}: PackageUpgradeModalProps) {
  const { t } = useI18n();
  const { upgradeOptions, loading, error, upgrading, performUpgrade } = usePackageUpgrade(
    isOpen ? currentPackageId : undefined
  );
  const [selectedOption, setSelectedOption] = useState<UpgradeOption | null>(null);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);

  const handleUpgrade = async () => {
    if (!selectedOption) return;

    try {
      setUpgradeError(null);
      const newPackage = await performUpgrade(selectedOption.package.id);
      onSuccess?.(newPackage);
      onClose();
    } catch (err: any) {
      setUpgradeError(getApiErrorMessage(err, 'Paket yüksəltmə xətası'));
    }
  };

  const handleClose = () => {
    setSelectedOption(null);
    setUpgradeError(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <ModalHeader>{t('packages.upgradePackage')}</ModalHeader>
      <div className="space-y-6">
        {loading ? (
          <Loading />
        ) : error ? (
          <Alert variant="error">{error}</Alert>
        ) : !upgradeOptions || upgradeOptions.upgradeOptions.length === 0 ? (
          <Alert variant="info">
            {t('packages.alreadyHighest')}
          </Alert>
        ) : (
          <>
            {/* Pro-rated Credit Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-semibold text-green-800 mb-2">Kredit Hesablaması</h4>
              <div className="text-sm text-green-700 space-y-1">
                <div className="flex justify-between">
                  <span>Qalan günlər:</span>
                  <span className="font-medium">
                    {upgradeOptions.proRatedCredit.daysRemaining} / {upgradeOptions.proRatedCredit.totalDays} gün
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>İstifadə olunmamış hissə:</span>
                  <span className="font-medium">{upgradeOptions.proRatedCredit.percentRemaining}%</span>
                </div>
                <div className="flex justify-between border-t border-green-200 pt-2 mt-2">
                  <span className="font-semibold">Kredit məbləği:</span>
                  <span className="font-bold text-green-800">
                    {upgradeOptions.proRatedCredit.creditAmount.toFixed(2)} AZN
                  </span>
                </div>
              </div>
              <p className="text-xs text-green-600 mt-3">
                Bu kredit yüksəltmə qiymətindən avtomatik çıxılacaq.
              </p>
            </div>

            {/* Current Package Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-600 mb-2">Cari Paket</h4>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-900">
                  {upgradeOptions.currentPackage.package?.nameAz}
                </span>
                <span className="text-gray-600">
                  {parseFloat(upgradeOptions.currentPackage.package?.price || '0').toFixed(2)} AZN
                </span>
              </div>
            </div>

            {/* Upgrade Options */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Yüksəltmə Seçimləri</h4>
              <div className="space-y-3">
                {upgradeOptions.upgradeOptions.map((option) => (
                  <button
                    key={option.package.id}
                    onClick={() => setSelectedOption(option)}
                    className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                      selectedOption?.package.id === option.package.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-900">{option.package.nameAz}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          {option.package.descriptionAz || option.package.description}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            {option.package.durationDays} gün
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            {parseFloat(option.package.serviceBalance).toFixed(0)} AZN xidmət
                          </span>
                          {option.package.listingBalance && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                              {option.package.listingBalance} elan
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <div className="text-sm text-gray-500 line-through">
                          {option.originalPrice.toFixed(2)} AZN
                        </div>
                        <div className="text-xl font-bold text-blue-600">
                          {option.upgradePrice.toFixed(2)} AZN
                        </div>
                        <div className="text-xs text-green-600">
                          {option.savings.toFixed(2)} AZN qənaət
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {upgradeError && <Alert variant="error">{upgradeError}</Alert>}

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={handleUpgrade}
                disabled={!selectedOption || upgrading}
                className="flex-1"
              >
                {upgrading
                  ? 'Gözləyin...'
                  : selectedOption
                  ? `${selectedOption.upgradePrice.toFixed(2)} AZN Ödə və Yüksəlt`
                  : 'Paket Seçin'}
              </Button>
              <Button variant="outline" onClick={handleClose} disabled={upgrading}>
                Ləğv et
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
