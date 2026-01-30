'use client';

import { useState } from 'react';
import { UserPackage, Package, purchasePackage } from '@/shared/libs/api';
import { useUserPackages, useServiceBalance, useListingBalance, usePackages } from '../hooks';
import { BalanceDisplay, PackageStatus, PackageCard } from '../components';
import { Button, Alert, Loading, Modal } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';

interface PackagesAndPromotionsViewProps {
  entityType: 'residential_complex' | 'agency';
  entityId: string;
}

// Using simple SVG icons
const PackageIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

const ShoppingCartIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

export function PackagesAndPromotionsView({ entityType, entityId }: PackagesAndPromotionsViewProps) {
  const { showToast } = useToast();
  const { packages: userPackages, activePackage, loading: userPackagesLoading, refresh: refreshUserPackages } = useUserPackages(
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
  const { packages: availablePackages, loading: packagesLoading, error: packagesError } = usePackages(entityType);

  const [activeTab, setActiveTab] = useState<'packages' | 'promotions'>('packages');
  const [showPackageSelection, setShowPackageSelection] = useState(false);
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
      setShowPackageSelection(false);
      if (refreshUserPackages) {
        await refreshUserPackages();
      }
    } catch (error: any) {
      showToast(error.message || 'Paket satın alınarkən xəta baş verdi', 'error');
    } finally {
      setPurchasing(false);
    }
  };

  if (userPackagesLoading || balanceLoading || listingBalanceLoading) {
    return (
      <div className="space-y-6">
        <Loading />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Balances */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Balanslar</h2>
        <BalanceDisplay
          serviceBalance={serviceBalance}
          listingBalance={listingBalance}
          loading={false}
        />
      </div>

      {/* Tabs: Packages and Promotions */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('packages')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'packages'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <PackageIcon />
                Paketlər
              </div>
            </button>
            <button
              onClick={() => setActiveTab('promotions')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'promotions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShoppingCartIcon />
                Yerləşdirmələr
              </div>
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'packages' && (
            <div className="space-y-4">
              {activePackage ? (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Aktiv Paket</h3>
                  <PackageStatus userPackage={activePackage} />
                </div>
              ) : userPackages.filter(p => p.status === 'pending').length > 0 ? (
                <div className="space-y-6">
                  <Alert variant="warning">
                    <div className="font-medium">Paketiniz aktivləşdirilməyi gözləyir</div>
                    <div className="text-sm mt-1">
                      Paketin aktivləşdirilməsi üçün biznes səhifənizi ({entityType === 'agency' ? 'agentlik' : 'yaşayış kompleksi'}) dərc etməlisiniz.
                    </div>
                  </Alert>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Gözləyən Paketlər</h3>
                    <div className="space-y-3">
                      {userPackages.filter(p => p.status === 'pending').map((pkg) => (
                        <PackageStatus key={pkg.id} userPackage={pkg} />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="text-center py-8">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Sizin hələki elan paketiniz yoxdur
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Burada yerləşdirmələr və elan paketləriniz əks olunacaq.
                    </p>
                    <Button
                      variant="primary"
                      onClick={() => setShowPackageSelection(true)}
                      leftIcon={<ShoppingCartIcon />}
                      className="whitespace-nowrap mx-auto"
                    >
                      Paket al
                    </Button>
                  </div>

                  {/* Package Selection (shown when "Paket al" is clicked) */}
                  {showPackageSelection && (
                    <div className="border-t border-gray-200 pt-6 mt-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Mövcud Paketlər</h3>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowPackageSelection(false);
                            setSelectedPackage(null);
                          }}
                        >
                          Bağla
                        </Button>
                      </div>

                      {packagesLoading ? (
                        <Loading />
                      ) : packagesError ? (
                        <Alert variant="error">{packagesError}</Alert>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                          {availablePackages.map((pkg) => (
                            <PackageCard
                              key={pkg.id}
                              pkg={pkg}
                              isSelected={selectedPackage?.id === pkg.id}
                              onSelect={setSelectedPackage}
                            />
                          ))}
                        </div>
                      )}

                      {selectedPackage && (
                        <div className="mt-6 flex justify-end">
                          <Button
                            variant="primary"
                            onClick={() => setShowPurchaseModal(true)}
                            leftIcon={<ShoppingCartIcon />}
                            className="whitespace-nowrap"
                          >
                            Satın al
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Show package history only if there are expired/cancelled packages or when there's an active package */}
              {(activePackage || userPackages.some(p => p.status === 'expired' || p.status === 'cancelled')) && userPackages.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Paket tarixçəsi</h3>
                  <div className="space-y-3">
                    {userPackages
                      .filter(pkg => pkg.id !== activePackage?.id) // Don't duplicate active package
                      .map((pkg) => (
                        <PackageStatus key={pkg.id} userPackage={pkg} />
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="space-y-4">
              <div className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-gray-100 rounded-full">
                    <ShoppingCartIcon />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mt-4 mb-2">
                  Aktiv yerləşdirmələr
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Burada aktiv promosiyalarınız (VIP, Premium, Marked) görünəcək.
                </p>
                <Alert variant="info" className="max-w-md mx-auto">
                  Yerləşdirmələr tezliklə əlavə ediləcək. Burada elanlarınız üçün satın aldığınız promosiyalar görünəcək.
                </Alert>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Purchase Modal */}
      <Modal
        isOpen={showPurchaseModal}
        onClose={() => setShowPurchaseModal(false)}
        title="Paket Satın Al"
      >
        {selectedPackage && (
          <div className="space-y-4">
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

            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={handlePurchase}
                disabled={purchasing}
                className="flex-1"
              >
                {purchasing ? 'Gözləyin...' : 'Təsdiqlə'}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowPurchaseModal(false)}
                disabled={purchasing}
              >
                Ləğv et
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
