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
import { DataTable, PageHeader, Button, Badge, Card, ConfirmModal, Input, Select, type Column, EditIcon, DeleteIcon, ViewIcon, RefreshIcon, PlusIcon } from '../components';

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

  const getStatusBadgeVariant = (status: ListingStatus): 'primary' | 'success' | 'error' | 'warning' | 'gray' => {
    const variants: Record<ListingStatus, 'primary' | 'success' | 'error' | 'warning' | 'gray'> = {
      [ListingStatus.DRAFT]: 'gray',
      [ListingStatus.PENDING]: 'warning',
      [ListingStatus.APPROVED]: 'success',
      [ListingStatus.REJECTED]: 'error',
      [ListingStatus.PUBLISHED]: 'primary',
      [ListingStatus.EXPIRED]: 'gray',
      [ListingStatus.ARCHIVED]: 'gray',
    };
    return variants[status] || 'gray';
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


  const columns: Column<ListingResponse>[] = [
    {
      key: 'checkbox',
      label: '',
      width: '50px',
      render: (_, listing) => (
        <input
          type="checkbox"
          checked={selectedIds.has(listing.id)}
          onChange={() => handleSelectListing(listing.id)}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
      ),
    },
    {
      key: 'title',
      label: t('listings.title'),
      render: (_, listing) => (
        <div>
          <div className="text-sm font-medium text-gray-900">{listing.title}</div>
          <div className="text-sm text-gray-500 line-clamp-2">{listing.description}</div>
        </div>
      ),
    },
    {
      key: 'price',
      label: t('common.price'),
      render: (value) => (
        <div className="text-sm font-semibold text-gray-900">₼{Number(value).toLocaleString()}</div>
      ),
    },
    {
      key: 'listingType',
      label: t('listings.type'),
      render: (value) => (
        <Badge variant={value === ListingType.SALE ? 'success' : 'primary'}>
          {value === ListingType.SALE ? t('listings.sale') : t('listings.rent')}
        </Badge>
      ),
    },
    {
      key: 'propertyCategory',
      label: t('listings.category'),
      render: (value) => (
        <div className="text-sm text-gray-500">
          {value ? getCategoryLabel(value as PropertyCategory) : t('common.notAvailable')}
        </div>
      ),
    },
    {
      key: 'address',
      label: t('common.address'),
      render: (_, listing) => (
        <div className="text-sm text-gray-500">
          {listing.address.city}
          {listing.address.district && `, ${listing.address.district}`}
        </div>
      ),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (value) => (
        <Badge variant={getStatusBadgeVariant(value as ListingStatus)}>
          {getStatusLabel(value as ListingStatus)}
        </Badge>
      ),
    },
    {
      key: 'owner',
      label: t('listings.owner'),
      render: (_, listing) => (
        <div className="text-sm text-gray-500">
          {listing.owner?.profileData?.firstName || listing.owner?.mobileNumber || t('common.notAvailable')}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, listing) => (
        <div className="flex gap-2">
          {(isSuperAdmin || hasPermission('listings.update')) && (
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => handleEdit(listing)}
            >
              {t('common.edit')}
            </Button>
          )}
          {(isSuperAdmin || hasPermission('listings.delete')) && (
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => openDeleteModal(listing)}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('listings.title')}
        description={t('admin.manageListings')}
        action={
          (isSuperAdmin || hasPermission('listings.create'))
            ? {
                label: t('listings.createListing'),
                onClick: handleCreate,
                variant: 'primary',
                icon: <PlusIcon className="w-5 h-5" />,
              }
            : undefined
        }
      />

      {/* Filters */}
      <Card padding="md">
        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <Input
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && loadListings()}
            />
          </div>
          <Select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as ListingStatus | 'all');
              setPage(1);
            }}
            options={[
              { value: 'all', label: t('common.all') },
              { value: ListingStatus.DRAFT, label: t('listings.draft') },
              { value: ListingStatus.PENDING, label: t('listings.pending') },
              { value: ListingStatus.APPROVED, label: t('listings.approved') },
              { value: ListingStatus.REJECTED, label: t('listings.rejected') },
              { value: ListingStatus.PUBLISHED, label: t('listings.published') },
              { value: ListingStatus.EXPIRED, label: t('listings.expired') },
              { value: ListingStatus.ARCHIVED, label: t('listings.archived') },
            ]}
          />
          <Button variant="secondary" size="sm" icon={<RefreshIcon className="w-4 h-4" />} onClick={loadListings}>
            {t('common.update')}
          </Button>
          {selectedIds.size > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              isLoading={bulkDeleting}
            >
              {t('common.delete')} ({selectedIds.size})
            </Button>
          )}
        </div>
      </Card>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Select All Checkbox */}
      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={selectedIds.size === listings.length && listings.length > 0}
            onChange={handleSelectAll}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">{t('common.selectAll')}</span>
        </label>
      </div>

      {/* Listings Table */}
      <DataTable
        columns={columns}
        data={listings}
        loading={loading}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
        }}
        emptyTitle={t('listings.noListingsFound')}
        emptyDescription={t('listings.noListingsFoundDescription')}
      />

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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.price')} <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.type')}</label>
                  <select
                    value={formData.listingType}
                    onChange={(e) => setFormData({ ...formData, listingType: e.target.value as ListingType })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('common.price')} <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">{t('listings.type')}</label>
                  <select
                    value={formData.listingType}
                    onChange={(e) => setFormData({ ...formData, listingType: e.target.value as ListingType })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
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
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                {t('common.update')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingListing(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('listings.deleteListing')}
        message={deletingListing ? t('listings.confirmDelete', { title: deletingListing.title }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />
    </div>
  );
}

