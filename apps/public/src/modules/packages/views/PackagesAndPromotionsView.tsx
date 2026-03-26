'use client';

import { useState, useEffect } from 'react';
import { getApiErrorMessage } from '@/lib/apartments-shared';
import { UserPackage, Package, purchasePackage, checkListingPaymentStatus, REFRESH_BALANCE_EVENT, type ListingResponse, type UserPromotion, type ListingPaymentCheck } from '@/shared/libs/api';
import { useUserPackages, useServiceBalance, useListingBalance, useListingQuotaStatus, useIndividualAgentQuota, usePackages } from '../hooks';
import { useMyPromotions, useMyListingsForPromotion, usePromotionActions, usePromotionAnalytics, useScheduledPromotions } from '../hooks/usePromotions';
import { BalanceDisplay, PackageStatus, PackageCard, ListingQuotaWarning, PromotionAnalyticsDashboard, PackageUpgradeModal, ScheduledPromotionCard, FreeTrialCard } from '../components';
import { ActivePromotionCard } from '../components/ActivePromotionCard';
import { PromotionPurchaseModal } from '../components/PromotionPurchaseModal';
import { Button, Alert, Loading, Modal, ModalHeader, ModalBody, ModalFooter, EmptyState, EmptyStateIcons } from '@/design-system';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { OptimizedImage } from '@/shared/components/OptimizedImage';

interface PackagesAndPromotionsViewProps {
  entityType: 'residential_complex' | 'agency' | 'individual_agent';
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
  const { t } = useI18n();
  const { showToast } = useToast();
  const { packages: userPackages, activePackage, loading: userPackagesLoading, refresh: refreshUserPackages } = useUserPackages(
    entityType,
    entityId
  );
  const { balance: serviceBalance, loading: balanceLoading, refresh: refreshServiceBalance } = useServiceBalance(
    entityType,
    entityId
  );
  const { balance: listingBalance, loading: listingBalanceLoading } = useListingBalance(
    entityType === 'agency' ? entityId : undefined
  );
  const { status: quotaStatus } = useListingQuotaStatus(
    entityType === 'agency' ? entityId : undefined
  );
  const { quota: individualAgentQuota, loading: individualAgentQuotaLoading, refresh: refreshIndividualAgentQuota } = useIndividualAgentQuota();
  const { packages: availablePackages, loading: packagesLoading, error: packagesError } = usePackages(entityType);

  // Promotion hooks
  const { promotions, activePromotions, expiredPromotions, loading: promotionsLoading, refresh: refreshPromotions } = useMyPromotions();
  const { listings: myListings, loading: listingsLoading } = useMyListingsForPromotion();
  const { renewPromotion: renewPromotionAction, purchasing: renewingPromotion } = usePromotionActions();
  const { analytics: promotionAnalytics, loading: analyticsLoading } = usePromotionAnalytics();
  const { scheduledPromotions, loading: scheduledLoading, refresh: refreshScheduledPromotions } = useScheduledPromotions();

  const [activeTab, setActiveTab] = useState<'packages' | 'promotions'>('packages');
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<ListingPaymentCheck | null>(null);

  // Same source as Cabinet tab: trial is active when reason === 'trial'
  const isTrialActive = paymentStatus?.reason === 'trial' && (entityType === 'agency' || entityType === 'residential_complex');

  const loadPaymentStatus = () => {
    if (entityType === 'agency' || entityType === 'residential_complex') {
      checkListingPaymentStatus().then(setPaymentStatus).catch(() => setPaymentStatus(null));
    }
  };

  useEffect(() => {
    loadPaymentStatus();
  }, [entityType]);

  useEffect(() => {
    const handler = () => loadPaymentStatus();
    window.addEventListener(REFRESH_BALANCE_EVENT, handler);
    return () => window.removeEventListener(REFRESH_BALANCE_EVENT, handler);
  }, [entityType]);

  // Promotion state
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [selectedListingForPromotion, setSelectedListingForPromotion] = useState<ListingResponse | null>(null);
  const [promotionToRenew, setPromotionToRenew] = useState<UserPromotion | null>(null);

