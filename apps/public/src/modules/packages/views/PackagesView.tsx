'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getApiErrorMessage } from '@/lib/apartments-shared';
import { Package, purchasePackage } from '@/shared/libs/api';
import { usePackages, useUserPackages, useServiceBalance, useListingBalance } from '../hooks';
import { PackageCard, BalanceDisplay, PackageStatus, CurrentPlanCard, FreeTrialCard } from '../components';
import { Button, Alert, Loading, Modal, ModalHeader, ModalBody, ModalFooter } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
// Using simple SVG icons instead of lucide-react
const ShoppingCartIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

interface PackagesViewProps {
  entityType: 'residential_complex' | 'agency';
  entityId: string;
  entityName?: string;
}

export function PackagesView({ entityType, entityId, entityName }: PackagesViewProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const { packages, loading: packagesLoading, error: packagesError } = usePackages(entityType);
  const { packages: userPackages, activePackage, loading: userPackagesLoading } = useUserPackages(
    entityType,
    entityId
  );
  const { balance: serviceBalance, loading: balanceLoading } = useServiceBalance(
    entityType,
    entityId
  );
  const { balance: listingBalance, loading: listingBalanceLoading } = useListingBalance(
    entityType === 'agency' ? entityId : undefined
  );

  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchasing, setPurchasing] = useState(false);

  const handlePurchase = async () => {
    if (!selectedPackage) return;

    try {
      setPurchasing(true);
      await purchasePackage({
        packageId: selectedPackage.id,
        entityType,
        entityId,
        paymentRef: `payment_${Date.now()}`,
      });

      showToast('Paket uğurla satın alındı!', 'success');
      setShowPurchaseModal(false);
      setSelectedPackage(null);
      // Navigate to cabinet to see the package
      setTimeout(() => {
        router.push('/cabinet?tab=packages');
      }, 1500);
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error, 'Paket satın alınarkən xəta baş verdi'), 'error');
    } finally {
      setPurchasing(false);
    }
  };

  if (packagesLoading || userPackagesLoading) {
    return (
      <div className="space-y-6">
        <Loading />
      </div>
    );
  }

  if (packagesError) {
    return (
      <Alert variant="error">
        Paketlər yüklənərkən xəta baş verdi: {packagesError}
      </Alert>
    );
  }

  // Find pending packages (purchased but not yet activated)
  const pendingPackages = userPackages.filter(p => p.status === 'pending');

  const scrollToPackages = () => {
    document.getElementById('available-packages')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Active Package Status - only when status is active */}
      {activePackage?.status === 'active' && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Aktiv Paket</h2>
          <PackageStatus userPackage={activePackage} />
        </div>
      )}

      {/* Pending Packages (purchased but waiting for activation) */}
      {pendingPackages.length > 0 && activePackage?.status !== 'active' && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Gözləyən Paketlər</h2>
          <Alert variant="warning" className="mb-4">
            <div className="font-medium">Paketiniz aktivləşdirilməyi gözləyir</div>
            <div className="text-sm mt-1">
              Paketin aktivləşdirilməsi üçün biznes səhifənizi (agentlik/kompleks) dərc etməlisiniz.
            </div>
          </Alert>
          {pendingPackages.map((pkg) => (
            <PackageStatus key={pkg.id} userPackage={pkg} />
          ))}
        </div>
      )}

      {/* Balances */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Balanslar</h2>
        <BalanceDisplay
          serviceBalance={serviceBalance}
          listingBalance={listingBalance}
          loading={balanceLoading || listingBalanceLoading}
        />
      </div>

      {/* Package Selection - includes Free Trial as first card */}
      <div id="available-packages">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Planlar</h2>
          {selectedPackage && (
            <Button
              variant="primary"
              onClick={() => setShowPurchaseModal(true)}
              className="flex items-center gap-2"
            >
              <ShoppingCartIcon />
              Satın al
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <div className="flex gap-6 pb-2 snap-x snap-mandatory items-stretch">
            {/* Free Trial Card - First in list */}
            <div className="min-w-[200px] sm:min-w-[230px] md:min-w-[250px] snap-start h-[700px]">
              <FreeTrialCard entityType={entityType} entityId={entityId} />
            </div>
            {packages.map((pkg) => (
              <div key={pkg.id} className="min-w-[200px] sm:min-w-[230px] md:min-w-[250px] snap-start h-[700px]">
                <PackageCard
                  pkg={pkg}
                  isSelected={selectedPackage?.id === pkg.id}
                  onSelect={setSelectedPackage}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Purchase Modal */}
      <Modal
        isOpen={showPurchaseModal}
        onClose={() => setShowPurchaseModal(false)}
        size="md"
        showCloseButton
        className="w-full max-w-2xl"
      >
        <ModalHeader>Paket Satın Al</ModalHeader>
        <ModalBody className="space-y-4">
          {selectedPackage && (
            <>
              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">{selectedPackage.nameAz}</h3>
                <div className="space-y-1 text-sm text-gray-600">
                  <div>Qiymət: {parseFloat(selectedPackage.price).toFixed(2)} ₼</div>
                  <div>Müddət: {selectedPackage.durationDays} gün</div>
                  <div>Xidmət balansı: {parseFloat(selectedPackage.serviceBalance).toFixed(2)} ₼</div>
                  {selectedPackage.listingBalance && (
                    <div>Elan kvotası: {selectedPackage.listingBalance} elan</div>
                  )}
                  {selectedPackage.discountPercent > 0 && (
                    <div className="text-green-600">Endirim: {selectedPackage.discountPercent}%</div>
                  )}
                </div>
              </div>

              <Alert variant="info">
                Ödəniş prosesi tezliklə əlavə ediləcək. Hazırda test məqsədi ilə paket avtomatik aktivləşdiriləcək.
              </Alert>
            </>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="outline"
            onClick={() => setShowPurchaseModal(false)}
            disabled={purchasing}
          >
            Ləğv et
          </Button>
          <Button
            variant="primary"
            onClick={handlePurchase}
            disabled={purchasing}
          >
            {purchasing ? 'Gözləyin...' : 'Təsdiqlə'}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
