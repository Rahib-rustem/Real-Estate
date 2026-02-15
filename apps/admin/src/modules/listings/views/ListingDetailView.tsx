import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { getListingById, approveListing, rejectListing } from '../../../lib/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, Button, Badge, Card, Input, Modal, Alert, Skeleton, ApproveIcon, RejectIcon, ArrowLeftIcon } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/utils/apiError';

export function ListingDetailView() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const [listing, setListing] = useState<ListingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    if (id) {
      loadListing();
    }
  }, [id]);

  useEffect(() => {
    // Handle action from query params
    const action = searchParams.get('action');
    if (action === 'reject' && listing) {
      setShowRejectModal(true);
    } else if (action === 'approve' && listing) {
      handleApprove();
    }
  }, [searchParams, listing]);

  const loadListing = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);
      const data = await getListingById(id);
      setListing(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!listing || !id) return;

    if (!hasPermission('listings.approve')) {
      showToast(t('errors.permissionDenied'), 'error');
      return;
    }

    try {
      setApproving(true);
      await approveListing(id);
      showToast(t('listings.listingApproved'), 'success');
      await loadListing();
      // Remove action from URL
      navigate(`/listings/${id}`, { replace: true });
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!listing || !id || !rejectionReason.trim()) {
      showToast(t('errors.required'), 'warning');
      return;
    }

    if (!hasPermission('listings.reject')) {
      showToast(t('errors.permissionDenied'), 'error');
      return;
    }

    try {
      setRejecting(true);
      await rejectListing(id, rejectionReason);
      showToast(t('listings.listingRejected'), 'success');
      setShowRejectModal(false);
      setRejectionReason('');
      await loadListing();
      // Remove action from URL
      navigate(`/listings/${id}`, { replace: true });
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <PageHeader title={t('listings.listingDetails')} />
        <Card>
          <div className="p-6 space-y-4">
            <Skeleton variant="text" width="35%" height={28} />
            <Skeleton variant="text" width="60%" height={18} />
            <Skeleton variant="text" width="45%" height={18} />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} variant="rectangular" width="100%" height={120} />
              ))}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <PageHeader title={t('listings.listingDetails')} />
        <Card>
          <div className="p-6 text-center">
            <Alert variant="error" className="mb-4">
              {error || t('listings.listingNotFound')}
            </Alert>
            <Button variant="secondary" onClick={() => navigate('/listings')}>
              {t('common.back')}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const canApprove = hasPermission('listings.approve') && listing.status === ListingStatus.PENDING;
  const canReject = hasPermission('listings.reject') && listing.status === ListingStatus.PENDING;

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            icon={<ArrowLeftIcon className="w-4 h-4" />}
            onClick={() => navigate('/listings')}
          >
            {t('common.back')}
          </Button>
          <PageHeader title={listing.title || t('listings.listingDetails')} />
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={
              listing.status === ListingStatus.PUBLISHED
                ? 'success'
                : listing.status === ListingStatus.REJECTED
                ? 'error'
                : listing.status === ListingStatus.EXPIRED
                ? 'warning'
                : 'gray'
            }
          >
            {listing.status}
          </Badge>
          {canApprove && (
            <Button
              variant="primary"
              size="sm"
              icon={<ApproveIcon className="w-4 h-4" />}
              onClick={handleApprove}
              isLoading={approving}
            >
              {t('listings.approve')}
            </Button>
          )}
          {canReject && (
            <Button
              variant="danger"
              size="sm"
              icon={<RejectIcon className="w-4 h-4" />}
              onClick={() => setShowRejectModal(true)}
            >
              {t('listings.reject')}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images */}
          {listing.media && listing.media.length > 0 && (
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-semibold mb-4">{t('listings.images')}</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {listing.media.map((media: any, index: number) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden">
                      <img
                        src={media.url}
                        alt={`${listing.title} - ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {/* Description */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">{t('listings.description')}</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{listing.description || t('listings.noDescription')}</p>
            </div>
          </Card>

          {/* Property Details */}
          {listing.propertyDetails && (
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-semibold mb-4">{t('listings.propertyDetails')}</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {listing.propertyDetails.roomCount && (
                    <div>
                      <p className="text-sm text-gray-500">{t('listings.rooms')}</p>
                      <p className="text-lg font-semibold">{listing.propertyDetails.roomCount}</p>
                    </div>
                  )}
                  {listing.propertyDetails.area && (
                    <div>
                      <p className="text-sm text-gray-500">{t('listings.area')}</p>
                      <p className="text-lg font-semibold">{listing.propertyDetails.area} m²</p>
                    </div>
                  )}
                  {listing.propertyDetails.floor && (
                    <div>
                      <p className="text-sm text-gray-500">{t('listings.floor')}</p>
                      <p className="text-lg font-semibold">{listing.propertyDetails.floor}</p>
                    </div>
                  )}
                  {listing.propertyDetails.totalFloors && (
                    <div>
                      <p className="text-sm text-gray-500">{t('listings.totalFloors')}</p>
                      <p className="text-lg font-semibold">{listing.propertyDetails.totalFloors}</p>
                    </div>
                  )}
                  {listing.propertyDetails.renovationStatus && (
                    <div>
                      <p className="text-sm text-gray-500">{t('listings.renovationStatus')}</p>
                      <p className="text-lg font-semibold">{listing.propertyDetails.renovationStatus}</p>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Price & Status */}
          <Card>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-500">{t('listings.price')}</p>
                <p className="text-3xl font-bold text-indigo-600">
                  {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', minimumFractionDigits: 0 }).format(listing.price || 0)}
                </p>
              </div>
              {listing.propertyCategory && (
                <div className="mb-4">
                  <p className="text-sm text-gray-500">{t('listings.category')}</p>
                  <p className="text-lg font-semibold">{listing.propertyCategory}</p>
                </div>
              )}
              {listing.listingType && (
                <div>
                  <p className="text-sm text-gray-500">{t('listings.type')}</p>
                  <p className="text-lg font-semibold">{listing.listingType}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Address */}
          {listing.address && (
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-semibold mb-4">{t('listings.address')}</h3>
                <p className="text-gray-700">
                  {[
                    listing.address.street,
                    listing.address.district,
                    listing.address.city,
                  ].filter(Boolean).join(', ')}
                </p>
              </div>
            </Card>
          )}

          {/* Owner Info */}
          {listing.owner && (
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-semibold mb-4">{t('listings.owner')}</h3>
                <p className="text-gray-700">{listing.owner.mobileNumber}</p>
                {listing.owner.profileData?.firstName && (
                  <p className="text-gray-700">
                    {listing.owner.profileData.firstName} {listing.owner.profileData.lastName}
                  </p>
                )}
              </div>
            </Card>
          )}

          {/* Metadata */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">{t('listings.metadata')}</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">{t('listings.createdAt')}</span>
                  <span>{new Date(listing.createdAt).toLocaleDateString()}</span>
                </div>
                {listing.publishedAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('listings.publishedAt')}</span>
                    <span>{new Date(listing.publishedAt).toLocaleDateString()}</span>
                  </div>
                )}
                {listing.expiresAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('listings.expiresAt')}</span>
                    <span>{new Date(listing.expiresAt).toLocaleDateString()}</span>
                  </div>
                )}
                {listing.viewCount !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">{t('listings.views')}</span>
                    <span>{listing.viewCount}</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => {
          setShowRejectModal(false);
          setRejectionReason('');
        }}
        title={t('listings.rejectListing')}
      >
        <div className="space-y-4">
          <p className="text-gray-700">{t('listings.rejectReason')}</p>
          <Input
            type="textarea"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder={t('listings.rejectReasonPlaceholder')}
            rows={4}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowRejectModal(false);
                setRejectionReason('');
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              onClick={handleReject}
              isLoading={rejecting}
              disabled={!rejectionReason.trim()}
            >
              {t('listings.reject')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
