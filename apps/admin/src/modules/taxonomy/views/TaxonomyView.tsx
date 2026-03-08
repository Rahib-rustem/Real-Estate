import { useEffect, useMemo, useState } from 'react';
import { ListingType } from '@apartments/shared';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { createTaxonomyItem, deleteTaxonomyItem, getTaxonomyItems, updateTaxonomyItem } from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Tabs,
  DataTable,
  Badge,
  Button,
  Input,
  Select,
  Modal,
  ConfirmModal,
  Alert,
  type Column,
  EditIcon,
  DeleteIcon,
  PlusIcon,
} from '../../../shared/components';

type TaxonomyTab = 'propertyTypes' | 'propertyCategories' | 'amenities' | 'features';

type TaxonomyItem = {
  id: string;
  name: string;
  key: string;
  status: 'active' | 'inactive';
};

const buildSystemItems = (t: (key: string) => string) => ({
  propertyTypes: [
    { id: 'type-sale', name: t('listings.sale'), key: ListingType.SALE, status: 'active' as const },
    { id: 'type-rent', name: t('listings.rent'), key: ListingType.RENT, status: 'active' as const },
  ],
  propertyCategories: [
    { id: 'cat-new', name: t('listings.categoryNewConstruction'), key: 'new_construction', status: 'active' as const },
    { id: 'cat-old', name: t('listings.categoryOldConstruction'), key: 'apartments', status: 'active' as const },
    { id: 'cat-houses', name: t('listings.categoryHouses'), key: 'houses', status: 'active' as const },
    { id: 'cat-office', name: t('listings.office'), key: 'commercial:office', status: 'active' as const },
    { id: 'cat-garage', name: t('listings.garage'), key: 'commercial:garage', status: 'active' as const },
    { id: 'cat-land', name: t('listings.categoryLand'), key: 'land', status: 'active' as const },
    { id: 'cat-object', name: t('listings.categoryObject'), key: 'commercial:object', status: 'active' as const },
  ],
});