  // Upgrade state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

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
      if (refreshUserPackages) await refreshUserPackages();
      if (entityType === 'individual_agent' && refreshIndividualAgentQuota) await refreshIndividualAgentQuota();
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error, 'Paket satın alınarkən xəta baş verdi'), 'error');
    } finally {
      setPurchasing(false);
    }
  };

  const handlePromotionRenew = async (promotion: UserPromotion) => {
    if (!promotion.listing?.id) {
      showToast(t('listings.noListings'), 'error');
      return;
    }

    try {
      await renewPromotionAction(promotion.listing.id, promotion.type);
      showToast('Promosiya uğurla yeniləndi!', 'success');
      refreshPromotions();
    } catch (error: unknown) {
      showToast(getApiErrorMessage(error, 'Promosiya yenilənə bilmədi'), 'error');
    }
  };

  const handleOpenPromotionModal = (listing: ListingResponse) => {
    setSelectedListingForPromotion(listing);
    setShowPromotionModal(true);
  };

  const handlePromotionSuccess = () => {
    refreshPromotions();
    refreshScheduledPromotions();
    setShowPromotionModal(false);
    setSelectedListingForPromotion(null);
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
        <h2 className="text-xl font-bold text-gray-900 mb-4">
          {entityType === 'individual_agent' ? 'Elan kvotası' : 'Balanslar'}
        </h2>
        <BalanceDisplay
          serviceBalance={entityType === 'individual_agent' ? null : serviceBalance}
          listingBalance={entityType === 'individual_agent' ? null : listingBalance}
          individualAgentQuota={entityType === 'individual_agent' ? individualAgentQuota : undefined}
          loading={entityType === 'individual_agent' ? individualAgentQuotaLoading : balanceLoading}
          entityType={entityType}
          entityId={entityId}
          onBalanceUpdated={entityType === 'individual_agent' ? refreshIndividualAgentQuota : refreshServiceBalance}
        />
        {/* Listing Quota Warning for Agencies - only show if user had packages before */}
        {entityType === 'agency' && quotaStatus && userPackages.length > 0 && (
          <ListingQuotaWarning
            status={quotaStatus}
            className="mt-4"
            onUpgradeClick={() => {
              setActiveTab('packages');
            }}
          />
        )}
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
              {isTrialActive ? (
                <div className="space-y-6">
                  <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Aktiv Plan</h3>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-primary-600 text-body-lg">&#9203;</span>
                      <span className="font-medium text-primary-800">Trial aktivdir</span>
                    </div>
                    <p className="text-sm text-primary-700">
                      Trial ilə {paymentStatus?.trialRemaining ?? 0} elan qalıb.
                      {paymentStatus?.trialEndsAt && (
                        <span className="block mt-1">
                          Trial bitmə tarixi: {new Date(paymentStatus.trialEndsAt).toLocaleDateString('az-AZ', {
                            day: '2-digit',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </p>
                  </div>
                  {userPackages.filter(p => p.status === 'pending').length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Gözləyən Paketlər</h3>
                      <p className="text-sm text-gray-600 mb-3">
                        Trial bitəndən sonra aşağıdakı paketlər avtomatik aktivləşəcək.
                      </p>
                      <div className="space-y-3">
                        {userPackages.filter(p => p.status === 'pending').map((pkg) => (
                          <PackageStatus key={pkg.id} userPackage={pkg} onCancelled={refreshUserPackages} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : activePackage?.status === 'active' ? (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Aktiv Paket</h3>
                  <PackageStatus
                    userPackage={activePackage}
                    onUpgradeClick={() => setShowUpgradeModal(true)}
                  />
                </div>
              ) : (activePackage?.status === 'pending' || userPackages.filter(p => p.status === 'pending').length > 0) ? (
                <div className="space-y-6">
                  <Alert variant="warning">
                    <div className="font-medium">Paketiniz aktivləşdirilməyi gözləyir</div>
                    <div className="text-sm mt-1">
                      {entityType === 'individual_agent'
                        ? 'Paketin aktivləşdirilməsi üçün gözləyin.'
                        : `Paketin aktivləşdirilməsi üçün biznes səhifənizi (${entityType === 'agency' ? 'agentlik' : 'yaşayış kompleksi'}) dərc etməlisiniz.`}
                    </div>
                  </Alert>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Gözləyən Paketlər</h3>
                    <div className="space-y-3">
                      {userPackages.filter(p => p.status === 'pending').map((pkg) => (
                        <PackageStatus key={pkg.id} userPackage={pkg} onCancelled={refreshUserPackages} />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Show expired package warning only if user HAD a package before */}
                  {userPackages.some(p => p.status === 'expired' || p.status === 'cancelled') && (
                    <Alert variant="warning">
                      <div className="font-medium">Paketinizin müddəti bitib</div>
                      <div className="text-sm mt-1">
                        Elan yerləşdirməyə davam etmək üçün yeni paket seçin.
                      </div>
                    </Alert>
                  )}

                  {/* Package Selection - Always visible for users without active package */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Mövcud Paketlər</h3>
                    </div>

                    {packagesLoading ? (
                      <Loading />
                    ) : packagesError ? (
                      <Alert variant="error">{packagesError}</Alert>
                    ) : (
                      <div className="overflow-x-auto">
                        <div className="flex gap-4 pb-2 snap-x snap-mandatory items-stretch">
                          {/* Free Trial Card - First in list */}
                          <div className="min-w-[200px] sm:min-w-[230px] md:min-w-[250px] snap-start h-[700px]">
                            <FreeTrialCard entityType={entityType} entityId={entityId} />
                          </div>
                          {availablePackages.map((pkg) => (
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
                </div>
              )}

              {/* Show package history only if there are expired/cancelled packages or when there's an active package */}
              {(activePackage || userPackages.some(p => p.status === 'expired' || p.status === 'cancelled')) && userPackages.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Paket tarixçəsi</h3>
                  <div className="space-y-3">
                    {userPackages
                      .filter(pkg => pkg.id !== activePackage?.id && pkg.status !== 'pending') // Don't duplicate active or pending packages
                      .map((pkg) => (
                        <PackageStatus key={pkg.id} userPackage={pkg} onCancelled={refreshUserPackages} />
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="space-y-6">
              {/* Purchase New Promotion Section */}
              <div className="border-b border-gray-200 pb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Yeni Promosiya Al</h3>
                </div>

                {listingsLoading ? (
                  <Loading />
                ) : myListings.length === 0 ? (
                  <Alert variant="info">
                    Promosiya almaq üçün əvvəlcə elan yerləşdirməlisiniz.
                  </Alert>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {myListings.slice(0, 6).map((listing) => (
                      <button
                        key={listing.id}
                        onClick={() => handleOpenPromotionModal(listing)}
                        className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all text-left"
                      >
                        <div className="relative w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                          {listing.media?.[0]?.url ? (
                            <OptimizedImage
                              src={listing.media[0].url}
                              alt={listing.title}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-gray-900 truncate text-sm">{listing.title}</div>
                          <div className="text-xs text-gray-500">{listing.price?.toLocaleString()} ₼</div>
                        </div>
                        <div className="text-blue-600">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                          </svg>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {myListings.length > 6 && (
                  <p className="text-sm text-gray-500 mt-3">
                    Daha çox elan görmək üçün &ldquo;Mənim elanlarım&rdquo; bölməsini ziyarət edin.
                  </p>
                )}
              </div>

              {/* Active Promotions */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Aktiv Promosiyalar {activePromotions.length > 0 && `(${activePromotions.length})`}
                </h3>

                {promotionsLoading ? (
                  <Loading />
                ) : activePromotions.length === 0 ? (
                  <EmptyState
                    icon={EmptyStateIcons.document}
                    title="Aktiv promosiya yoxdur"
                    description="Elanlarınızı promosiya edərək daha çox müştəri əldə edin."
                    size="sm"
                  />
                ) : (
                  <div className="space-y-3">
                    {activePromotions.map((promotion) => (
                      <ActivePromotionCard
                        key={promotion.id}
                        promotion={promotion}
                        onRenew={handlePromotionRenew}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Scheduled Promotions */}
              {scheduledPromotions.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Planlaşdırılmış Promosiyalar ({scheduledPromotions.length})
                  </h3>
                  <div className="space-y-3">
                    {scheduledPromotions.map((promotion) => (
                      <ScheduledPromotionCard
                        key={promotion.id}
                        promotion={promotion}
                        onCancelled={refreshScheduledPromotions}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Expired Promotions */}
              {expiredPromotions.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Müddəti Bitmiş Promosiyalar ({expiredPromotions.length})
                  </h3>
                  <div className="space-y-3">
                    {expiredPromotions.slice(0, 5).map((promotion) => (
                      <ActivePromotionCard
                        key={promotion.id}
                        promotion={promotion}
                        onRenew={handlePromotionRenew}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Promotion Analytics Dashboard */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Promosiya Analitikası</h3>
                <PromotionAnalyticsDashboard
                  analytics={promotionAnalytics}
                  loading={analyticsLoading}
                />
              </div>
            </div>
          )}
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
                Ödəniş şəxsi hesab balansınızdan çıxılacaq.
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

      {/* Promotion Purchase Modal */}
      {selectedListingForPromotion && (
        <PromotionPurchaseModal
          isOpen={showPromotionModal}
          onClose={() => {
            setShowPromotionModal(false);
            setSelectedListingForPromotion(null);
          }}
          listing={selectedListingForPromotion}
          entityType={entityType}
          entityId={entityId}
          onSuccess={handlePromotionSuccess}
        />
      )}

      {/* Package Upgrade Modal - only when user has active package */}
      {activePackage?.status === 'active' && (
        <PackageUpgradeModal
          isOpen={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          currentPackageId={activePackage.id}
          onSuccess={() => {
            showToast('Paket uğurla yüksəldildi!', 'success');
            refreshUserPackages();
            refreshServiceBalance();
          }}
        />
      )}
    </div>
  );
}
