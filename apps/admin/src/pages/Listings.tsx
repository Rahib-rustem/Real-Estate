import { useState, useEffect } from 'react';
import {
  getAllListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  bulkDeleteListings,
} from '../lib/api';
import {
  ListingResponse,
  CreateListingDto,
  UpdateListingDto,
  ListingStatus,
  ListingType,
  PropertyCategory,
} from '@apartments/shared';
import { usePermissions } from '../hooks/usePermissions';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';

export function Listings() {
  const { t } = useI18n();
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const { isSuperAdmin } = useAuth();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingListing, setDeletingListing] = useState<ListingResponse | null>(null);
  const [editingListing, setEditingListing] = useState<ListingResponse | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Form state
  const [formData, setFormData] = useState<Partial<CreateListingDto>>({
    title: '',
    description: '',
    price: 0,
    listingType: ListingType.SALE,
    propertyCategory: PropertyCategory.APARTMENTS,
    ownerType: 'owner',
    address: {
      city: '',
      street: '',
      district: '',
    },
  });

  useEffect(() => {
    loadListings();
  }, [selectedStatus, page]);

  async function loadListings() {
    try {
      setLoading(true);
      setError(null);
      const filters: any = {
        page,
        limit,
      };
      if (selectedStatus !== 'all') {
        filters.status = selectedStatus;
      }
      if (searchTerm) {
        filters.search = searchTerm;
      }
      const response = await getAllListings(filters);
      setListings(response.data || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 0);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleCreate() {
    setFormData({
      title: '',
      description: '',
      price: 0,
      listingType: ListingType.SALE,
      propertyCategory: PropertyCategory.APARTMENTS,
      ownerType: 'owner',
      address: {
        city: '',
        street: '',
        district: '',
      },
    });
    setShowCreateModal(true);
  }

  function handleEdit(listing: ListingResponse) {
    setEditingListing(listing);
    setFormData({
      title: listing.title,
      description: listing.description,
      price: listing.price,
      listingType: listing.listingType,
      propertyCategory: listing.propertyCategory,
      ownerType: listing.ownerType,
      address: {
        city: listing.address.city,
        street: listing.address.street,
        district: listing.address.district,
      },
    });
    setShowEditModal(true);
  }

  async function handleSubmitCreate() {
    try {
      if (!formData.title || !formData.price || !formData.address?.city) {
        showToast(t('errors.required'), 'warning');
        return;
      }
      await createListing(formData as CreateListingDto);
      showToast(t('listings.listingCreated'), 'success');
      setShowCreateModal(false);
      await loadListings();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  async function handleSubmitUpdate() {
    if (!editingListing) return;
    try {
      await updateListing(editingListing.id, formData as UpdateListingDto);
      showToast(t('listings.listingUpdated'), 'success');
      setShowEditModal(false);
      setEditingListing(null);
      await loadListings();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  function openDeleteModal(listing: ListingResponse) {
    setDeletingListing(listing);
    setShowDeleteModal(true);
  }

  async function handleDelete() {
    if (!deletingListing) return;
    
    try {
      await deleteListing(deletingListing.id);
      showToast(t('listings.listingDeleted'), 'success');
      setShowDeleteModal(false);
      setDeletingListing(null);
      await loadListings();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    }
  }

  function handleSelectAll() {
    if (selectedIds.size === listings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(listings.map(l => l.id)));
    }
  }

  function handleSelectListing(id: string) {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  }

  async function handleBulkDelete() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }

    if (!confirm(t('listings.confirmBulkDelete', { count: selectedIds.size }))) {
      return;
    }

    try {
      setBulkDeleting(true);
      await bulkDeleteListings(Array.from(selectedIds));
      showToast(t('listings.listingsDeleted', { count: selectedIds.size }), 'success');
      setSelectedIds(new Set());
      await loadListings();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      showToast(errorMessage, 'error');
    } finally {
      setBulkDeleting(false);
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

  const getStatusLabel = (status: ListingStatus) => {
    const labels = {
      [ListingStatus.DRAFT]: t('listings.draft'),
      [ListingStatus.PENDING]: t('listings.pending'),
      [ListingStatus.APPROVED]: t('listings.approved'),
      [ListingStatus.REJECTED]: t('listings.rejected'),
      [ListingStatus.PUBLISHED]: t('listings.published'),
      [ListingStatus.EXPIRED]: t('listings.expired'),
      [ListingStatus.ARCHIVED]: t('listings.archived'),
    };
    return labels[status] || status;
  };

  const getCategoryLabel = (category: PropertyCategory) => {
    const labels = {
      [PropertyCategory.APARTMENTS]: t('listings.categoryApartments'),
      [PropertyCategory.HOUSES]: t('listings.categoryHouses'),
      [PropertyCategory.NEW_CONSTRUCTION]: t('listings.categoryNewConstruction'),
      [PropertyCategory.COMMERCIAL]: t('listings.categoryCommercial'),
      [PropertyCategory.LAND]: t('listings.categoryLand'),
    };
    return labels[category] || category;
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
          <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent">
            {t('listings.title')}
          </h1>
          <p className="text-gray-600 mt-2 font-medium">{t('admin.manageListings')}</p>
        </div>
        {(isSuperAdmin || hasPermission('listings.create')) && (
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            + {t('listings.createListing')}
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="mb-6 bg-white rounded-lg shadow p-4 flex gap-4 items-center">
        <div className="flex-1">
          <input
            type="text"
            placeholder={t('common.search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && loadListings()}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => {
            setSelectedStatus(e.target.value as ListingStatus | 'all');
            setPage(1);
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">{t('common.all')}</option>
          <option value={ListingStatus.DRAFT}>{t('listings.draft')}</option>
          <option value={ListingStatus.PENDING}>{t('listings.pending')}</option>
          <option value={ListingStatus.APPROVED}>{t('listings.approved')}</option>
          <option value={ListingStatus.REJECTED}>{t('listings.rejected')}</option>
          <option value={ListingStatus.PUBLISHED}>{t('listings.approved')}</option>
          <option value={ListingStatus.EXPIRED}>{t('listings.expired')}</option>
          <option value={ListingStatus.ARCHIVED}>{t('listings.archived')}</option>
        </select>
        <button
          onClick={loadListings}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
        >
          {t('common.update')}
        </button>
        {selectedIds.size > 0 && (
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
          >
            {bulkDeleting ? t('common.deleting') : `${t('common.delete')} (${selectedIds.size})`}
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* Listings Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === listings.length && listings.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('listings.title')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('common.price')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('listings.type')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('listings.category')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('common.address')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('common.status')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('listings.owner')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('common.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {listings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-4 text-center text-gray-500">
                    {t('listings.noListingsFound')}
                  </td>
                </tr>
              ) : (
                listings.map((listing) => (
                  <tr key={listing.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(listing.id)}
                        onChange={() => handleSelectListing(listing.id)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{listing.title}</div>
                      <div className="text-sm text-gray-500 line-clamp-2">{listing.description}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900">
                        ₼{listing.price.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        listing.listingType === ListingType.SALE
                          ? 'bg-green-100 text-green-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {listing.listingType === ListingType.SALE ? t('listings.sale') : t('listings.rent')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.propertyCategory ? getCategoryLabel(listing.propertyCategory) : t('common.notAvailable')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.address.city}
                      {listing.address.district && `, ${listing.address.district}`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(listing.status)}`}>
                        {getStatusLabel(listing.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.owner?.profileData?.firstName || listing.owner?.mobileNumber || t('common.notAvailable')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        {(isSuperAdmin || hasPermission('listings.update')) && (
                          <button
                            onClick={() => handleEdit(listing)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            {t('common.edit')}
                          </button>
                        )}
                        {(isSuperAdmin || hasPermission('listings.delete')) && (
                          <button
                            onClick={() => openDeleteModal(listing)}
                            className="text-red-600 hover:text-red-900"
                          >
                            {t('common.delete')}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-700">
            {t('common.showing')} {(page - 1) * limit + 1} {t('common.to')} {Math.min(page * limit, total)} {t('common.of')} {total} {t('common.results')}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.previous')}
            </button>
            <div className="flex gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-4 py-2 border rounded-lg ${
                      page === pageNum
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.next')}
            </button>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{t('listings.createListing')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.title')} <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.price')} <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.type')}</label>
                  <select
                    value={formData.listingType}
                    onChange={(e) => setFormData({ ...formData, listingType: e.target.value as ListingType })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value={ListingType.SALE}>{t('listings.sale')}</option>
                    <option value={ListingType.RENT}>{t('listings.rent')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.category')}</label>
                <select
                  value={formData.propertyCategory}
                  onChange={(e) => setFormData({ ...formData, propertyCategory: e.target.value as PropertyCategory })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={PropertyCategory.APARTMENTS}>{t('listings.categoryApartments')}</option>
                  <option value={PropertyCategory.HOUSES}>{t('listings.categoryHouses')}</option>
                  <option value={PropertyCategory.NEW_CONSTRUCTION}>{t('listings.categoryNewConstruction')}</option>
                  <option value={PropertyCategory.COMMERCIAL}>{t('listings.categoryCommercial')}</option>
                  <option value={PropertyCategory.LAND}>{t('listings.categoryLand')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.city')} <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.address?.city || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: { ...formData.address, city: e.target.value },
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.street')}</label>
                  <input
                    type="text"
                    value={formData.address?.street || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      address: { ...formData.address, street: e.target.value },
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.district')}</label>
                  <input
                    type="text"
                    value={formData.address?.district || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      address: { ...formData.address, district: e.target.value },
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSubmitCreate}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {t('common.create')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{t('listings.editListing')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.title')} <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.price')} <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.type')}</label>
                  <select
                    value={formData.listingType}
                    onChange={(e) => setFormData({ ...formData, listingType: e.target.value as ListingType })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value={ListingType.SALE}>{t('listings.sale')}</option>
                    <option value={ListingType.RENT}>{t('listings.rent')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.category')}</label>
                <select
                  value={formData.propertyCategory}
                  onChange={(e) => setFormData({ ...formData, propertyCategory: e.target.value as PropertyCategory })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={PropertyCategory.APARTMENTS}>{t('listings.categoryApartments')}</option>
                  <option value={PropertyCategory.HOUSES}>{t('listings.categoryHouses')}</option>
                  <option value={PropertyCategory.NEW_CONSTRUCTION}>{t('listings.categoryNewConstruction')}</option>
                  <option value={PropertyCategory.COMMERCIAL}>{t('listings.categoryCommercial')}</option>
                  <option value={PropertyCategory.LAND}>{t('listings.categoryLand')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.city')} <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={formData.address?.city || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    address: { ...formData.address, city: e.target.value },
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.street')}</label>
                  <input
                    type="text"
                    value={formData.address?.street || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      address: { ...formData.address, street: e.target.value },
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.district')}</label>
                  <input
                    type="text"
                    value={formData.address?.district || ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      address: { ...formData.address, district: e.target.value },
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingListing(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSubmitUpdate}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {t('common.update')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && deletingListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4 text-red-600">{t('listings.deleteListing')}</h3>
            <p className="text-gray-700 mb-6">
              {t('listings.confirmDelete', { title: deletingListing.title })}
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletingListing(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

