import { useState, useCallback, useEffect } from 'react';
import { ListingResponse, ListingStatus, PropertyCategory, MediaType } from '@apartments/shared';
import { Modal, Button, Badge, Input, ApproveIcon, RejectIcon } from '../../../shared/components';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { formatDateOnly } from '../../../shared/utils/date';

interface ListingDetailModalProps {
  listing: ListingResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string, reason: string) => void;
  actionLoading?: boolean;
  hasPermission?: boolean;
}

// Icons
const ImageIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const VideoIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ChevronLeftIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

const ZoomIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
  </svg>
);

const LocationIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const PhoneIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
  </svg>
);

const EmailIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const EyeIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoModalIndex, setVideoModalIndex] = useState(0);

  // Separate images and videos
  const images = listing?.media?.filter((m) => m.type === MediaType.IMAGE) || [];
  const videos = listing?.media?.filter((m) => m.type === MediaType.VIDEO) || [];
  const propertyDetails = listing?.propertyDetails as any;

  // Keyboard navigation for lightbox and video modal
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      setLightboxOpen(false);
      setVideoModalOpen(false);
    }
    if (!lightboxOpen) return;
    if (e.key === 'ArrowLeft') setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
    if (e.key === 'ArrowRight') setLightboxIndex((prev) => (prev + 1) % images.length);
  }, [lightboxOpen, images.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!listing) return null;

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
    setLightboxOpen(false);
    setLightboxIndex(0);
    setVideoModalOpen(false);
    setVideoModalIndex(0);
    onClose();
  };

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const openVideoModal = (index: number) => {
    setVideoModalIndex(index);
    setVideoModalOpen(true);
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

  const getStatusLabel = (status: ListingStatus): string => {
    const labels: Record<ListingStatus, string> = {
      [ListingStatus.DRAFT]: t('listings.draft'),
      [ListingStatus.PENDING]: t('listings.pending'),
      [ListingStatus.PAYMENT_PENDING]: t('listings.paymentPending'),
      [ListingStatus.APPROVED]: t('listings.approved'),
      [ListingStatus.REJECTED]: t('listings.rejected'),
      [ListingStatus.PUBLISHED]: t('listings.published'),
      [ListingStatus.EXPIRED]: t('listings.expired'),
      [ListingStatus.ARCHIVED]: t('listings.archived'),
    };
    return labels[status] || status;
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title=""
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
                placeholder={t('admin.rejectReasonPlaceholder')}
                autoFocus
              />
            )}
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={handleClose}>
                {t('common.close')}
              </Button>
              <Button
                variant="danger"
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
        {/* Header with Title, Price & Status */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-gray-900 truncate">{listing.title}</h2>
              <div className="flex items-center gap-2 mt-2 text-gray-600">
                <LocationIcon />
                <span className="text-sm">
                  {listing.address.city}
                  {listing.address.district && `, ${listing.address.district}`}
                  {listing.address.street && ` - ${listing.address.street}`}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-2xl font-bold text-indigo-600">₼{(listing.price ?? 0).toLocaleString()}</p>
              <p className="text-sm text-gray-500">{listing.listingType === 'sale' ? 'Satış' : 'Kirayə'}</p>
            </div>
          </div>

          {/* Status Badges */}
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <Badge variant={getStatusBadgeVariant(listing.status)} size="lg">
              {getStatusLabel(listing.status)}
            </Badge>
            <Badge variant="gray">{getCategoryLabel()}</Badge>
            {listing.validationScore !== null && listing.validationScore !== undefined && (
              <Badge
                variant={listing.validationScore >= 0.9 ? 'success' : listing.validationScore >= 0.7 ? 'warning' : 'error'}
              >
                Skor: {(listing.validationScore * 100).toFixed(0)}%
              </Badge>
            )}
            {listing.autoValidated && <Badge variant="info">Auto</Badge>}
            {listing.flaggedForReview && <Badge variant="warning">Nəzarət</Badge>}
          </div>
        </div>

        {/* Media Section - Compact Grid */}
        {(images.length > 0 || videos.length > 0) && (
          <div className="bg-gray-50 rounded-xl p-4">
            {/* Media Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                {images.length > 0 && (
                  <span className="text-sm text-gray-600 flex items-center gap-1.5">
                    <ImageIcon />
                    {images.length}
                  </span>
                )}
                {videos.length > 0 && (
                  <span className="text-sm text-gray-600 flex items-center gap-1.5">
                    <VideoIcon />
                    {videos.length}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-400">Böyütmək üçün klikləyin</p>
            </div>

            {/* Compact Media Grid - Images and Videos together */}
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {/* Images */}
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => openLightbox(idx)}
                  className="aspect-square rounded-lg overflow-hidden bg-gray-200 hover:ring-2 hover:ring-indigo-400 transition-all group relative"
                >
                  <img
                    src={img.thumbUrl || img.url}
                    alt={`${listing.title} - ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <ZoomIcon />
                  </div>
                </button>
              ))}

              {/* Videos - shown as thumbnails with play icon */}
              {videos.map((video, idx) => {
                const isProcessing = (video.meta as any)?.processingStatus !== 'completed';
                return (
                  <button
                    key={video.id}
                    onClick={() => openVideoModal(idx)}
                    className="aspect-square rounded-lg overflow-hidden bg-gray-800 hover:ring-2 hover:ring-indigo-400 transition-all group relative"
                  >
                    {video.thumbUrl ? (
                      <img
                        src={video.thumbUrl}
                        alt={`Video ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-700 to-gray-900" />
                    )}
                    {isProcessing && (
                      <div className="absolute top-2 left-2 px-2 py-0.5 bg-amber-500/90 text-white text-xs font-medium rounded">
                        Emal edilir...
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
                      <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center">
                        <svg className="w-5 h-5 text-gray-800 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* No Media */}
            {images.length === 0 && videos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                <ImageIcon />
                <p className="mt-2 text-sm">Media yoxdur</p>
              </div>
            )}
          </div>
        )}

        {/* Image Lightbox Modal */}
        {lightboxOpen && images.length > 0 && (
          <div
            className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center"
            onClick={() => setLightboxOpen(false)}
          >
            {/* Close button */}
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors z-10"
            >
              <CloseIcon />
            </button>

            {/* Image counter */}
            <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1.5 rounded-lg text-sm">
              {lightboxIndex + 1} / {images.length}
            </div>

            {/* Navigation buttons */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
                >
                  <ChevronLeftIcon />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((prev) => (prev + 1) % images.length);
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
                >
                  <ChevronRightIcon />
                </button>
              </>
            )}

            {/* Main lightbox image */}
            <img
              src={images[lightboxIndex]?.url}
              alt={`${listing.title} - ${lightboxIndex + 1}`}
              className="max-w-[90vw] max-h-[85vh] object-contain"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Thumbnail strip at bottom */}
            {images.length > 1 && (
              <div
                className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/50 p-1.5 rounded-lg max-w-[90vw] overflow-x-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    onClick={() => setLightboxIndex(idx)}
                    className={`flex-shrink-0 w-12 h-12 rounded overflow-hidden border-2 transition-all ${
                      idx === lightboxIndex
                        ? 'border-white'
                        : 'border-transparent opacity-50 hover:opacity-100'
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

        {/* Video Modal */}
        {videoModalOpen && videos.length > 0 && (
          <div
            className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setVideoModalOpen(false)}
          >
            {/* Close button */}
            <button
              onClick={() => setVideoModalOpen(false)}
              className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors z-10"
            >
              <CloseIcon />
            </button>

            {/* Video player - only show when processing complete to avoid showing original */}
            <div
              className="w-full max-w-4xl"
              onClick={(e) => e.stopPropagation()}
            >
              {((videos[videoModalIndex]?.meta as any)?.processingStatus === 'completed') ? (
                <video
                  key={videos[videoModalIndex]?.url}
                  src={videos[videoModalIndex]?.url}
                  controls
                  autoPlay
                  className="w-full rounded-lg"
                  poster={videos[videoModalIndex]?.thumbUrl}
                >
                  Brauzeriniz video dəstəkləmir.
                </video>
              ) : (
                <div className="w-full aspect-video bg-gray-800 rounded-lg flex flex-col items-center justify-center text-gray-400 gap-3">
                  <div className="w-12 h-12 border-2 border-gray-500 border-t-white rounded-full animate-spin" />
                  <p>Video emal edilir...</p>
                  <p className="text-sm">Səhifəni yeniləyin</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Property Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {propertyDetails?.roomCount && (
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4">
              <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Otaq</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{propertyDetails.roomCount}</p>
            </div>
          )}
          {propertyDetails?.area && (
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4">
              <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Sahə</p>
              <p className="text-2xl font-bold text-green-900 mt-1">{propertyDetails.area} m²</p>
            </div>
          )}
          {propertyDetails?.landAreaSot && (
            <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-4">
              <p className="text-xs font-medium text-amber-600 uppercase tracking-wide">Torpaq</p>
              <p className="text-2xl font-bold text-amber-900 mt-1">{propertyDetails.landAreaSot} sot</p>
            </div>
          )}
          {propertyDetails?.floor && (
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4">
              <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Mərtəbə</p>
              <p className="text-2xl font-bold text-purple-900 mt-1">
                {propertyDetails.floor}
                {propertyDetails.totalFloors && <span className="text-lg font-normal text-purple-600">/{propertyDetails.totalFloors}</span>}
              </p>
            </div>
          )}
          {propertyDetails?.renovationStatus && (
            <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-4">
              <p className="text-xs font-medium text-pink-600 uppercase tracking-wide">Təmir</p>
              <p className="text-lg font-bold text-pink-900 mt-1">{getRenovationLabel(propertyDetails.renovationStatus)}</p>
            </div>
          )}
          {propertyDetails?.rentalType && (
            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-xl p-4">
              <p className="text-xs font-medium text-cyan-600 uppercase tracking-wide">Kirayə növü</p>
              <p className="text-lg font-bold text-cyan-900 mt-1">{getRentalTypeLabel(propertyDetails.rentalType)}</p>
            </div>
          )}
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4">
            <p className="text-xs font-medium text-gray-600 uppercase tracking-wide">Çıxarış</p>
            <p className={`text-lg font-bold mt-1 ${propertyDetails?.hasTitleDeed ? 'text-green-600' : 'text-gray-400'}`}>
              {propertyDetails?.hasTitleDeed ? '✓ Var' : '✗ Yoxdur'}
            </p>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4">
            <p className="text-xs font-medium text-gray-600 uppercase tracking-wide">İpoteka</p>
            <p className={`text-lg font-bold mt-1 ${propertyDetails?.hasMortgage ? 'text-red-500' : 'text-gray-400'}`}>
              {propertyDetails?.hasMortgage ? '✓ Var' : '✗ Yoxdur'}
            </p>
          </div>
        </div>

        {/* Description */}
        {listing.description && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
              </svg>
              Təsvir
            </h3>
            <p className="text-gray-700 whitespace-pre-wrap bg-white border border-gray-200 rounded-xl p-4 text-sm leading-relaxed">
              {listing.description}
            </p>
          </div>
        )}

        {/* Contact & Owner Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Contact Info */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <PhoneIcon />
              Əlaqə məlumatları
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
                  <UserIcon />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Ad</p>
                  <p className="font-medium text-gray-900">
                    {propertyDetails?.contactName || listing.owner?.profileData?.firstName || '-'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
                  <PhoneIcon />
                </div>
                <div>
                  <p className="text-xs text-gray-500">Telefon</p>
                  <p className="font-medium text-gray-900">
                    {propertyDetails?.contactPhone || listing.owner?.mobileNumber || '-'}
                  </p>
                </div>
              </div>
              {(propertyDetails?.contactEmail || listing.owner?.profileData?.email) && (
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-500">
                    <EmailIcon />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="font-medium text-gray-900 truncate">
                      {propertyDetails?.contactEmail || listing.owner?.profileData?.email}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Owner & Metadata */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <CalendarIcon />
              Elan məlumatları
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center py-1 border-b border-gray-100">
                <span className="text-gray-500">Sahibi növü</span>
                <Badge variant={listing.ownerType === 'agent' ? 'primary' : 'gray'} size="sm">
                  {listing.ownerType === 'agent' ? 'Vasitəçi' : 'Sahibkar'}
                </Badge>
              </div>
              {listing.owner?.tier && (
                <div className="flex justify-between items-center py-1 border-b border-gray-100">
                  <span className="text-gray-500">Səviyyə</span>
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
              <div className="flex justify-between items-center py-1 border-b border-gray-100">
                <span className="text-gray-500 flex items-center gap-1">
                  <CalendarIcon /> Yaradılıb
                </span>
                <span className="font-medium text-gray-900">
                  {formatDateOnly(listing.createdAt)}
                </span>
              </div>
              {listing.expiresAt && (
                <div className="flex justify-between items-center py-1 border-b border-gray-100">
                  <span className="text-gray-500">Bitmə tarixi</span>
                  <span className="font-medium text-gray-900">
                    {formatDateOnly(listing.expiresAt)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center py-1">
                <span className="text-gray-500 flex items-center gap-1">
                  <EyeIcon /> Baxış
                </span>
                <span className="font-medium text-gray-900">{listing.viewCount || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Rejection Reason */}
        {listing.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-red-800 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Rədd səbəbi
            </h3>
            <p className="text-red-700">{listing.rejectionReason}</p>
          </div>
        )}

        {/* Listing ID Footer */}
        <div className="text-center pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-400">
            Elan ID: <span className="font-mono">{listing.id}</span>
          </p>
        </div>
      </div>
    </Modal>
  );
}
