import { useState } from 'react';
import { ListingResponse, ListingStatus, PropertyCategory, MediaType } from '@apartments/shared';
import { Modal, Button, Badge, Input, ApproveIcon, RejectIcon } from '../../../shared/components';
import { useI18n } from '../../../shared/contexts/I18nContext';

interface ListingDetailModalProps {
  listing: ListingResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string, reason: string) => void;
  actionLoading?: boolean;
  hasPermission?: boolean;
}

export function ListingDetailModal({
  listing,
  isOpen,
  onClose,
  onApprove,
  onReject,
  actionLoading = false,
  hasPermission = false,
}: ListingDetailModalProps) {
  const { t } = useI18n();
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  if (!listing) return null;

  // Separate images and videos
  const images = listing.media?.filter((m) => m.type === MediaType.IMAGE) || [];
  const videos = listing.media?.filter((m) => m.type === MediaType.VIDEO) || [];
  const primaryImage = images.find((m) => m.isPrimary) || images[0];
  const propertyDetails = listing.propertyDetails as any;

  // Debug: Log media info to help diagnose video display issues
  console.log('[ListingDetailModal] Media debug:', {
    listingId: listing.id,
    totalMedia: listing.media?.length || 0,
    images: images.length,
    videos: videos.length,
    allMedia: listing.media?.map((m) => ({
      id: m.id,
      type: m.type,
      url: m.url,
      thumbUrl: m.thumbUrl,
    })),
  });

  const handleApprove = () => {
    if (onApprove) {
      onApprove(listing.id);
    }
  };

  const handleReject = () => {
    if (showRejectInput && rejectReason.trim() && onReject) {
      onReject(listing.id, rejectReason.trim());
      setRejectReason('');
      setShowRejectInput(false);
    } else {
      setShowRejectInput(true);
    }
  };

  const handleClose = () => {
    setShowRejectInput(false);
    setRejectReason('');
    setSelectedImageIndex(0);
    onClose();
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

  const getCategoryLabel = (): string => {
    const category = listing.propertyCategory;

    if (category === PropertyCategory.COMMERCIAL && propertyDetails?.commercialType) {
      if (propertyDetails.commercialType === 'garage') return 'Qaraj';
      if (propertyDetails.commercialType === 'office') return 'Ofis';
      if (propertyDetails.commercialType === 'object') return 'Obyekt';
    }

    if (category === PropertyCategory.APARTMENTS && propertyDetails?.buildingType) {
      if (propertyDetails.buildingType === 'new') return 'Yeni tikili';
      if (propertyDetails.buildingType === 'old') return 'Köhnə tikili';
    }

    const categoryMap: Partial<Record<PropertyCategory, string>> = {
      [PropertyCategory.APARTMENTS]: 'Mənzil',
      [PropertyCategory.HOUSES]: 'Həyət evi',
      [PropertyCategory.NEW_CONSTRUCTION]: 'Yeni tikili',
      [PropertyCategory.COMMERCIAL]: 'Kommersiya',
      [PropertyCategory.LAND]: 'Torpaq',
    };

    return (category != null && categoryMap[category]) ? categoryMap[category]! : '-';
  };

  const getRenovationLabel = (status: string | undefined): string => {
    if (status === 'renovated') return 'Təmirli';
    if (status === 'not_renovated') return 'Təmirsiz';
    return '-';
  };

  const getRentalTypeLabel = (type: string | undefined): string => {
    if (type === 'daily') return 'Günlük';
    if (type === 'long_term') return 'Uzunmüddətli';
    return '-';
  };

  const getOfficeTypeLabel = (type: string | undefined): string => {
    if (type === 'business_center') return 'Biznes mərkəzi';
    if (type === 'house_apartment') return 'Həyət evi/Mənzil';
    if (type === 'villa') return 'Villa';
    return '-';
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={listing.title}
      size="2xl"
      footer={
        listing.status === ListingStatus.PENDING && hasPermission ? (
          <div className="space-y-3">
            {showRejectInput && (
              <Input
                label={`${t('listings.rejectReason')} *`}
                type="textarea"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                placeholder="Rədd səbəbini daxil edin..."
                autoFocus
              />
            )}
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={handleClose}>
                {t('common.close')}
              </Button>
              <Button
                variant="ghost"
                onClick={handleReject}
                disabled={actionLoading || (showRejectInput && !rejectReason.trim())}
                isLoading={actionLoading}
                icon={<RejectIcon className="w-4 h-4" />}
              >
                {showRejectInput ? 'Rədd et' : t('listings.reject')}
              </Button>
              <Button
                variant="success"
                onClick={handleApprove}
                disabled={actionLoading}
                isLoading={actionLoading}
                icon={<ApproveIcon className="w-4 h-4" />}
              >
                {t('listings.approve')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button variant="ghost" onClick={handleClose}>
              {t('common.close')}
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        {/* Status & Basic Info */}
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={getStatusBadgeVariant(listing.status)} size="lg">
            {listing.status}
          </Badge>
          <Badge variant="gray">{getCategoryLabel()}</Badge>
          <Badge variant="primary">{listing.listingType === 'sale' ? 'Satış' : 'Kirayə'}</Badge>
          {listing.validationScore !== null && listing.validationScore !== undefined && (
            <Badge
              variant={
                listing.validationScore >= 0.9 ? 'success' :
                listing.validationScore >= 0.7 ? 'warning' : 'error'
              }
            >
              📊 {(listing.validationScore * 100).toFixed(0)}%
            </Badge>
          )}
          {listing.autoValidated && <Badge variant="info">✓ Auto</Badge>}
          {listing.flaggedForReview && <Badge variant="warning">⚠️ Nəzarət</Badge>}
        </div>

        {/* Images Gallery */}
        {images.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Şəkillər ({images.length})</h3>

            {/* Main Image */}
            <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={images[selectedImageIndex]?.url || primaryImage?.url}
                alt={listing.title}
                className="w-full h-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setSelectedImageIndex((prev) => (prev + 1) % images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white p-2 rounded-full hover:bg-black/70"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                    {selectedImageIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                      idx === selectedImageIndex ? 'border-indigo-500' : 'border-transparent hover:border-gray-300'
                    }`}
                  >
                    <img
                      src={img.thumbUrl || img.url}
                      alt={`${listing.title} - ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Video */}
        {videos.length > 0 ? (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700">Video ({videos.length})</h3>
            {videos.map((video) => (
              <div key={video.id} className="space-y-2">
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <video
                    src={video.url}
                    controls
                    className="w-full h-full"
                    poster={video.thumbUrl}
                    onError={(e) => {
                      console.error('[Video Error]', {
                        videoId: video.id,
                        url: video.url,
                        error: e,
                      });
                    }}
                    onLoadedData={() => {
                      console.log('[Video Loaded]', { videoId: video.id, url: video.url });
                    }}
                  >
                    Brauzeriniz video dəstəkləmir.
                  </video>
                </div>
                {/* Debug info - video URL */}
                <p className="text-xs text-gray-400 truncate" title={video.url}>
                  URL: {video.url}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-500 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Video yoxdur
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Bu elana video əlavə olunmayıb və ya hələ işlənir.
            </p>
          </div>
        )}

        {/* Price & Address */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-indigo-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Qiymət</p>
            <p className="text-3xl font-bold text-indigo-600">
              ₼{listing.price.toLocaleString()}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-sm text-gray-600 mb-1">Ünvan</p>
            <p className="text-lg font-medium text-gray-900">
              {listing.address.city}
              {listing.address.district && `, ${listing.address.district}`}
            </p>
            {listing.address.street && (
              <p className="text-sm text-gray-600">{listing.address.street}</p>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Təsvir</h3>
          <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">
            {listing.description || '-'}
          </p>
        </div>

        {/* Property Details */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Əmlak məlumatları</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {propertyDetails?.roomCount && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Otaq sayı</p>
                <p className="text-lg font-semibold text-gray-900">{propertyDetails.roomCount}</p>
              </div>
            )}
            {propertyDetails?.area && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Sahə</p>
                <p className="text-lg font-semibold text-gray-900">{propertyDetails.area} m²</p>
              </div>
            )}
            {propertyDetails?.landAreaSot && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Torpaq sahəsi</p>
                <p className="text-lg font-semibold text-gray-900">{propertyDetails.landAreaSot} sot</p>
              </div>
            )}
            {propertyDetails?.floor && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Mərtəbə</p>
                <p className="text-lg font-semibold text-gray-900">
                  {propertyDetails.floor}
                  {propertyDetails.totalFloors && ` / ${propertyDetails.totalFloors}`}
                </p>
              </div>
            )}
            {propertyDetails?.renovationStatus && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Təmir</p>
                <p className="text-lg font-semibold text-gray-900">
                  {getRenovationLabel(propertyDetails.renovationStatus)}
                </p>
              </div>
            )}
            {propertyDetails?.rentalType && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Kirayə növü</p>
                <p className="text-lg font-semibold text-gray-900">
                  {getRentalTypeLabel(propertyDetails.rentalType)}
                </p>
              </div>
            )}
            {propertyDetails?.officeType && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500">Ofis növü</p>
                <p className="text-lg font-semibold text-gray-900">
                  {getOfficeTypeLabel(propertyDetails.officeType)}
                </p>
              </div>
            )}
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Çıxarış</p>
              <p className="text-lg font-semibold text-gray-900">
                {propertyDetails?.hasTitleDeed ? '✓ Var' : '✗ Yoxdur'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">İpoteka</p>
              <p className="text-lg font-semibold text-gray-900">
                {propertyDetails?.hasMortgage ? '✓ Var' : '✗ Yoxdur'}
              </p>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        {propertyDetails?.additionalInfo && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2">Əlavə məlumat</h3>
            <p className="text-gray-700 bg-gray-50 rounded-lg p-4">
              {propertyDetails.additionalInfo}
            </p>
          </div>
        )}

        {/* Contact Info */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Əlaqə məlumatları</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Ad</p>
              <p className="font-medium text-gray-900">
                {propertyDetails?.contactName || listing.owner?.profileData?.firstName || '-'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Telefon</p>
              <p className="font-medium text-gray-900">
                {propertyDetails?.contactPhone || listing.owner?.mobileNumber || '-'}
              </p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500">Email</p>
              <p className="font-medium text-gray-900 truncate">
                {propertyDetails?.contactEmail || listing.owner?.profileData?.email || '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Owner & Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Owner Info */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Sahibi</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Növ</span>
                <span className="text-sm font-medium">
                  {listing.ownerType === 'agent' ? 'Vasitəçi' : 'Sahibkar'}
                </span>
              </div>
              {listing.owner && (
                <>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">İstifadəçi</span>
                    <span className="text-sm font-medium">
                      {listing.owner.profileData?.firstName || listing.owner.mobileNumber}
                    </span>
                  </div>
                  {listing.owner.tier && (
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-500">Səviyyə</span>
                      <Badge
                        variant={
                          listing.owner.tier === 'agent' ? 'primary' :
                          listing.owner.tier === 'premium' ? 'info' :
                          listing.owner.tier === 'verified' ? 'success' : 'gray'
                        }
                        size="sm"
                      >
                        {listing.owner.tier.toUpperCase()}
                      </Badge>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Metadata */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Metadata</h3>
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Yaradılıb</span>
                <span className="text-sm font-medium">
                  {new Date(listing.createdAt).toLocaleString('az-AZ')}
                </span>
              </div>
              {listing.publishedAt && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Dərc edilib</span>
                  <span className="text-sm font-medium">
                    {new Date(listing.publishedAt).toLocaleString('az-AZ')}
                  </span>
                </div>
              )}
              {listing.expiresAt && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Bitmə tarixi</span>
                  <span className="text-sm font-medium">
                    {new Date(listing.expiresAt).toLocaleString('az-AZ')}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Baxış sayı</span>
                <span className="text-sm font-medium">{listing.viewCount || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Elan ID</span>
                <span className="text-sm font-mono text-xs">{listing.id}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rejection Reason (if rejected) */}
        {listing.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-red-800 mb-2">Rədd səbəbi</h3>
            <p className="text-red-700">{listing.rejectionReason}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
