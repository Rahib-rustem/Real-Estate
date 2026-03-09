import { useState, useEffect, useMemo } from 'react';
import {
  useGetAllListingsQuery,
  useLazyGetAllListingsQuery,
  useCreateListingMutation,
  useUpdateListingMutation,
  useDeleteListingMutation,
  useBulkDeleteListingsMutation,
  useApproveListingMutation,
  useRejectListingMutation,
} from '@/api';
import {
  ListingResponse,
  CreateListingDto,
  UpdateListingDto,
  ListingStatus,
  ListingType,
  PropertyCategory,
} from '@apartments/shared';
import { usePermissions, usePagedQuery, useConfirmModal, useFieldErrors } from '@/shared/hooks';
import { useToast } from '@/shared/contexts/ToastContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { DataTable, PageHeader, Button, Badge, Card, ConfirmModal, Input, Select, Modal, Checkbox, Skeleton, type Column, EditIcon, DeleteIcon, RefreshIcon, PlusIcon, SaveIcon, ApproveIcon, RejectIcon, DownloadIcon, SettingsIcon, FilterIcon } from '@/shared/components';
import { downloadCSV, type ExportColumn } from '@/shared/utils/export';
import { getApiErrorMessage } from '@/shared/utils/apiError';

interface ListingFormData {
  title?: string;
  description?: string;
  price?: number;
  listingType?: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent' | 'residential_complex';
  address?: { city?: string; street?: string; district?: string };
  // Property details
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  floor?: number;
  totalFloors?: number;
  renovationStatus?: 'renovated' | 'not_renovated';
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: 'long_term' | 'daily';
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  commercialType?: 'office' | 'garage' | 'object';
  buildingType?: 'new' | 'old';
  // Contact & additional
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalInfo?: string;
}

const defaultFormData: ListingFormData = {
  title: '',
  description: '',
  price: 0,
  listingType: ListingType.SALE,
  propertyCategory: PropertyCategory.APARTMENTS,
  ownerType: 'owner',
  address: { city: '', street: '', district: '' },
  roomCount: undefined,
  area: undefined,
  landAreaSot: undefined,
  floor: undefined,
  totalFloors: undefined,
  renovationStatus: undefined,
  hasTitleDeed: false,
  hasMortgage: false,
  rentalType: undefined,
  officeType: undefined,
  commercialType: undefined,
  buildingType: undefined,
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  additionalInfo: '',
};

