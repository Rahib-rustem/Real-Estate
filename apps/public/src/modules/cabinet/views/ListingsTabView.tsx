'use client';

import { useState } from 'react';
import { Button } from '@/design-system';
import { cn } from '@/design-system/utils';
import { ListingCard } from '@/shared/components/listings';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { ListingResponse } from '@/lib/apartments-shared';
import { ListingStatus } from '@/lib/apartments-shared';
import { ListingsSkeleton } from '../components/ListingsSkeleton';
import { PromotionPurchaseModal } from '@/modules/packages/components/PromotionPurchaseModal';

interface ListingsTabViewProps {
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  loading: boolean;
  filteredListings: ListingResponse[];
  totalCount: number;
  paymentPendingCount: number;
  publishedCount: number;
  expiredCount: number;
  pendingCount: number;
  rejectedCount: number;
  onPayForListing?: (listingId: string) => Promise<void>;
  loadListings?: () => void;
  /** Call to open "Şəxsi hesabın balansını artır" (top-up) modal */
  onGoToAddBalance?: () => void;
  /** Entity info for promotions (optional - if user has business entity) */
  entityType?: 'residential_complex' | 'agency' | 'individual_agent';
  entityId?: string;
}

export function ListingsTabView({
  statusFilter,
  setStatusFilter,
  loading,
  filteredListings,
  totalCount,
  paymentPendingCount,
  publishedCount,
  expiredCount,
  pendingCount,
  rejectedCount,
  onPayForListing,
  loadListings,
  onGoToAddBalance,
  entityType,
  entityId,
}: ListingsTabViewProps) {
  const { t } = useI18n();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [selectedListingForPromotion, setSelectedListingForPromotion] = useState<ListingResponse | null>(null);

  const handleOpenPromotionModal = (listing: ListingResponse) => {
    setSelectedListingForPromotion(listing);
    setShowPromotionModal(true);
  };

  const handlePromotionSuccess = () => {
    setShowPromotionModal(false);
    setSelectedListingForPromotion(null);
    loadListings?.();
  };

  const handlePay = async (listingId: string) => {
    if (!onPayForListing) return;
    setPayingId(listingId);
    try {
      await onPayForListing(listingId);
      loadListings?.();
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1 flex-wrap">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('all')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.allListingsCount').replace('{{count}}', String(totalCount))}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('payment_pending')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'payment_pending'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.paymentPendingCount').replace('{{count}}', String(paymentPendingCount))}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('published')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'published'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.publishedOnSiteCount').replace('{{count}}', String(publishedCount))}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('expired')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'expired'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.expiredCount').replace('{{count}}', String(expiredCount))}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('pending')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'pending'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.pendingReviewCount').replace('{{count}}', String(pendingCount))}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStatusFilter('rejected')}
            className={cn(
              'px-4 py-2 rounded-md transition-all',
              statusFilter === 'rejected'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 hover:bg-white hover:text-gray-900'
            )}
          >
            {t('cabinet.rejectedCount').replace('{{count}}', String(rejectedCount))}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        {loading ? (
          <ListingsSkeleton />
        ) : filteredListings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">
              {statusFilter === 'all'
                ? t('cabinet.noListingsYet')
                : t('cabinet.noListingsInSection')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {statusFilter === 'payment_pending' && paymentPendingCount > 0 && onGoToAddBalance && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                <span>Elanı dərc etmək üçün bank kartı ilə bir dəfəyə və ya öz şəxsi hesab balansınızı artıraraq ödəyə bilərsiniz; ödəniş olduqdan sonra elanınız avtomatik dərc ediləcək.</span>
                <Button type="button" variant="outline" size="sm" onClick={onGoToAddBalance}>
                  Balansı artır
                </Button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredListings.map((listing) => (
                <div key={listing.id} className="flex flex-col gap-2">
                  <ListingCard listing={listing} />
                  {listing.status === ListingStatus.PAYMENT_PENDING && onPayForListing && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => handlePay(listing.id)}
                      disabled={!!payingId}
                      className="w-full"
                    >
                      {payingId === listing.id ? '...' : 'Ödəniş et (3 AZN)'}
                    </Button>
                  )}
                  {listing.status === ListingStatus.PUBLISHED && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenPromotionModal(listing)}
                      className="w-full text-purple-600 border-purple-200 hover:bg-purple-50 hover:border-purple-300"
                    >
                      <span className="mr-1">⭐</span> Promosiya et
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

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
    </div>
  );
}
