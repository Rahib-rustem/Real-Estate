import { useState, useEffect, useRef } from 'react';
import { getModerationQueue, approveListing, rejectListing, getValidationHistory, ValidationHistoryItem } from '../../../lib/api';
import { ListingResponse, ListingStatus, PropertyCategory, MediaType } from '@apartments/shared';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Button, Badge, Card, CardHeader, CardContent, ConfirmModal, Select, EmptyState, Modal, Input, Alert, Skeleton, ApproveIcon, RejectIcon, ViewIcon, ChevronLeftIcon, ChevronRightIcon } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { ListingDetailModal } from '../components';

export function ModerationQueueView() {
  const { t } = useI18n();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | 'all'>(ListingStatus.PENDING);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const approveModal = useConfirmModal();
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingListingId, setRejectingListingId] = useState<string | null>(null);
  const [approvingListingId, setApprovingListingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showValidationHistory, setShowValidationHistory] = useState(false);
  const [validationHistory, setValidationHistory] = useState<ValidationHistoryItem[]>([]);
  const [, setValidationHistoryListingId] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const lastRequestRef = useRef<string | null>(null); // Prevent duplicate calls

  // Listing detail modal state
  const [selectedListing, setSelectedListing] = useState<ListingResponse | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadListings();
  }, [selectedStatus, currentPage]);
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedStatus]);

  async function loadListings() {
    // Prevent duplicate calls with same parameters
    const requestKey = `${selectedStatus}-${currentPage}`;
    if (lastRequestRef.current === requestKey && loading) {
      return;
    }
    lastRequestRef.current = requestKey;

    try {
      setLoading(true);
      setError(null);
      const status = selectedStatus === 'all' ? undefined : selectedStatus;
      const response = await getModerationQueue(status, currentPage, itemsPerPage);
      setListings(response.data || []);
      setTotalItems(response.total || 0);
      setTotalPages(response.totalPages || 0);
    } catch (err) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openApproveModal(id: string) {
    setApprovingListingId(id);
    approveModal.open();
  }

  async function handleApprove() {
    if (!approvingListingId) return;

    try {
      setActionLoading(approvingListingId);
      await approveListing(approvingListingId);
      showToast(t('listings.listingUpdated'), 'success');
      approveModal.close();
      setApprovingListingId(null);
      // Reset to first page if current page becomes empty
      if (listings.length === 1 && currentPage > 1) {
        setCurrentPage(1);
      } else {
        await loadListings();
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  function openRejectModal(id: string) {
    setRejectingListingId(id);
    setRejectReason('');
    setShowRejectModal(true);
  }

  async function handleReject() {
    if (!rejectingListingId || !rejectReason.trim()) {
      showToast(t('listings.rejectReason'), 'warning');
      return;
    }

    try {
      setActionLoading(rejectingListingId);
      await rejectListing(rejectingListingId, rejectReason.trim());
      showToast(t('listings.listingUpdated'), 'success');
      setShowRejectModal(false);
      setRejectReason('');
      setRejectingListingId(null);
      // Reset to first page if current page becomes empty
      if (listings.length === 1 && currentPage > 1) {
        setCurrentPage(1);
      } else {
        await loadListings();
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  // Open listing detail modal
  function openDetailModal(listing: ListingResponse) {
    setSelectedListing(listing);
    setShowDetailModal(true);
  }

  // Handle approve from detail modal
  async function handleApproveFromModal(id: string) {
    try {
      setActionLoading(id);
      await approveListing(id);
      showToast(t('listings.listingUpdated'), 'success');
      setShowDetailModal(false);
      setSelectedListing(null);
      if (listings.length === 1 && currentPage > 1) {
        setCurrentPage(1);
      } else {
        await loadListings();
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  // Handle reject from detail modal
  async function handleRejectFromModal(id: string, reason: string) {
    try {
      setActionLoading(id);
      await rejectListing(id, reason);
      showToast(t('listings.listingUpdated'), 'success');
      setShowDetailModal(false);
      setSelectedListing(null);
      if (listings.length === 1 && currentPage > 1) {
        setCurrentPage(1);
      } else {
        await loadListings();
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  async function openValidationHistoryModal(listingId: string) {
    setValidationHistoryListingId(listingId);
    setShowValidationHistory(true);
    setLoadingHistory(true);

    try {
      const response = await getValidationHistory(listingId);
      setValidationHistory(response.data || []);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
      console.error(err);
      setValidationHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  const getCategoryLabel = (listing: ListingResponse): string => {
    const category = listing.propertyCategory;
    const propertyDetails = listing.propertyDetails as any;
    
    // Check for commercial sub-types (Qaraj, Ofis, Obyekt)
    if (category === PropertyCategory.COMMERCIAL && propertyDetails?.commercialType) {
      if (propertyDetails.commercialType === 'garage') {
        return t('listings.garage'); // Qaraj
      } else if (propertyDetails.commercialType === 'office') {
        return t('listings.office'); // Ofis
      } else if (propertyDetails.commercialType === 'object') {
        return t('listings.categoryObject');
      }
    }
    
    // Check for building type (Yeni tikili, Köhnə tikili)
    if (category === PropertyCategory.APARTMENTS && propertyDetails?.buildingType) {
      if (propertyDetails.buildingType === 'new') {
        return t('listings.categoryNewConstruction'); // Yeni tikili
      } else if (propertyDetails.buildingType === 'old') {
        return t('listings.categoryOldConstruction');
      }
    }
    
    // Default category labels
    const categoryMap: Partial<Record<PropertyCategory, string>> = {
      [PropertyCategory.APARTMENTS]: t('listings.categoryApartments'),
      [PropertyCategory.HOUSES]: t('listings.categoryHouses'),
      [PropertyCategory.NEW_CONSTRUCTION]: t('listings.categoryNewConstruction'),
      [PropertyCategory.COMMERCIAL]: t('listings.categoryCommercial'),
      [PropertyCategory.LAND]: t('listings.categoryLand'),
    };
    
    return (category != null && categoryMap[category]) ? categoryMap[category]! : (category ?? '-');
  };

  const getStatusBadgeVariant = (status: ListingStatus): 'primary' | 'success' | 'error' | 'warning' | 'gray' => {
    const variants: Record<ListingStatus, 'primary' | 'success' | 'error' | 'warning' | 'gray'> = {
      [ListingStatus.DRAFT]: 'gray',
      [ListingStatus.PENDING]: 'warning',
      [ListingStatus.PAYMENT_PENDING]: 'warning',
      [ListingStatus.APPROVED]: 'success',
      [ListingStatus.REJECTED]: 'error',
      [ListingStatus.PUBLISHED]: 'primary',
      [ListingStatus.EXPIRED]: 'gray',
      [ListingStatus.ARCHIVED]: 'gray',
    };
    return variants[status] || 'gray';
  };

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <Skeleton variant="text" width="40%" height={24} className="mb-4" />
        <Card>
          <CardHeader>
            <Skeleton variant="text" width="30%" height={20} />
          </CardHeader>
          <CardContent>
            {[0, 1, 2].map((i) => (
              <div key={i} className="mb-4">
                <Skeleton variant="text" width="70%" height={20} className="mb-2" />
                <Skeleton variant="text" width="40%" height={16} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <div className="flex items-center justify-between">
        <figure className="flex-1">
        <PageHeader
          title={t('listings.moderationQueue')}
          description={t('listings.moderationQueueDescription')}
        />
        </figure>
        <figure className="flex-2">
        <Select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value as ListingStatus | 'all');
            setCurrentPage(1);
          }}
          options={[
            { value: 'all', label: t('common.all') },
            { value: ListingStatus.PENDING, label: t('listings.pending') },
            { value: ListingStatus.PUBLISHED, label: t('listings.approved') },
            { value: ListingStatus.REJECTED, label: t('listings.rejected') },
          ]}
          className="w-48"
        />
        </figure>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton variant="text" width="70%" height={20} className="mb-2" />
                <Skeleton variant="text" width="40%" height={16} />
              </CardHeader>
              <CardContent>
                <Skeleton variant="rectangular" width="100%" height={120} className="mb-3" />
                <Skeleton variant="text" width="80%" height={14} className="mb-2" />
                <Skeleton variant="text" width="90%" height={14} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          title={t('listings.noListingsFound')}
          description={t('listings.noListingsFoundDescription')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => {
            // Get primary image
            const images = listing.media?.filter((m) => m.type === MediaType.IMAGE) || [];
            const primaryImage = images.find((m) => m.isPrimary) || images[0];
            const hasVideo = listing.media?.some((m) => m.type === MediaType.VIDEO);

            return (
            <Card key={listing.id} hover>
              {/* Thumbnail Image */}
              <div
                className="relative h-40 bg-gray-100 cursor-pointer group"
                onClick={() => openDetailModal(listing)}
              >
                {primaryImage ? (
                  <img
                    src={primaryImage.thumbUrl || primaryImage.url}
                    alt={listing.title}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400">
                    <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
                {/* Media count badges */}
                <div className="absolute top-2 left-2 flex gap-1">
                  {images.length > 0 && (
                    <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                      📷 {images.length}
                    </span>
                  )}
                  {hasVideo && (
                    <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                      🎬
                    </span>
                  )}
                </div>
                {/* Click overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                  <span className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-3 py-1.5 rounded-full">
                    {t('common.viewDetails')}
                  </span>
                </div>
              </div>

              <CardHeader>
                <div className="flex justify-between items-start">
                  <span
                    className="line-clamp-2 flex-1 font-semibold text-gray-900 cursor-pointer hover:text-indigo-600 transition-colors"
                    onClick={() => openDetailModal(listing)}
                  >
                    {listing.title}
                  </span>
                  <Badge variant={getStatusBadgeVariant(listing.status)}>
                    {t(`listings.${listing.status}`)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>

                {/* Validation Indicators */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {/* Validation Score */}
                  {listing.validationScore !== null && listing.validationScore !== undefined && (
                    <Badge
                      variant={
                        listing.validationScore >= 0.9
                          ? 'success'
                          : listing.validationScore >= 0.7
                          ? 'warning'
                          : 'error'
                      }
                      title={t('admin.validationScore')}
                    >
                      📊 {(listing.validationScore * 100).toFixed(0)}%
                    </Badge>
                  )}

                  {/* Auto-validated Indicator */}
                  {listing.autoValidated && (
                    <Badge variant="info" title={t('admin.autoValidated')}>
                      ✓ {t('admin.auto')}
                    </Badge>
                  )}

                  {/* Flagged for Review */}
                  {listing.flaggedForReview && (
                    <Badge variant="warning" title={t('admin.flaggedForReview')}>
                      ⚠️ {t('admin.review')}
                    </Badge>
                  )}

                  {/* User Tier */}
                  {listing.owner?.tier && (
                    <Badge
                      variant={
                        listing.owner.tier === 'agent'
                          ? 'primary'
                          : listing.owner.tier === 'premium'
                          ? 'info'
                          : listing.owner.tier === 'verified'
                          ? 'success'
                          : 'gray'
                      }
                      title={t('admin.userTier')}
                    >
                      {listing.owner.tier.toUpperCase()}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center justify-between mb-2">
                  <p className="text-2xl font-bold text-indigo-600">
                    ₼{(listing.price ?? 0).toLocaleString()}
                  </p>
                  <Badge variant="gray" size="sm">
                    {getCategoryLabel(listing)}
                  </Badge>
                </div>

                <p className="text-gray-600 text-sm mb-3">
                  📍 {listing.address.city}{listing.address.district ? `, ${listing.address.district}` : ''}
                </p>

                <p className="text-gray-700 text-sm line-clamp-3 mb-4">
                  {listing.description}
                </p>

                <div className="text-xs text-gray-500 mb-4 space-y-1">
                  <p>{t('admin.created')}: {new Date(listing.createdAt).toLocaleDateString()}</p>
                  {listing.owner && (
                    <p>{t('admin.owner')}: {listing.owner.profileData?.firstName || listing.owner.mobileNumber}</p>
                  )}
                  {listing.expiresAt && (
                    <p>{t('admin.expires')}: {new Date(listing.expiresAt).toLocaleDateString()}</p>
                  )}
                  {listing.rejectionReason && (
                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                      <p className="font-medium text-red-800">{t('admin.rejection')}:</p>
                      <p className="text-red-700">{listing.rejectionReason}</p>
                    </div>
                  )}
                </div>

                {/* View Details & Validation History Buttons */}
                <div className="pt-3 border-t mb-2 flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<ViewIcon className="w-4 h-4" />}
                    onClick={() => openDetailModal(listing)}
                    className="flex-1"
                    responsive
                    tooltip={t('common.viewDetails')}
                  >
                    {t('common.details')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openValidationHistoryModal(listing.id)}
                    className="flex-1"
                    responsive
                    tooltip={t('admin.viewValidationHistory')}
                  >
                    {t('common.history')}
                  </Button>
                </div>

                {listing.status === ListingStatus.PENDING && (
                  <div className="flex gap-2 pt-3 border-t">
                    {hasPermission('moderation_queue.update') && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          icon={<ApproveIcon className="w-4 h-4" />}
                          onClick={() => openApproveModal(listing.id)}
                          disabled={actionLoading === listing.id}
                          isLoading={actionLoading === listing.id}
                          className="flex-1"
                          responsive
                          tooltip={t('listings.approve')}
                        >
                          {t('listings.approve')}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<RejectIcon className="w-4 h-4" />}
                          onClick={() => openRejectModal(listing.id)}
                          disabled={actionLoading === listing.id}
                          isLoading={actionLoading === listing.id}
                          className="flex-1"
                          responsive
                          tooltip={t('listings.reject')}
                        >
                          {t('listings.reject')}
                        </Button>
                      </>
                    )}
                    {!hasPermission('moderation_queue.update') && (
                      <div className="text-sm text-gray-500 italic">
                        {t('admin.noPermission')}
                      </div>
                    )}
                  </div>
                )}

                {listing.status === ListingStatus.APPROVED && (
                  <div className="pt-3 border-t">
                    <p className="text-sm text-green-600 font-medium">
                      {t('listings.approved')}
                    </p>
                  </div>
                )}

                {listing.status === ListingStatus.REJECTED && (
                  <div className="pt-3 border-t">
                    <p className="text-sm text-red-600 font-medium">{t('listings.rejected')}</p>
                  </div>
                )}
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Card padding="md">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              {t('common.showing')} {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} {t('common.of')} {totalItems} {t('common.results')}
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<ChevronLeftIcon className="w-4 h-4" />}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1 || loading}
                responsive
                tooltip={t('common.previous')}
              >
                {t('common.previous')}
              </Button>
              <div className="flex gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      disabled={loading}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<ChevronRightIcon className="w-4 h-4" />}
                iconPosition="right"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || loading}
                responsive
                tooltip={t('common.next')}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Approve Modal */}
      <ConfirmModal
        isOpen={approveModal.isOpen}
        onClose={() => {
          approveModal.close();
          setApprovingListingId(null);
        }}
        onConfirm={handleApprove}
        type="approve"
        title={t('listings.approve')}
        message={t('listings.confirmApprove')}
        confirmText={t('listings.approve')}
        cancelText={t('common.cancel')}
        isLoading={actionLoading === approvingListingId}
      />

      {/* Reject Modal */}
      {showRejectModal && (
        <Modal
          isOpen={showRejectModal}
          onClose={() => {
            setShowRejectModal(false);
            setRejectReason('');
            setRejectingListingId(null);
          }}
          title={t('listings.reject')}
          size="md"
          footer={
            <div className="flex justify-end gap-3">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                  setRejectingListingId(null);
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading === rejectingListingId}
                isLoading={actionLoading === rejectingListingId}
              >
                {t('listings.reject')}
              </Button>
            </div>
          }
        >
          <Input
            label={`${t('listings.rejectReason')} *`}
            type="textarea"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={4}
            placeholder={t('listings.rejectReason')}
          />
        </Modal>
      )}

      {/* Validation History Modal */}
      {showValidationHistory && (
        <Modal
          isOpen={showValidationHistory}
          onClose={() => setShowValidationHistory(false)}
          title={t('admin.validationHistory')}
          size="xl"
          footer={
            <div className="flex justify-end">
              <Button variant="ghost" onClick={() => setShowValidationHistory(false)}>
                {t('common.close')}
              </Button>
            </div>
          }
        >
          <div className="max-h-[60vh] overflow-y-auto pr-1">
              {loadingHistory ? (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  <p className="mt-2 text-gray-500">{t('admin.loadingValidationHistory')}</p>
                </div>
              ) : validationHistory.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">{t('admin.noValidationHistoryFound')}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {validationHistory.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                      {/* Validation Info */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              item.validationType === 'rule_based'
                                ? 'bg-indigo-100 text-indigo-800'
                                : item.validationType === 'ai_text'
                                ? 'bg-purple-100 text-purple-800'
                                : item.validationType === 'ai_image'
                                ? 'bg-pink-100 text-pink-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {item.validationType.replace('_', ' ').toUpperCase()}
                          </span>
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${
                              item.isValid
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {item.isValid ? `✓ ${t('admin.valid')}` : `✗ ${t('admin.invalid')}`}
                          </span>
                          {item.severity && (
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${
                                item.severity === 'critical'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {item.severity.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(item.validatedAt).toLocaleString()}
                        </span>
                      </div>

                      {/* Errors */}
                      {item.errors && item.errors.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-medium text-red-800 mb-2">{t('admin.errors')}:</p>
                          <div className="space-y-1">
                            {item.errors.map((error, idx) => (
                              <div key={idx} className="bg-red-50 border border-red-200 rounded p-2">
                                <p className="text-sm text-red-700">
                                  <span className="font-medium">{error.field}:</span> {error.message}
                                </p>
                                {error.messageAz && (
                                  <p className="text-sm text-red-600 mt-1">{error.messageAz}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Warnings */}
                      {item.warnings && item.warnings.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-yellow-800 mb-2">{t('admin.warnings')}:</p>
                          <div className="space-y-1">
                            {item.warnings.map((warning, idx) => (
                              <div key={idx} className="bg-yellow-50 border border-yellow-200 rounded p-2">
                                <p className="text-sm text-yellow-700">
                                  <span className="font-medium">{warning.field}:</span> {warning.message}
                                </p>
                                {warning.messageAz && (
                                  <p className="text-sm text-yellow-600 mt-1">{warning.messageAz}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* No Issues */}
                      {(!item.errors || item.errors.length === 0) &&
                        (!item.warnings || item.warnings.length === 0) && (
                          <p className="text-sm text-gray-500">{t('admin.noIssuesFound')}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
          </div>
        </Modal>
      )}

      {/* Listing Detail Modal */}
      <ListingDetailModal
        listing={selectedListing}
        isOpen={showDetailModal}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedListing(null);
        }}
        onApprove={handleApproveFromModal}
        onReject={handleRejectFromModal}
        actionLoading={actionLoading === selectedListing?.id}
        hasPermission={hasPermission('moderation_queue.update')}
      />
    </div>
  );
}
