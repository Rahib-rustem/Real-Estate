import { useState, useEffect } from 'react';
import { getModerationQueue, approveListing, rejectListing } from '../lib/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { usePermissions } from '../hooks/usePermissions';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';

export function ModerationQueue() {
  const { t } = useI18n();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | 'all'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingListingId, setRejectingListingId] = useState<string | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approvingListingId, setApprovingListingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadListings();
  }, [selectedStatus, currentPage]);

  async function loadListings() {
    try {
      setLoading(true);
      setError(null);
      const status = selectedStatus === 'all' ? undefined : selectedStatus;
      const response = await getModerationQueue(status, currentPage, itemsPerPage);
      setListings(response.data || []);
      setTotalItems(response.total || 0);
      setTotalPages(response.totalPages || 0);
    } catch (err) {
      setError(t('errors.generic'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function openApproveModal(id: string) {
    setApprovingListingId(id);
    setShowApproveModal(true);
  }

  async function handleApprove() {
    if (!approvingListingId) return;

    try {
      setActionLoading(approvingListingId);
      await approveListing(approvingListingId);
      showToast(t('listings.listingUpdated'), 'success');
      setShowApproveModal(false);
      setApprovingListingId(null);
      // Reset to first page if current page becomes empty
      if (listings.length === 1 && currentPage > 1) {
        setCurrentPage(1);
      } else {
        await loadListings();
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  const getStatusBadge = (status: ListingStatus) => {
    const badges = {
      [ListingStatus.DRAFT]: 'bg-gray-200 text-gray-800',
      [ListingStatus.PENDING]: 'bg-yellow-200 text-yellow-800',
      [ListingStatus.APPROVED]: 'bg-green-200 text-green-800',
      [ListingStatus.REJECTED]: 'bg-red-200 text-red-800',
      [ListingStatus.PUBLISHED]: 'bg-blue-200 text-blue-800',
      [ListingStatus.EXPIRED]: 'bg-gray-300 text-gray-700',
      [ListingStatus.ARCHIVED]: 'bg-gray-400 text-gray-900',
    };
    return badges[status] || 'bg-gray-200 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">{t('listings.moderationQueue')}</h2>
          <p className="text-gray-600 mt-1">{t('listings.moderationQueue')}</p>
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value as ListingStatus | 'all');
            setCurrentPage(1);
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">{t('common.all')}</option>
          <option value={ListingStatus.PENDING}>{t('listings.pending')}</option>
          <option value={ListingStatus.PUBLISHED}>{t('listings.approved')}</option>
          <option value={ListingStatus.REJECTED}>{t('listings.rejected')}</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {listings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 text-lg">{t('listings.noListingsFound')}</p>
          <p className="text-gray-400 text-sm mt-2">
            {selectedStatus === 'all'
              ? t('listings.noListingsFound')
              : t('listings.noListingsFound')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map((listing) => (
            <div
              key={listing.id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="p-5">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-semibold text-gray-800 line-clamp-2 flex-1">
                    {listing.title}
                  </h3>
                  <span
                    className={`ml-2 px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusBadge(
                      listing.status
                    )}`}
                  >
                    {listing.status}
                  </span>
                </div>

                <p className="text-2xl font-bold text-blue-600 mb-2">
                  ₼{listing.price.toLocaleString()}
                </p>

                <p className="text-gray-600 text-sm mb-3">
                  📍 {listing.address.city}{listing.address.district ? `, ${listing.address.district}` : ''}
                </p>

                <p className="text-gray-700 text-sm line-clamp-3 mb-4">
                  {listing.description}
                </p>

                <div className="text-xs text-gray-500 mb-4">
                  <p>Created: {new Date(listing.createdAt).toLocaleDateString()}</p>
                  {listing.owner && (
                    <p>Owner: {listing.owner.profileData?.firstName || listing.owner.mobileNumber}</p>
                  )}
                </div>

                {listing.status === ListingStatus.PENDING && (
                  <div className="flex gap-2 pt-3 border-t">
                    {hasPermission('moderation_queue.update') && (
                      <>
                        <button
                          onClick={() => openApproveModal(listing.id)}
                          disabled={actionLoading === listing.id}
                          className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                          {t('listings.approve')}
                        </button>
                        <button
                          onClick={() => openRejectModal(listing.id)}
                          disabled={actionLoading === listing.id}
                          className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                          {t('listings.reject')}
                        </button>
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
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-600">
            {t('common.showing')} {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, totalItems)} {t('common.of')} {totalItems} {t('common.results')}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1 || loading}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.previous')}
            </button>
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
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    disabled={loading}
                    className={`px-4 py-2 border rounded-lg ${
                      currentPage === pageNum
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 hover:bg-gray-50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || loading}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.next')}
            </button>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t('listings.approve')}</h3>
            <p className="text-gray-600 mb-6">
              {t('listings.approve')}
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setApprovingListingId(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleApprove}
                disabled={actionLoading === approvingListingId}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {actionLoading === approvingListingId ? t('common.loading') : t('listings.approve')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t('listings.reject')}</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('listings.rejectReason')} *
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={4}
                placeholder={t('listings.rejectReason')}
              />
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                  setRejectingListingId(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectReason.trim() || actionLoading === rejectingListingId}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {actionLoading === rejectingListingId ? t('common.loading') : t('listings.reject')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

