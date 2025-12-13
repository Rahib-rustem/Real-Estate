import { useState, useEffect } from 'react';
import { getModerationQueue, approveListing, rejectListing } from '../lib/api';
import { ListingResponse, ListingStatus } from '@apartments/shared';
import { usePermissions } from '../hooks/usePermissions';

export function ModerationQueue() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | 'all'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { hasPermission } = usePermissions();

  useEffect(() => {
    loadListings();
  }, [selectedStatus]);

  async function loadListings() {
    try {
      setLoading(true);
      setError(null);
      const status = selectedStatus === 'all' ? undefined : selectedStatus;
      const data = await getModerationQueue(status);
      setListings(data);
    } catch (err) {
      setError('Failed to load moderation queue');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    if (!confirm('Are you sure you want to approve this listing?')) return;

    try {
      setActionLoading(id);
      await approveListing(id);
      await loadListings();
    } catch (err) {
      alert('Failed to approve listing');
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(id: string) {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      setActionLoading(id);
      await rejectListing(id, reason);
      await loadListings();
    } catch (err) {
      alert('Failed to reject listing');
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
        <div className="text-lg text-gray-600">Loading moderation queue...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Moderation Queue</h2>
          <p className="text-gray-600 mt-1">Review and manage pending apartment listings</p>
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as ListingStatus | 'all')}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Statuses</option>
          <option value={ListingStatus.PENDING}>Pending</option>
          <option value={ListingStatus.APPROVED}>Approved</option>
          <option value={ListingStatus.REJECTED}>Rejected</option>
          <option value={ListingStatus.PUBLISHED}>Published</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {listings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500 text-lg">No listings found</p>
          <p className="text-gray-400 text-sm mt-2">
            {selectedStatus === 'all'
              ? 'There are no listings in the system yet.'
              : `There are no ${selectedStatus} listings.`}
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
                  ${listing.price.toLocaleString()}
                </p>

                <p className="text-gray-600 text-sm mb-3">
                  📍 {listing.address.city}, {listing.address.country}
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
                          onClick={() => handleApprove(listing.id)}
                          disabled={actionLoading === listing.id}
                          className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                          {actionLoading === listing.id ? 'Approving...' : '✓ Approve'}
                        </button>
                        <button
                          onClick={() => handleReject(listing.id)}
                          disabled={actionLoading === listing.id}
                          className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                          {actionLoading === listing.id ? 'Rejecting...' : '✕ Reject'}
                        </button>
                      </>
                    )}
                    {!hasPermission('moderation_queue.update') && (
                      <div className="text-sm text-gray-500 italic">
                        No permission to approve/reject listings
                      </div>
                    )}
                  </div>
                )}

                {listing.status === ListingStatus.APPROVED && (
                  <div className="pt-3 border-t">
                    <p className="text-sm text-green-600 font-medium">
                      ✓ Approved and Published
                    </p>
                  </div>
                )}

                {listing.status === ListingStatus.REJECTED && (
                  <div className="pt-3 border-t">
                    <p className="text-sm text-red-600 font-medium">✕ Rejected</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