export function ListingsView() {
  const { t } = useI18n();
  const { hasPermission } = usePermissions();
  const { showToast } = useToast();
  const { isSuperAdmin } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const deleteModal = useConfirmModal();
  const bulkDeleteModal = useConfirmModal();
  const [deletingListing, setDeletingListing] = useState<ListingResponse | null>(null);
  const [editingListing, setEditingListing] = useState<ListingResponse | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<ListingStatus | 'all'>('all');
  const {
    page,
    setPage,
    pageSize: limit,
    setPageSize: setLimit,
    search: searchTerm,
    setSearch: setSearchTerm,
    debouncedSearch,
  } = usePagedQuery({ initialPageSize: 10 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkApproving, setBulkApproving] = useState(false);
  const [bulkRejecting, setBulkRejecting] = useState(false);
  const [bulkStatusChanging, setBulkStatusChanging] = useState(false);
  const [bulkCategoryChanging, setBulkCategoryChanging] = useState(false);
  const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<ListingStatus>(ListingStatus.PENDING);
  const [bulkCategory, setBulkCategory] = useState<PropertyCategory>(PropertyCategory.APARTMENTS);
  const [exporting, setExporting] = useState(false);

  // Form state
  const [formData, setFormData] = useState<ListingFormData>({ ...defaultFormData });
  const { fieldErrors, setFieldErrors, clearFieldError, clearAll, handleApiError } = useFieldErrors(t);

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(selectedStatus !== 'all' && { status: selectedStatus }),
      ...(debouncedSearch && { search: debouncedSearch }),
    }),
    [page, limit, selectedStatus, debouncedSearch]
  );
  const {
    data: listingsData,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useGetAllListingsQuery(filters);
  const listings = listingsData?.data ?? [];
  const total = listingsData?.total ?? 0;

  const [fetchListings] = useLazyGetAllListingsQuery();
  const [createListing] = useCreateListingMutation();
  const [updateListing] = useUpdateListingMutation();
  const [deleteListing] = useDeleteListingMutation();
  const [bulkDeleteListings] = useBulkDeleteListingsMutation();
  const [approveListing] = useApproveListingMutation();
  const [rejectListing] = useRejectListingMutation();

  useEffect(() => {
    if (queryError) {
      const msg = getApiErrorMessage(queryError, t('errors.generic'));
      setError(msg);
      showToast(msg, 'error');
    } else {
      setError(null);
    }
  }, [queryError, t, showToast]);

  useEffect(() => {
    setPage(1);
  }, [selectedStatus]);

  function updateField(field: string, value: unknown) {
    setFormData(prev => ({ ...prev, [field]: value }));
    clearFieldError(field);
  }

  function updateAddressField(field: string, value: string) {
    setFormData(prev => ({ ...prev, address: { ...prev.address, [field]: value } }));
    clearFieldError(`address.${field}`);
  }

  function handleCreate() {
    setFormData({ ...defaultFormData });
    clearAll();
    setShowCreateModal(true);
  }

  function handleEdit(listing: ListingResponse) {
    setEditingListing(listing);
    clearAll();
    const pd = (listing.propertyDetails || {}) as Record<string, unknown>;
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
      roomCount: pd.roomCount as number | undefined,
      area: pd.area as number | undefined,
      landAreaSot: pd.landAreaSot as number | undefined,
      floor: pd.floor as number | undefined,
      totalFloors: pd.totalFloors as number | undefined,
      renovationStatus: pd.renovationStatus as 'renovated' | 'not_renovated' | undefined,
      hasTitleDeed: pd.hasTitleDeed as boolean | undefined,
      hasMortgage: pd.hasMortgage as boolean | undefined,
      rentalType: pd.rentalType as 'long_term' | 'daily' | undefined,
      officeType: pd.officeType as 'business_center' | 'house_apartment' | 'villa' | undefined,
      commercialType: pd.commercialType as 'office' | 'garage' | 'object' | undefined,
      buildingType: pd.buildingType as 'new' | 'old' | undefined,
      contactName: (pd.contactName as string) || '',
      contactEmail: (pd.contactEmail as string) || '',
      contactPhone: (pd.contactPhone as string) || '',
      additionalInfo: (pd.additionalInfo as string) || '',
    });
    setShowEditModal(true);
  }

  async function handleSubmitCreate() {
    // Client-side required field validation
    const errors: Record<string, string> = {};
    if (!formData.title) errors.title = t('errors.required');
    if (!formData.price || formData.price <= 0) errors.price = t('errors.minValue', { min: '1' });
    if (!formData.address?.city) errors['address.city'] = t('errors.required');
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      await createListing(formData as CreateListingDto).unwrap();
      showToast(t('listings.listingCreated'), 'success');
      setShowCreateModal(false);
    } catch (err: unknown) {
      handleApiError(err, showToast, t('errors.generic'));
    }
  }

  async function handleSubmitUpdate() {
    if (!editingListing) return;
    const errors: Record<string, string> = {};
    if (!formData.title) errors.title = t('errors.required');
    if (!formData.price || formData.price <= 0) errors.price = t('errors.minValue', { min: '1' });
    if (!formData.address?.city) errors['address.city'] = t('errors.required');
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    try {
      await updateListing({ id: editingListing.id, data: formData as UpdateListingDto }).unwrap();
      showToast(t('listings.listingUpdated'), 'success');
      setShowEditModal(false);
      setEditingListing(null);
      refetch();
    } catch (err: unknown) {
      handleApiError(err, showToast, t('errors.generic'));
    }
  }

  function openDeleteModal(listing: ListingResponse) {
    setDeletingListing(listing);
    deleteModal.open();
  }

  async function handleDelete() {
    if (!deletingListing) return;
    try {
      await deleteListing(deletingListing.id).unwrap();
      showToast(t('listings.listingDeleted'), 'success');
      deleteModal.close();
      setDeletingListing(null);
      refetch();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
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

  function requestBulkDelete() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }
    bulkDeleteModal.open();
  }

  async function confirmBulkDelete() {
    if (selectedIds.size === 0) return;
    try {
      setBulkDeleting(true);
      await bulkDeleteListings(Array.from(selectedIds)).unwrap();
      showToast(t('listings.listingsDeleted', { count: selectedIds.size }), 'success');
      setSelectedIds(new Set());
      bulkDeleteModal.close();
      refetch();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setBulkDeleting(false);
    }
  }

  async function handleBulkApprove() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }

    try {
      setBulkApproving(true);
      const ids = Array.from(selectedIds);
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          await approveListing({ id }).unwrap();
          successCount++;
        } catch (err: unknown) {
          errorCount++;
          console.error(`Failed to approve listing ${id}:`, err);
        }
      }

      if (successCount > 0) {
        showToast(t('listings.listingsApproved', { count: successCount }), 'success');
      }
      if (errorCount > 0) {
        showToast(t('listings.someListingsFailed', { count: errorCount }), 'warning');
      }

      setSelectedIds(new Set());
      refetch();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setBulkApproving(false);
    }
  }

  async function handleBulkReject() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }

    const reason = prompt(t('listings.rejectReason'));
    if (!reason) return;

    try {
      setBulkRejecting(true);
      const ids = Array.from(selectedIds);
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          await rejectListing({ id, reason }).unwrap();
          successCount++;
        } catch (err: unknown) {
          errorCount++;
          console.error(`Failed to reject listing ${id}:`, err);
        }
      }

      if (successCount > 0) {
        showToast(t('listings.listingsRejected', { count: successCount }), 'success');
      }
      if (errorCount > 0) {
        showToast(t('listings.someListingsFailed', { count: errorCount }), 'warning');
      }

      setSelectedIds(new Set());
      refetch();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    } finally {
      setBulkRejecting(false);
    }
  }

  async function handleBulkStatusChange() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }

    try {
      setBulkStatusChanging(true);
      const ids = Array.from(selectedIds);
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          // Status can only be changed through specific admin endpoints
          if (bulkStatus === ListingStatus.PUBLISHED) {
            await approveListing({ id }).unwrap();
          } else if (bulkStatus === ListingStatus.REJECTED) {
            await rejectListing({ id, reason: t('listings.bulkRejectReason', { defaultValue: 'Bulk rejection' }) }).unwrap();
          } else {
            // For other statuses, we cannot update via bulk operation
            // Only PUBLISHED and REJECTED are supported through admin endpoints
            errorCount++;
            continue;
          }
          successCount++;
        } catch (err: unknown) {
          errorCount++;
          console.error(`Failed to update listing ${id}:`, err);
        }
      }

      if (successCount > 0) {
        showToast(t('listings.listingsUpdated', { count: successCount }), 'success');
      }
      if (errorCount > 0) {
        showToast(t('listings.someListingsFailed', { count: errorCount }), 'warning');
      }

      setSelectedIds(new Set());
      setShowBulkStatusModal(false);
      refetch();
    } catch (err: unknown) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    } finally {
      setBulkStatusChanging(false);
    }
  }

  async function handleBulkCategoryChange() {
    if (selectedIds.size === 0) {
      showToast(t('listings.noListingsSelected'), 'warning');
      return;
    }

    try {
      setBulkCategoryChanging(true);
      const ids = Array.from(selectedIds);
      let successCount = 0;
      let errorCount = 0;

      for (const id of ids) {
        try {
          await updateListing({ id, data: { propertyCategory: bulkCategory } }).unwrap();
          successCount++;
        } catch (err: unknown) {
          errorCount++;
          console.error(`Failed to update listing ${id}:`, err);
        }
      }

      if (successCount > 0) {
        showToast(t('listings.listingsUpdated', { count: successCount }), 'success');
      }
      if (errorCount > 0) {
        showToast(t('listings.someListingsFailed', { count: errorCount }), 'warning');
      }

      setSelectedIds(new Set());
      setShowBulkCategoryModal(false);
      refetch();
    } catch (err: unknown) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    } finally {
      setBulkCategoryChanging(false);
    }
  }

  const isGarageOrLand = formData.propertyCategory === PropertyCategory.LAND ||
    (formData.propertyCategory === PropertyCategory.COMMERCIAL && formData.commercialType === 'garage');
  const isLand = formData.propertyCategory === PropertyCategory.LAND;
  const isHouseOrLand = formData.propertyCategory === PropertyCategory.HOUSES || formData.propertyCategory === PropertyCategory.LAND;
  const isApartmentOrNew = formData.propertyCategory === PropertyCategory.APARTMENTS || formData.propertyCategory === PropertyCategory.NEW_CONSTRUCTION;
  const isCommercial = formData.propertyCategory === PropertyCategory.COMMERCIAL;
  const isSale = formData.listingType === ListingType.SALE;
  const isRent = formData.listingType === ListingType.RENT;

  function renderPropertyDetailsFields() {
    return (
      <>
        {/* Property Details Section */}
        <div className="border-t border-gray-200 pt-4 mt-2">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('listings.propertyDetails')}</h4>

          {/* Commercial type selector */}
          {isCommercial && (
            <div className="mb-3">
              <Select
                label={t('listings.commercialType')}
                value={formData.commercialType || ''}
                onChange={(e) => updateField('commercialType', e.target.value as 'office' | 'garage' | 'object' || undefined)}
                options={[
                  { value: '', label: '—' },
                  { value: 'office', label: t('listings.office') },
                  { value: 'garage', label: t('listings.garage') },
                  { value: 'object', label: t('listings.categoryObject') },
                ]}
                error={fieldErrors.commercialType}
              />
            </div>
          )}

          {/* Office type (only if commercial + office) */}
          {isCommercial && formData.commercialType === 'office' && (
            <div className="mb-3">
              <Select
                label={t('listings.officeType')}
                value={formData.officeType || ''}
                onChange={(e) => updateField('officeType', e.target.value as 'business_center' | 'house_apartment' | 'villa' || undefined)}
                options={[
                  { value: '', label: '—' },
                  { value: 'business_center', label: t('listings.businessCenter') },
                  { value: 'house_apartment', label: t('listings.houseApartment') },
                  { value: 'villa', label: t('listings.villa') },
                ]}
                error={fieldErrors.officeType}
              />
            </div>
          )}

          {/* Building type for apartments */}
          {isApartmentOrNew && (
            <div className="mb-3">
              <Select
                label={t('listings.buildingType')}
                value={formData.buildingType || ''}
                onChange={(e) => updateField('buildingType', e.target.value as 'new' | 'old' || undefined)}
                options={[
                  { value: '', label: '—' },
                  { value: 'new', label: t('listings.categoryNewConstruction') },
                  { value: 'old', label: t('listings.categoryOldConstruction') },
                ]}
                error={fieldErrors.buildingType}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {/* Room count - all except garage & land */}
            {!isGarageOrLand && (
              <Input
                label={t('common.rooms')}
                type="number"
                value={formData.roomCount ?? ''}
                onChange={(e) => updateField('roomCount', e.target.value ? parseInt(e.target.value) : undefined)}
                error={fieldErrors.roomCount}
              />
            )}

            {/* Area - all except land */}
            {!isLand && (
              <Input
                label={t('listings.areaM2')}
                type="number"
                value={formData.area ?? ''}
                onChange={(e) => updateField('area', e.target.value ? parseFloat(e.target.value) : undefined)}
                error={fieldErrors.area}
              />
            )}

            {/* Land area - houses & land */}
            {isHouseOrLand && (
              <Input
                label={t('listings.areaSot')}
                type="number"
                value={formData.landAreaSot ?? ''}
                onChange={(e) => updateField('landAreaSot', e.target.value ? parseFloat(e.target.value) : undefined)}
                error={fieldErrors.landAreaSot}
              />
            )}

            {/* Floor & total floors - apartments & new construction */}
            {isApartmentOrNew && (
              <>
                <Input
                  label={t('common.floor')}
                  type="number"
                  value={formData.floor ?? ''}
                  onChange={(e) => updateField('floor', e.target.value ? parseInt(e.target.value) : undefined)}
                  error={fieldErrors.floor}
                />
                <Input
                  label={t('common.totalFloors')}
                  type="number"
                  value={formData.totalFloors ?? ''}
                  onChange={(e) => updateField('totalFloors', e.target.value ? parseInt(e.target.value) : undefined)}
                  error={fieldErrors.totalFloors}
                />
              </>
            )}
          </div>

          {/* Renovation status - all except garage & land */}
          {!isGarageOrLand && (
            <div className="mt-3">
              <Select
                label={t('listings.renovation')}
                value={formData.renovationStatus || ''}
                onChange={(e) => updateField('renovationStatus', e.target.value as 'renovated' | 'not_renovated' || undefined)}
                options={[
                  { value: '', label: '—' },
                  { value: 'renovated', label: t('listings.renovated') },
                  { value: 'not_renovated', label: t('listings.notRenovated') },
                ]}
                error={fieldErrors.renovationStatus}
              />
            </div>
          )}
        </div>

        {/* Sale/Rent specific fields */}
        <div className="border-t border-gray-200 pt-4 mt-2">
          {isSale && (
            <div className="flex gap-6">
              <Checkbox
                checked={formData.hasTitleDeed || false}
                onChange={(e) => updateField('hasTitleDeed', e.target.checked)}
                label={t('listings.hasTitleDeed')}
                error={fieldErrors.hasTitleDeed}
              />
              <Checkbox
                checked={formData.hasMortgage || false}
                onChange={(e) => updateField('hasMortgage', e.target.checked)}
                label={t('listings.hasMortgage')}
                error={fieldErrors.hasMortgage}
              />
            </div>
          )}
          {isRent && (
            <Select
              label={t('listings.rentalPeriod')}
              value={formData.rentalType || ''}
              onChange={(e) => updateField('rentalType', e.target.value as 'long_term' | 'daily' || undefined)}
              options={[
                { value: '', label: '—' },
                { value: 'long_term', label: t('listings.longTerm') },
                { value: 'daily', label: t('listings.daily') },
              ]}
              error={fieldErrors.rentalType}
            />
          )}
        </div>

        {/* Contact & Additional Info Section */}
        <div className="border-t border-gray-200 pt-4 mt-2">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('listings.contactInfo')}</h4>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('listings.contactName')}
              type="text"
              value={formData.contactName || ''}
              onChange={(e) => updateField('contactName', e.target.value)}
              error={fieldErrors.contactName}
            />
            <Input
              label={t('listings.contactPhone')}
              type="text"
              value={formData.contactPhone || ''}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              error={fieldErrors.contactPhone}
            />
          </div>
          <div className="mt-3">
            <Input
              label={t('listings.contactEmail')}
              type="email"
              value={formData.contactEmail || ''}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              error={fieldErrors.contactEmail}
            />
          </div>
          <div className="mt-3">
            <Input
              label={t('listings.additionalInfo')}
              type="textarea"
              value={formData.additionalInfo || ''}
              onChange={(e) => updateField('additionalInfo', e.target.value)}
              error={fieldErrors.additionalInfo}
              rows={3}
            />
          </div>
        </div>
      </>
    );
  }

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

  const getStatusLabel = (status: ListingStatus) => {
    const labels: Record<ListingStatus, string> = {
      [ListingStatus.DRAFT]: t('listings.draft'),
      [ListingStatus.PENDING]: t('listings.pending'),
      [ListingStatus.PAYMENT_PENDING]: t('listings.paymentPending') ?? 'Ödəniş gözləyir',
      [ListingStatus.APPROVED]: t('listings.approved'),
      [ListingStatus.REJECTED]: t('listings.rejected'),
      [ListingStatus.PUBLISHED]: t('listings.published'),
      [ListingStatus.EXPIRED]: t('listings.expired'),
      [ListingStatus.ARCHIVED]: t('listings.archived'),
    };
    return labels[status] || status;
  };

  const getCategoryLabel = (category: PropertyCategory, listing?: ListingResponse) => {
    // If listing is provided, check propertyDetails for sub-types
    if (listing && listing.propertyDetails) {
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
    }
    
    // Default category labels
    const labels: Partial<Record<PropertyCategory, string>> = {
      [PropertyCategory.APARTMENTS]: t('listings.categoryApartments'),
      [PropertyCategory.HOUSES]: t('listings.categoryHouses'),
      [PropertyCategory.NEW_CONSTRUCTION]: t('listings.categoryNewConstruction'),
      [PropertyCategory.COMMERCIAL]: t('listings.categoryCommercial'),
      [PropertyCategory.LAND]: t('listings.categoryLand'),
    };
    return labels[category] || category;
  };

  // Export columns for CSV
  const exportColumns: ExportColumn<ListingResponse>[] = [
    { key: 'title', label: t('listings.title') },
    { key: 'description', label: t('common.description'), render: (_, listing) => listing.description || '' },
    { key: 'price', label: t('common.price'), render: (value) => `₼${Number(value).toLocaleString()}` },
    { key: 'listingType', label: t('listings.type'), render: (value) => value === ListingType.SALE ? t('listings.sale') : t('listings.rent') },
    { key: 'propertyCategory', label: t('listings.category'), render: (value) => value ? getCategoryLabel(value as PropertyCategory) : '' },
    { key: 'address', label: t('common.address'), render: (_, listing) => `${listing.address.city}${listing.address.district ? `, ${listing.address.district}` : ''}` },
    { key: 'status', label: t('common.status'), render: (value) => getStatusLabel(value as ListingStatus) },
    { key: 'owner', label: t('listings.owner'), render: (_, listing) => listing.owner?.profileData?.firstName || listing.owner?.mobileNumber || '' },
    { key: 'createdAt', label: t('common.createdAt'), render: (value) => value ? new Date(value).toLocaleDateString() : '' },
  ];

  async function handleExport() {
    try {
      setExporting(true);
      
      // Load all listings for export (not just current page)
      const allListings: ListingResponse[] = [];
      let currentPage = 1;
      let hasMore = true;
      
      while (hasMore) {
        const filters: any = {
          page: currentPage,
          limit: 100, // Larger page size for export
        };
        if (selectedStatus !== 'all') {
          filters.status = selectedStatus;
        }
        if (debouncedSearch) {
          filters.search = debouncedSearch;
        }
        
        const result = await fetchListings(filters);
        const response = result.data;
        const pageListings = response?.data || [];
        allListings.push(...pageListings);
        
        hasMore = pageListings.length === 100 && currentPage < (response?.totalPages || 1);
        currentPage++;
      }
      
      // Export to CSV
      const filename = `listings-${selectedStatus !== 'all' ? selectedStatus : 'all'}-${new Date().toISOString().split('T')[0]}`;
      downloadCSV(allListings, exportColumns, filename);
      
      showToast(t('listings.exportSuccess', { count: allListings.length }), 'success');
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      showToast(errorMessage, 'error');
    } finally {
      setExporting(false);
    }
  }


  const columns: Column<ListingResponse>[] = useMemo(() => [
    {
      key: 'checkbox',
      label: '',
      width: '50px',
      render: (_, listing) => (
        <Checkbox
          checked={selectedIds.has(listing.id)}
          onChange={() => handleSelectListing(listing.id)}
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
      render: (value, listing) => (
        <div className="text-sm text-gray-500">
          {value ? getCategoryLabel(value as PropertyCategory, listing) : t('common.notAvailable')}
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
  ], [
    t,
    selectedIds,
    handleSelectListing,
    getCategoryLabel,
    getStatusBadgeVariant,
    getStatusLabel,
    hasPermission,
    isSuperAdmin,
    handleEdit,
    openDeleteModal,
  ]);

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <Skeleton variant="text" width="40%" height={24} className="mb-4" />
        <Card padding="md">
          <div className="space-y-3">
            <Skeleton variant="text" width="100%" height={16} />
            <Skeleton variant="text" width="100%" height={16} />
            <Skeleton variant="text" width="100%" height={16} />
          </div>
        </Card>
        <Card padding="md">
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} variant="text" width="100%" height={20} />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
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

      {/* Filters and Actions */}
      <Card padding="md">
        <div className="space-y-4">
          {/* Top Row: Search, Filters, and General Actions */}
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder={t('common.search')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && refetch()}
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
            <Button variant="secondary" size="sm" icon={<RefreshIcon className="w-4 h-4" />} onClick={() => refetch()}>
              {t('common.update')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<DownloadIcon className="w-4 h-4" />}
              onClick={handleExport}
              disabled={exporting}
              isLoading={exporting}
            >
              {t('common.export')}
            </Button>
          </div>

          {/* Batch Actions Bar - Only shown when items are selected */}
          {selectedIds.size > 0 && (
            <div className="border-t border-gray-200 pt-4 mt-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Selection Info Badge */}
                <div className="flex items-center gap-2 px-4 py-2 bg-primary-50 rounded-lg border border-primary-200 min-w-fit">
                  <div className="w-2 h-2 bg-primary-600 rounded-full"></div>
                  <span className="text-sm font-semibold text-primary-900 whitespace-nowrap">
                    {t('common.selected')}: <span className="text-primary-700 font-bold">{selectedIds.size}</span>
                  </span>
                </div>

                {/* Action Buttons - Organized in groups */}
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  {/* Primary Actions Group */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      icon={<ApproveIcon className="w-4 h-4" />}
                      onClick={handleBulkApprove}
                      disabled={bulkApproving || bulkRejecting || bulkStatusChanging || bulkCategoryChanging}
                      isLoading={bulkApproving}
                      className="whitespace-nowrap"
                      responsive
                      tooltip={t('common.approve')}
                    >
                      {t('common.approve')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<RejectIcon className="w-4 h-4" />}
                      onClick={handleBulkReject}
                      disabled={bulkApproving || bulkRejecting || bulkStatusChanging || bulkCategoryChanging}
                      isLoading={bulkRejecting}
                      className="whitespace-nowrap"
                      responsive
                      tooltip={t('common.reject')}
                    >
                      {t('common.reject')}
                    </Button>
                  </div>

                  {/* Divider */}
                  <div className="hidden sm:block w-px h-6 bg-gray-300"></div>

                  {/* Secondary Actions Group */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<SettingsIcon className="w-4 h-4" />}
                      onClick={() => setShowBulkStatusModal(true)}
                      disabled={bulkApproving || bulkRejecting || bulkStatusChanging || bulkCategoryChanging}
                      disabledReason={t('common.processing')}
                      className="whitespace-nowrap"
                      responsive
                      tooltip={t('listings.changeStatus')}
                    >
                      {t('listings.changeStatus')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<FilterIcon className="w-4 h-4" />}
                      onClick={() => setShowBulkCategoryModal(true)}
                      disabled={bulkApproving || bulkRejecting || bulkStatusChanging || bulkCategoryChanging}
                      disabledReason={t('common.processing')}
                      className="whitespace-nowrap"
                      responsive
                      tooltip={t('listings.changeCategory')}
                    >
                      {t('listings.changeCategory')}
                    </Button>
                  </div>

                  {/* Divider */}
                  <div className="hidden sm:block w-px h-6 bg-gray-300"></div>

                  {/* Destructive Actions Group */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<DeleteIcon className="w-4 h-4" />}
                      onClick={requestBulkDelete}
                      disabled={bulkApproving || bulkRejecting || bulkStatusChanging || bulkCategoryChanging || bulkDeleting}
                      disabledReason={t('common.processing')}
                      isLoading={bulkDeleting}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300 hover:border-red-400 whitespace-nowrap"
                      responsive
                      tooltip={t('common.delete')}
                    >
                      {t('common.delete')}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Select All Checkbox */}
      <div className="mb-4">
        <Checkbox
          checked={selectedIds.size === listings.length && listings.length > 0}
          indeterminate={selectedIds.size > 0 && selectedIds.size < listings.length}
          onChange={handleSelectAll}
          label={t('common.selectAll')}
          className="items-center"
        />
      </div>

      {/* Listings Table */}
      <DataTable
        columns={columns}
        data={listings}
        loading={loading}
        error={error}
        onRetry={() => refetch()}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-listings"
        showLastUpdated={true}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
          onPageSizeChange: (nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          },
        }}
        emptyTitle={t('listings.noListingsFound')}
        emptyDescription={t('listings.noListingsFoundDescription')}
      />

      {/* Create Modal */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => { setShowCreateModal(false); clearAll(); }}
          title={t('listings.createListing')}
          size="lg"
        >
            <div className="space-y-4">
            <Input
              label={`${t('listings.title')} *`}
                  type="text"
                  value={formData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  error={fieldErrors.title}
            />
            <Input
              label={t('common.description')}
              type="textarea"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  error={fieldErrors.description}
                  rows={4}
                />
              <div className="grid grid-cols-2 gap-4">
              <Input
                label={`${t('common.price')} *`}
                    type="number"
                    value={formData.price}
                    onChange={(e) => updateField('price', parseFloat(e.target.value) || 0)}
                    error={fieldErrors.price}
              />
              <Select
                label={t('listings.type')}
                    value={formData.listingType}
                    onChange={(e) => updateField('listingType', e.target.value as ListingType)}
                options={[
                  { value: ListingType.SALE, label: t('listings.sale') },
                  { value: ListingType.RENT, label: t('listings.rent') },
                ]}
                error={fieldErrors.listingType}
              />
                </div>
            <Select
              label={t('listings.category')}
                  value={formData.propertyCategory}
                  onChange={(e) => updateField('propertyCategory', e.target.value as PropertyCategory)}
              options={[
                { value: PropertyCategory.APARTMENTS, label: t('listings.categoryApartments') },
                { value: PropertyCategory.HOUSES, label: t('listings.categoryHouses') },
                { value: PropertyCategory.NEW_CONSTRUCTION, label: t('listings.categoryNewConstruction') },
                { value: PropertyCategory.COMMERCIAL, label: t('listings.categoryCommercial') },
                { value: PropertyCategory.LAND, label: t('listings.categoryLand') },
              ]}
              error={fieldErrors.propertyCategory}
            />
            <Select
              label={t('listings.owner')}
                  value={formData.ownerType || 'owner'}
                  onChange={(e) => updateField('ownerType', e.target.value)}
              options={[
                { value: 'owner', label: t('listings.owner') },
                { value: 'agent', label: t('listings.agent') },
              ]}
              error={fieldErrors.ownerType}
            />
            <Input
              label={`${t('common.city')} *`}
                  type="text"
                  value={formData.address?.city || ''}
                  onChange={(e) => updateAddressField('city', e.target.value)}
                  error={fieldErrors['address.city']}
                />
              <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('listings.street')}
                    type="text"
                    value={formData.address?.street || ''}
                    onChange={(e) => updateAddressField('street', e.target.value)}
                    error={fieldErrors['address.street']}
              />
              <Input
                label={t('common.district')}
                    type="text"
                    value={formData.address?.district || ''}
                    onChange={(e) => updateAddressField('district', e.target.value)}
                    error={fieldErrors['address.district'] || fieldErrors.district}
                  />
                </div>
            {renderPropertyDetailsFields()}
            <div className="flex justify-end space-x-3 pt-4">
              <Button
                variant="ghost"
                onClick={() => setShowCreateModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmitCreate}
                icon={<PlusIcon className="w-4 h-4" />}
              >
                {t('common.create')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && editingListing && (
        <Modal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false);
            setEditingListing(null);
            clearAll();
          }}
          title={t('listings.editListing')}
          size="lg"
        >
            <div className="space-y-4">
            <Input
              label={`${t('listings.title')} *`}
                  type="text"
                  value={formData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  error={fieldErrors.title}
            />
            <Input
              label={t('common.description')}
              type="textarea"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  error={fieldErrors.description}
                  rows={4}
                />
              <div className="grid grid-cols-2 gap-4">
              <Input
                label={`${t('common.price')} *`}
                    type="number"
                    value={formData.price}
                    onChange={(e) => updateField('price', parseFloat(e.target.value) || 0)}
                    error={fieldErrors.price}
              />
              <Select
                label={t('listings.type')}
                    value={formData.listingType}
                    onChange={(e) => updateField('listingType', e.target.value as ListingType)}
                options={[
                  { value: ListingType.SALE, label: t('listings.sale') },
                  { value: ListingType.RENT, label: t('listings.rent') },
                ]}
                error={fieldErrors.listingType}
              />
                </div>
            <Select
              label={t('listings.category')}
                  value={formData.propertyCategory}
                  onChange={(e) => updateField('propertyCategory', e.target.value as PropertyCategory)}
              options={[
                { value: PropertyCategory.APARTMENTS, label: t('listings.categoryApartments') },
                { value: PropertyCategory.HOUSES, label: t('listings.categoryHouses') },
                { value: PropertyCategory.NEW_CONSTRUCTION, label: t('listings.categoryNewConstruction') },
                { value: PropertyCategory.COMMERCIAL, label: t('listings.categoryCommercial') },
                { value: PropertyCategory.LAND, label: t('listings.categoryLand') },
              ]}
              error={fieldErrors.propertyCategory}
            />
            <Select
              label={t('listings.owner')}
                  value={formData.ownerType || 'owner'}
                  onChange={(e) => updateField('ownerType', e.target.value)}
              options={[
                { value: 'owner', label: t('listings.owner') },
                { value: 'agent', label: t('listings.agent') },
              ]}
              error={fieldErrors.ownerType}
            />
            <Input
              label={`${t('common.city')} *`}
                  type="text"
                  value={formData.address?.city || ''}
                  onChange={(e) => updateAddressField('city', e.target.value)}
                  error={fieldErrors['address.city']}
                />
              <div className="grid grid-cols-2 gap-4">
              <Input
                label={t('listings.street')}
                    type="text"
                    value={formData.address?.street || ''}
                    onChange={(e) => updateAddressField('street', e.target.value)}
                    error={fieldErrors['address.street']}
              />
              <Input
                label={t('common.district')}
                    type="text"
                    value={formData.address?.district || ''}
                    onChange={(e) => updateAddressField('district', e.target.value)}
                    error={fieldErrors['address.district'] || fieldErrors.district}
                  />
                </div>
            {renderPropertyDetailsFields()}
            <div className="flex justify-end space-x-3 pt-4">
              <Button
                variant="ghost"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingListing(null);
                }}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmitUpdate}
                icon={<SaveIcon className="w-4 h-4" />}
              >
                {t('common.update')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
          setDeletingListing(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('listings.deleteListing')}
        message={deletingListing ? t('listings.confirmDelete', { title: deletingListing.title }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={bulkDeleteModal.isOpen}
        onClose={bulkDeleteModal.close}
        onConfirm={confirmBulkDelete}
        type="delete"
        title={t('listings.deleteListing')}
        message={t('listings.confirmBulkDelete', { count: selectedIds.size })}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        isLoading={bulkDeleting}
      />

      {/* Bulk Status Change Modal */}
      {showBulkStatusModal && (
        <Modal
          isOpen={showBulkStatusModal}
          onClose={() => setShowBulkStatusModal(false)}
          title={t('listings.bulkStatusChange')}
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {t('listings.selectStatusForBulk', { count: selectedIds.size })}
            </p>
            <Select
              label={t('common.status')}
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as ListingStatus)}
              options={[
                { value: ListingStatus.DRAFT, label: t('listings.draft') },
                { value: ListingStatus.PENDING, label: t('listings.pending') },
                { value: ListingStatus.APPROVED, label: t('listings.approved') },
                { value: ListingStatus.REJECTED, label: t('listings.rejected') },
                { value: ListingStatus.PUBLISHED, label: t('listings.published') },
                { value: ListingStatus.EXPIRED, label: t('listings.expired') },
                { value: ListingStatus.ARCHIVED, label: t('listings.archived') },
              ]}
            />
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="ghost"
                onClick={() => setShowBulkStatusModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleBulkStatusChange}
                isLoading={bulkStatusChanging}
                icon={<SaveIcon className="w-4 h-4" />}
              >
                {t('common.update')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Bulk Category Change Modal */}
      {showBulkCategoryModal && (
        <Modal
          isOpen={showBulkCategoryModal}
          onClose={() => setShowBulkCategoryModal(false)}
          title={t('listings.bulkCategoryChange')}
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {t('listings.selectCategoryForBulk', { count: selectedIds.size })}
            </p>
            <Select
              label={t('listings.category')}
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value as PropertyCategory)}
              options={[
                { value: PropertyCategory.APARTMENTS, label: t('listings.categoryApartments') },
                { value: PropertyCategory.HOUSES, label: t('listings.categoryHouses') },
                { value: PropertyCategory.NEW_CONSTRUCTION, label: t('listings.categoryNewConstruction') },
                { value: PropertyCategory.COMMERCIAL, label: t('listings.categoryCommercial') },
                { value: PropertyCategory.LAND, label: t('listings.categoryLand') },
              ]}
            />
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="ghost"
                onClick={() => setShowBulkCategoryModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleBulkCategoryChange}
                isLoading={bulkCategoryChanging}
                icon={<SaveIcon className="w-4 h-4" />}
              >
                {t('common.update')}
              </Button>
        </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