export function TaxonomyView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TaxonomyTab>('propertyTypes');
  const systemItems = useMemo(() => buildSystemItems(t), [t]);
  const [amenities, setAmenities] = useState<TaxonomyItem[]>([]);
  const [features, setFeatures] = useState<TaxonomyItem[]>([]);
  const [editingItem, setEditingItem] = useState<TaxonomyItem | null>(null);
  const [showModal, setShowModal] = useState(false);
  const deleteModal = useConfirmModal();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const storageKey = (type: 'amenities' | 'features') => `adminTaxonomy:${type}`;
  const [formData, setFormData] = useState<TaxonomyItem>({
    id: '',
    name: '',
    key: '',
    status: 'active',
  });

  const tabs = [
    { id: 'propertyTypes', label: t('admin.propertyTypes') },
    { id: 'propertyCategories', label: t('admin.propertyCategories') },
    { id: 'amenities', label: t('admin.amenities') },
    { id: 'features', label: t('admin.features') },
  ];

  const currentItems = () => {
    if (activeTab === 'amenities') return amenities;
    if (activeTab === 'features') return features;
    if (activeTab === 'propertyTypes') return systemItems.propertyTypes;
    return systemItems.propertyCategories;
  };

  const setCurrentItems = (items: TaxonomyItem[]) => {
    if (activeTab === 'amenities') setAmenities(items);
    if (activeTab === 'features') setFeatures(items);
  };

  useEffect(() => {
    let isMounted = true;
    const loadItems = async () => {
      if (activeTab !== 'amenities' && activeTab !== 'features') return;
      try {
        setLoading(true);
        setError(null);
        const items = await getTaxonomyItems(activeTab);
        if (!isMounted) return;
        localStorage.setItem(storageKey(activeTab), JSON.stringify(items));
        if (activeTab === 'amenities') setAmenities(items);
        if (activeTab === 'features') setFeatures(items);
      } catch (err: any) {
        if (!isMounted) return;
        if (err?.response?.status === 404) {
          const cached = localStorage.getItem(storageKey(activeTab));
          if (cached) {
            try {
              const parsed = JSON.parse(cached) as TaxonomyItem[];
              if (activeTab === 'amenities') setAmenities(parsed);
              if (activeTab === 'features') setFeatures(parsed);
            } catch {
              localStorage.removeItem(storageKey(activeTab));
            }
          }
          setWarning(t('admin.taxonomyApiUnavailable'));
        } else {
          const message = getApiErrorMessage(err, t('errors.generic'));
          if (message) {
            setError(message);
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadItems();
    return () => {
      isMounted = false;
    };
  }, [activeTab, t]);

  const openCreate = () => {
    setEditingItem(null);
    setFormData({ id: '', name: '', key: '', status: 'active' });
    setShowModal(true);
  };

  const openEdit = (item: TaxonomyItem) => {
    setEditingItem(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleSave = async () => {
    const trimmedName = formData.name.trim();
    const trimmedKey = formData.key.trim();
    if (!trimmedName || !trimmedKey) return;

    try {
      setSaving(true);
      setError(null);
      setWarning(null);
      if (editingItem) {
        try {
          const updatedItem = await updateTaxonomyItem(editingItem.id, {
            name: trimmedName,
            key: trimmedKey,
            status: formData.status,
          });
          const updated = currentItems().map((item) =>
            item.id === editingItem.id ? updatedItem : item
          );
          setCurrentItems(updated);
          localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
          showToast(t('success.updated'), 'success');
        } catch (err: any) {
          if (err?.response?.status === 404) {
            const updated = currentItems().map((item) =>
              item.id === editingItem.id
                ? { ...item, name: trimmedName, key: trimmedKey, status: formData.status }
                : item
            );
            setCurrentItems(updated);
            localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
            setWarning(t('admin.taxonomySavedLocally'));
            showToast(t('admin.taxonomySavedLocally'), 'warning');
          } else {
            throw err;
          }
        }
      } else {
        try {
          const newItem = await createTaxonomyItem({
            type: activeTab as 'amenities' | 'features',
            name: trimmedName,
            key: trimmedKey,
            status: formData.status,
          });
          const updated = [newItem, ...currentItems()];
          setCurrentItems(updated);
          localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
          showToast(t('success.created'), 'success');
        } catch (err: any) {
          if (err?.response?.status === 404) {
            const newItem: TaxonomyItem = {
              id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
              name: trimmedName,
              key: trimmedKey,
              status: formData.status,
            };
            const updated = [newItem, ...currentItems()];
            setCurrentItems(updated);
            localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
            setWarning(t('admin.taxonomySavedLocally'));
            showToast(t('admin.taxonomySavedLocally'), 'warning');
          } else {
            throw err;
          }
        }
      }
      setShowModal(false);
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    try {
      setSaving(true);
      setError(null);
      setWarning(null);
      try {
        await deleteTaxonomyItem(editingItem.id);
        const updated = currentItems().filter((item) => item.id !== editingItem.id);
        setCurrentItems(updated);
        localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
        showToast(t('success.deleted'), 'success');
      } catch (err: any) {
        if (err?.response?.status === 404) {
          const updated = currentItems().filter((item) => item.id !== editingItem.id);
          setCurrentItems(updated);
          localStorage.setItem(storageKey(activeTab as 'amenities' | 'features'), JSON.stringify(updated));
          setWarning(t('admin.taxonomySavedLocally'));
          showToast(t('admin.taxonomySavedLocally'), 'warning');
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setSaving(false);
      deleteModal.close();
    }
  };

  const columns: Column<TaxonomyItem>[] = useMemo(() => [
    {
      key: 'name',
      label: t('admin.itemName'),
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">{value}</span>
          {row.key && <span className="text-xs text-gray-400">{row.key}</span>}
        </div>
      ),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (value) => (
        <Badge variant={value === 'active' ? 'success' : 'gray'}>
          {value === 'active' ? t('admin.active') : t('admin.inactive')}
        </Badge>
      ),
    },
  ], [t]);

  const showCreate = activeTab === 'amenities' || activeTab === 'features';
  const actions = (row: TaxonomyItem) => (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => openEdit(row)}>
        {t('common.edit')}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        icon={<DeleteIcon className="w-4 h-4" />}
        onClick={() => {
          setEditingItem(row);
          deleteModal.open();
        }}
      >
        {t('common.delete')}
      </Button>
    </div>
  );

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.taxonomy')}
        description={t('admin.taxonomyDescription')}
        action={
          showCreate
            ? {
                label: t('admin.addItem'),
                onClick: openCreate,
                icon: <PlusIcon className="w-4 h-4" />,
              }
            : undefined
        }
      />

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as TaxonomyTab)}
      />

      {warning && <Alert variant="warning">{warning}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>
            {activeTab === 'propertyTypes'
              ? t('admin.propertyTypes')
              : activeTab === 'propertyCategories'
              ? t('admin.propertyCategories')
              : activeTab === 'amenities'
              ? t('admin.amenities')
              : t('admin.features')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={currentItems()}
            searchable={true}
            filterable={true}
            error={error}
            onRetry={async () => {
              if (activeTab !== 'amenities' && activeTab !== 'features') return;
              try {
                setLoading(true);
                const items = await getTaxonomyItems(activeTab);
                localStorage.setItem(storageKey(activeTab), JSON.stringify(items));
                setCurrentItems(items);
                setError(null);
              } catch (err: any) {
                setError(getApiErrorMessage(err, t('errors.generic')));
              } finally {
                setLoading(false);
              }
            }}
            enableSavedViews={true}
            viewStorageKey={`admin-taxonomy-${activeTab}`}
            virtualize={true}
            showLastUpdated={true}
            actions={showCreate ? actions : undefined}
            emptyTitle={t('admin.noItemsFound')}
            emptyDescription={t('admin.tryAdjustingSearch')}
            loading={loading}
          />
        </CardContent>
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingItem ? t('admin.editItem') : t('admin.createItem')}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label={t('admin.itemName')}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
          <Input
            label={t('admin.itemKey')}
            value={formData.key}
            onChange={(e) => setFormData({ ...formData, key: e.target.value })}
            helperText={t('admin.itemKeyHelp')}
          />
          <Select
            label={t('common.status')}
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as TaxonomyItem['status'] })}
            options={[
              { value: 'active', label: t('admin.active') },
              { value: 'inactive', label: t('admin.inactive') },
            ]}
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowModal(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={saving}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={deleteModal.close}
        title={t('admin.deleteItem')}
        message={t('admin.confirmDeleteItem', { name: editingItem?.name || '' })}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        onConfirm={handleDelete}
        type="delete"
        isLoading={saving}
      />
    </div>
  );
}
