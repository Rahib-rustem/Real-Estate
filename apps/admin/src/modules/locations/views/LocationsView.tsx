import { useState, useEffect, useMemo } from 'react';
import {
  getAllCities,
  getAllDistricts,
  getDistrictsByCity,
  getAllTownships,
  getTownshipsByDistrict,
  getTownshipsByCity,
  createCity,
  updateCity,
  deleteCity,
  createDistrict,
  updateDistrict,
  deleteDistrict,
  createTownship,
  updateTownship,
  deleteTownship,
  City,
  District,
  Township,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { GooglePlacesAutocomplete } from '../../../shared/components/GooglePlacesAutocomplete';
import { ToastContainer, Toast, ToastType } from '../../../shared/components/Toast';
import { PageHeader, Button, Card, DataTable, ConfirmModal, Input, Select, Modal, Tabs, type Column, EditIcon, DeleteIcon, PlusIcon } from '../../../shared/components';

export function LocationsView() {
  const { t } = useI18n();
  const { hasPermission } = usePermissions();
  const [activeTab, setActiveTab] = useState<'cities' | 'districts' | 'townships'>('cities');
  
  // Cities state
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [showCityModal, setShowCityModal] = useState(false);
  const [cityForm, setCityForm] = useState({ name: '', latitude: '', longitude: '' });
  const [editingCity, setEditingCity] = useState<City | null>(null);

  // Districts state
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [districtForm, setDistrictForm] = useState({ cityId: '', name: '', latitude: '', longitude: '' });
  const [editingDistrict, setEditingDistrict] = useState<District | null>(null);

  // Townships state
  const [townships, setTownships] = useState<Township[]>([]);
  const [selectedTownship, setSelectedTownship] = useState<Township | null>(null);
  const [showTownshipModal, setShowTownshipModal] = useState(false);
  const [townshipForm, setTownshipForm] = useState({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
  const [editingTownship, setEditingTownship] = useState<Township | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const deleteModal = useConfirmModal();
  const [deletingItem, setDeletingItem] = useState<{ type: 'city' | 'district' | 'township'; id: string; name: string } | null>(null);

  const showToast = (message: string, type: ToastType) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  // Load cities on mount
  useEffect(() => {
    loadCities();
  }, []);

  // Load districts when districts tab is opened or city is selected
  useEffect(() => {
    if (activeTab === 'districts') {
      if (selectedCity) {
        loadDistrictsByCity();
      } else {
        loadAllDistricts();
      }
    }
  }, [activeTab, selectedCity]);

  // Load townships when townships tab is opened or filters change
  useEffect(() => {
    if (activeTab === 'townships') {
      // Load districts if we have a selected city (needed for district dropdown)
      if (selectedCity) {
        loadDistrictsByCity();
      }
      
      // Load townships based on selection
      if (selectedDistrict) {
        loadTownshipsByDistrict();
      } else if (selectedCity) {
        loadTownshipsByCity();
      } else {
        loadAllTownships();
      }
    } else {
      // Reset townships when switching away from townships tab
      setTownships([]);
    }
  }, [activeTab, selectedCity, selectedDistrict]);

  const loadCities = async () => {
    try {
      setLoading(true);
      const data = await getAllCities();
      setCities(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const loadAllDistricts = async () => {
    try {
      setLoading(true);
      const data = await getAllDistricts();
      setDistricts(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const loadDistrictsByCity = async () => {
    if (!selectedCity) return;
    try {
      setLoading(true);
      const data = await getDistrictsByCity(selectedCity.id);
      setDistricts(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const loadAllTownships = async () => {
    try {
      setLoading(true);
      const data = await getAllTownships();
      setTownships(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const loadTownshipsByDistrict = async () => {
    if (!selectedDistrict) return;
    try {
      setLoading(true);
      const data = await getTownshipsByDistrict(selectedDistrict.id);
      setTownships(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const loadTownshipsByCity = async () => {
    if (!selectedCity) return;
    try {
      setLoading(true);
      const data = await getTownshipsByCity(selectedCity.id);
      setTownships(data);
    } catch (err: any) {
      setError(getApiErrorMessage(err, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCity = async () => {
    try {
      setError(null);
      await createCity({
        name: cityForm.name,
        latitude: cityForm.latitude ? parseFloat(cityForm.latitude) : undefined,
        longitude: cityForm.longitude ? parseFloat(cityForm.longitude) : undefined,
      });
      setShowCityModal(false);
      setCityForm({ name: '', latitude: '', longitude: '' });
      showToast(t('success.created'), 'success');
      // Reload all lists
      await loadCities();
      await loadAllDistricts();
      await loadAllTownships();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleUpdateCity = async () => {
    if (!editingCity) return;
    try {
      setError(null);
      await updateCity(editingCity.id, {
        name: cityForm.name,
        latitude: cityForm.latitude ? parseFloat(cityForm.latitude) : undefined,
        longitude: cityForm.longitude ? parseFloat(cityForm.longitude) : undefined,
      });
      setShowCityModal(false);
      setEditingCity(null);
      setCityForm({ name: '', latitude: '', longitude: '' });
      showToast(t('success.updated'), 'success');
      await loadCities();
      // Reload districts and townships in case they reference this city
      if (activeTab === 'districts' || activeTab === 'townships') {
        await loadAllDistricts();
        if (activeTab === 'townships') {
          await loadAllTownships();
        }
      }
    } catch (err: any) {
      console.error('Update city error:', err);
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      if (!errorMessage) return;
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteCity = async (cityId: string) => {
    const city = cities.find(c => c.id === cityId);
    if (!city) return;
    setDeletingItem({ type: 'city', id: cityId, name: city.name });
    deleteModal.open();
  };

  const confirmDelete = async () => {
    if (!deletingItem) return;
    try {
      setError(null);
      if (deletingItem.type === 'city') {
        await deleteCity(deletingItem.id);
      } else if (deletingItem.type === 'district') {
        await deleteDistrict(deletingItem.id);
      } else {
        await deleteTownship(deletingItem.id);
      }
      showToast(t('success.deleted'), 'success');
      deleteModal.close();
      setDeletingItem(null);
      await loadCities();
      await loadAllDistricts();
      await loadAllTownships();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleCreateDistrict = async () => {
    if (!districtForm.cityId) {
      const errorMessage = t('admin.selectCity');
      setError(errorMessage);
      showToast(errorMessage, 'warning');
      return;
    }
    try {
      setError(null);
      await createDistrict({
        cityId: districtForm.cityId,
        name: districtForm.name,
        latitude: districtForm.latitude ? parseFloat(districtForm.latitude) : undefined,
        longitude: districtForm.longitude ? parseFloat(districtForm.longitude) : undefined,
      });
      setShowDistrictModal(false);
      const districtName = districtForm.name;
      setDistrictForm({ cityId: '', name: '', latitude: '', longitude: '' });
      showToast(t('success.created'), 'success');
      // Reload all lists
      await loadCities();
      // Reload districts based on current filter
      if (selectedCity) {
        await loadDistrictsByCity();
      } else {
        await loadAllDistricts();
      }
      // Reload townships
      await loadAllTownships();
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleUpdateDistrict = async () => {
    if (!editingDistrict) return;
    try {
      setError(null);
      await updateDistrict(editingDistrict.id, {
        name: districtForm.name,
        latitude: districtForm.latitude ? parseFloat(districtForm.latitude) : undefined,
        longitude: districtForm.longitude ? parseFloat(districtForm.longitude) : undefined,
      });
      setShowDistrictModal(false);
      setEditingDistrict(null);
      const districtName = districtForm.name;
      setDistrictForm({ cityId: '', name: '', latitude: '', longitude: '' });
      showToast(t('success.updated'), 'success');
      // Reload based on current filter
      if (selectedCity) {
        await loadDistrictsByCity();
      } else {
        await loadAllDistricts();
      }
      // Reload townships if on townships tab
      if (activeTab === 'townships') {
        if (selectedDistrict) {
          await loadTownshipsByDistrict();
        } else if (selectedCity) {
          await loadTownshipsByCity();
        } else {
          await loadAllTownships();
        }
      }
    } catch (err: any) {
      console.error('Update district error:', err);
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      if (!errorMessage) return;
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteDistrict = async (districtId: string) => {
    const district = districts.find(d => d.id === districtId);
    if (!district) return;
    setDeletingItem({ type: 'district', id: districtId, name: district.name });
    deleteModal.open();
  };

  const handleCreateTownship = async () => {
    if (!townshipForm.districtId && !townshipForm.cityId) {
      const errorMessage = t('errors.required');
      setError(errorMessage);
      showToast(errorMessage, 'warning');
      return;
    }
    try {
      setError(null);
      await createTownship({
        cityId: townshipForm.cityId || undefined,
        districtId: townshipForm.districtId || undefined,
        name: townshipForm.name,
        latitude: townshipForm.latitude ? parseFloat(townshipForm.latitude) : undefined,
        longitude: townshipForm.longitude ? parseFloat(townshipForm.longitude) : undefined,
      });
      setShowTownshipModal(false);
      const townshipName = townshipForm.name;
      setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
      showToast(t('success.created'), 'success');
      // Reload all lists
      await loadCities();
      await loadAllDistricts();
      // Reload townships based on current filter
      if (selectedDistrict) {
        await loadTownshipsByDistrict();
      } else if (selectedCity) {
        await loadTownshipsByCity();
      } else {
        await loadAllTownships();
      }
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleUpdateTownship = async () => {
    if (!editingTownship) return;
    try {
      setError(null);
      await updateTownship(editingTownship.id, {
        name: townshipForm.name,
        latitude: townshipForm.latitude ? parseFloat(townshipForm.latitude) : undefined,
        longitude: townshipForm.longitude ? parseFloat(townshipForm.longitude) : undefined,
        cityId: townshipForm.cityId || undefined,
        districtId: townshipForm.districtId || undefined,
      });
      setShowTownshipModal(false);
      setEditingTownship(null);
      const townshipName = townshipForm.name;
      setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
      showToast(t('success.updated'), 'success');
      // Reload townships based on current filter
      if (selectedDistrict) {
        await loadTownshipsByDistrict();
      } else if (selectedCity) {
        await loadTownshipsByCity();
      } else {
        await loadAllTownships();
      }
      // Also reload districts in case township's city/district changed
      if (selectedCity) {
        await loadDistrictsByCity();
      } else {
        await loadAllDistricts();
      }
      // Reload cities list as well
      await loadCities();
    } catch (err: any) {
      console.error('Update township error:', err);
      // Only show error for actual HTTP errors (4xx, 5xx)
      const errorMessage = getApiErrorMessage(err, t('errors.generic'));
      if (!errorMessage) return;
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteTownship = async (townshipId: string) => {
    const township = townships.find(t => t.id === townshipId);
    if (!township) return;
    setDeletingItem({ type: 'township', id: townshipId, name: township.name });
    deleteModal.open();
  };

  const openEditCity = (city: City) => {
    setEditingCity(city);
    setCityForm({
      name: city.name,
      latitude: city.latitude?.toString() || '',
      longitude: city.longitude?.toString() || '',
    });
    setShowCityModal(true);
  };

  const openEditDistrict = (district: District) => {
    setEditingDistrict(district);
    setDistrictForm({
      cityId: district.cityId,
      name: district.name,
      latitude: district.latitude?.toString() || '',
      longitude: district.longitude?.toString() || '',
    });
    setShowDistrictModal(true);
  };

  const openEditTownship = (township: Township) => {
    setEditingTownship(township);
    setTownshipForm({
      cityId: township.cityId || '',
      districtId: township.districtId || '',
      name: township.name,
      latitude: township.latitude?.toString() || '',
      longitude: township.longitude?.toString() || '',
    });
    setShowTownshipModal(true);
  };

  const cityColumns = useMemo(() => [
    { key: 'name', label: t('common.name'), sortable: true },
    { key: 'latitude', label: t('admin.latitude'), render: (_: any, city: City) => city.latitude || '-' },
    { key: 'longitude', label: t('admin.longitude'), render: (_: any, city: City) => city.longitude || '-' },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_: any, city: City) => (
        <div className="flex gap-2 justify-end">
          {hasPermission('locations.update') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => openEditCity(city)}
            >
              {t('common.edit')}
            </Button>
          )}
          {hasPermission('locations.delete') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => handleDeleteCity(city.id)}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      ),
    },
  ], [t, hasPermission, openEditCity, handleDeleteCity]);

  const districtColumns = useMemo(() => [
    { key: 'name', label: t('common.name'), sortable: true },
    {
      key: 'city',
      label: t('common.city'),
      render: (_: any, district: District) => cities.find(c => c.id === district.cityId)?.name || '-',
    },
    { key: 'latitude', label: t('admin.latitude'), render: (_: any, district: District) => district.latitude || '-' },
    { key: 'longitude', label: t('admin.longitude'), render: (_: any, district: District) => district.longitude || '-' },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_: any, district: District) => (
        <div className="flex gap-2 justify-end">
          {hasPermission('locations.update') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => openEditDistrict(district)}
            >
              {t('common.edit')}
            </Button>
          )}
          {hasPermission('locations.delete') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => handleDeleteDistrict(district.id)}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      ),
    },
  ], [t, cities, hasPermission, openEditDistrict, handleDeleteDistrict]);

  const townshipColumns = useMemo(() => [
    { key: 'name', label: t('common.name'), sortable: true },
    {
      key: 'city',
      label: t('common.city'),
      render: (_: any, township: Township) => township.cityId ? cities.find(c => c.id === township.cityId)?.name || '-' : '-',
    },
    {
      key: 'district',
      label: t('common.district'),
      render: (_: any, township: Township) => township.districtId ? districts.find(d => d.id === township.districtId)?.name || '-' : '-',
    },
    { key: 'latitude', label: t('admin.latitude'), render: (_: any, township: Township) => township.latitude || '-' },
    { key: 'longitude', label: t('admin.longitude'), render: (_: any, township: Township) => township.longitude || '-' },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_: any, township: Township) => (
        <div className="flex gap-2 justify-end">
          {hasPermission('locations.update') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => openEditTownship(township)}
            >
              {t('common.edit')}
            </Button>
          )}
          {hasPermission('locations.delete') && (
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => handleDeleteTownship(township.id)}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      ),
    },
  ], [t, cities, districts, hasPermission, openEditTownship, handleDeleteTownship]);

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <PageHeader
        title={t('admin.locations')}
        description={t('admin.manageLocations')}
      />

      {/* Tabs */}
      <div className="mb-6">
        <Tabs
          tabs={[
            { id: 'cities', label: t('admin.cities') },
            { id: 'districts', label: t('admin.districts') },
            { id: 'townships', label: t('admin.townships') },
          ]}
          activeTab={activeTab}
          onChange={(tabId) => setActiveTab(tabId as typeof activeTab)}
        />
      </div>

      {/* Cities Tab */}
      {activeTab === 'cities' && (
        <div>
          <Card padding="md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-900">{t('admin.cities')}</h2>
              {hasPermission('locations.create') && (
                <Button
                  icon={<PlusIcon className="w-4 h-4" />}
                  onClick={() => {
                    setEditingCity(null);
                    setCityForm({ name: '', latitude: '', longitude: '' });
                    setShowCityModal(true);
                  }}
                >
                  + {t('admin.createCity')}
                </Button>
              )}
            </div>

            <DataTable
              columns={cityColumns}
              data={cities}
              loading={loading}
              error={error}
              onRetry={loadCities}
              filterable={true}
              searchable={true}
              searchPlaceholder={t('common.search')}
            enableSavedViews={true}
            viewStorageKey="admin-locations-cities"
            virtualize={true}
            showLastUpdated={true}
            emptyTitle={t('common.noData')}
              emptyDescription={t('admin.noCitiesFound')}
              emptyAction={
                hasPermission('locations.create') ? (
                  <Button
                    icon={<PlusIcon className="w-4 h-4" />}
                    onClick={() => {
                      setEditingCity(null);
                      setCityForm({ name: '', latitude: '', longitude: '' });
                      setShowCityModal(true);
                    }}
                  >
                    {t('admin.createCity')}
                  </Button>
                ) : undefined
              }
            />
          </Card>
        </div>
      )}

      {/* Districts Tab */}
      {activeTab === 'districts' && (
        <Card padding="md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">{t('admin.districts')}</h2>
            {hasPermission('locations.create') && (
              <Button
                onClick={() => {
                  setEditingDistrict(null);
                  setDistrictForm({ 
                    cityId: selectedCity?.id || '', 
                    name: '', 
                    latitude: '', 
                    longitude: '' 
                  });
                  setShowDistrictModal(true);
                }}
              >
                + {t('admin.createDistrict')}
              </Button>
            )}
          </div>

          {/* City selector for districts */}
          <div className="mb-4">
            <Select
              label={t('admin.selectCity')}
              value={selectedCity?.id || ''}
              onChange={(e) => {
                const city = cities.find(c => c.id === e.target.value);
                setSelectedCity(city || null);
              }}
              options={[
                { value: '', label: t('admin.selectCity') },
                ...cities.map((city) => ({ value: city.id, label: city.name })),
              ]}
              className="max-w-md"
            />
          </div>

          <DataTable
            columns={districtColumns}
            data={districts}
            loading={loading}
            error={error}
            onRetry={() => (selectedCity ? loadDistrictsByCity() : loadCities())}
            filterable={true}
            searchable={true}
            searchPlaceholder={t('common.search')}
            enableSavedViews={true}
            viewStorageKey="admin-locations-districts"
            virtualize={true}
            showLastUpdated={true}
            emptyTitle={t('common.noData')}
            emptyDescription={t('admin.noDistrictsFound')}
            emptyAction={
              hasPermission('locations.create') ? (
                <Button
                  onClick={() => {
                    setEditingDistrict(null);
                    setDistrictForm({ 
                      cityId: selectedCity?.id || '', 
                      name: '', 
                      latitude: '', 
                      longitude: '' 
                    });
                    setShowDistrictModal(true);
                  }}
                >
                  {t('admin.createDistrict')}
                </Button>
              ) : undefined
            }
          />
        </Card>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
          setDeletingItem(null);
        }}
        onConfirm={confirmDelete}
        type="delete"
        title={deletingItem ? t(`admin.delete${deletingItem.type.charAt(0).toUpperCase() + deletingItem.type.slice(1)}`) : ''}
        message={deletingItem ? t('admin.confirmDeleteLocation', { name: deletingItem.name, type: t(`admin.${deletingItem.type}`) }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Townships Tab */}
      {activeTab === 'townships' && (
        <Card padding="md">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">{t('admin.townships')}</h2>
            {hasPermission('locations.create') && (
              <Button
                icon={<PlusIcon className="w-4 h-4" />}
                onClick={() => {
                  setEditingTownship(null);
                  setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
                  setShowTownshipModal(true);
                }}
              >
                + {t('admin.createTownship')}
              </Button>
            )}
          </div>

          {/* City and District selectors for townships */}
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              label={t('admin.selectCity')}
              value={selectedCity?.id || ''}
              onChange={(e) => {
                const city = cities.find(c => c.id === e.target.value);
                setSelectedCity(city || null);
                setSelectedDistrict(null);
              }}
              options={[
                { value: '', label: t('admin.selectCity') },
                ...cities.map((city) => ({ value: city.id, label: city.name })),
              ]}
            />
            <Select
              label={t('admin.selectDistrict')}
              value={selectedDistrict?.id || ''}
              onChange={(e) => {
                const district = districts.find(d => d.id === e.target.value);
                setSelectedDistrict(district || null);
              }}
              options={[
                { value: '', label: t('admin.selectDistrict') },
                ...districts
                  .filter(d => !selectedCity || d.cityId === selectedCity.id)
                  .map((district) => ({ value: district.id, label: district.name })),
              ]}
              disabled={!selectedCity}
            />
          </div>

          <DataTable
            columns={townshipColumns}
            data={townships}
            loading={loading}
            error={error}
            onRetry={() => {
              if (selectedDistrict) {
                return loadTownshipsByDistrict();
              }
              if (selectedCity) {
                return loadTownshipsByCity();
              }
              return loadCities();
            }}
            filterable={true}
            searchable={true}
            searchPlaceholder={t('common.search')}
            enableSavedViews={true}
            viewStorageKey="admin-locations-townships"
            virtualize={true}
            showLastUpdated={true}
            emptyTitle={t('common.noData')}
            emptyDescription={t('admin.noTownshipsFound')}
            emptyAction={
              hasPermission('locations.create') ? (
                <Button
                  icon={<PlusIcon className="w-4 h-4" />}
                  onClick={() => {
                    setEditingTownship(null);
                    setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
                    setShowTownshipModal(true);
                  }}
                >
                  {t('admin.createTownship')}
                </Button>
              ) : undefined
            }
          />
        </Card>
      )}

      {/* City Modal */}
      <Modal
        isOpen={showCityModal}
        onClose={() => {
          setShowCityModal(false);
          setEditingCity(null);
          setCityForm({ name: '', latitude: '', longitude: '' });
        }}
        title={editingCity ? t('admin.editCity') : t('admin.createCity')}
        size="md"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="ghost"
              onClick={() => {
                setShowCityModal(false);
                setEditingCity(null);
                setCityForm({ name: '', latitude: '', longitude: '' });
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={editingCity ? handleUpdateCity : handleCreateCity}
            >
              {editingCity ? t('common.update') : t('common.create')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label={`${t('admin.cityName')} *`}
            type="text"
            value={cityForm.name}
            onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
            placeholder={t('admin.cityNamePlaceholder')}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('admin.latitude')}
              type="number"
              step="any"
              value={cityForm.latitude}
              onChange={(e) => setCityForm({ ...cityForm, latitude: e.target.value })}
              placeholder="40.4093"
            />
            <Input
              label={t('admin.longitude')}
              type="number"
              step="any"
              value={cityForm.longitude}
              onChange={(e) => setCityForm({ ...cityForm, longitude: e.target.value })}
              placeholder="49.8671"
            />
          </div>
        </div>
      </Modal>

      {/* District Modal */}
      <Modal
        isOpen={showDistrictModal}
        onClose={() => {
          setShowDistrictModal(false);
          setEditingDistrict(null);
          setDistrictForm({ cityId: '', name: '', latitude: '', longitude: '' });
        }}
        title={editingDistrict ? t('admin.editDistrict') : t('admin.createDistrict')}
        size="md"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="ghost"
              onClick={() => {
                setShowDistrictModal(false);
                setEditingDistrict(null);
                setDistrictForm({ cityId: '', name: '', latitude: '', longitude: '' });
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={editingDistrict ? handleUpdateDistrict : handleCreateDistrict}
            >
              {editingDistrict ? t('common.update') : t('common.create')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Select
            label={`${t('common.city')} *`}
            value={districtForm.cityId}
            onChange={(e) => setDistrictForm({ ...districtForm, cityId: e.target.value })}
            disabled={!!editingDistrict}
            options={[
              { value: '', label: `${t('admin.selectCity')}...` },
              ...cities.map((city) => ({ value: city.id, label: city.name })),
            ]}
          />
          <Input
            label={`${t('admin.districtName')} *`}
            type="text"
            value={districtForm.name}
            onChange={(e) => setDistrictForm({ ...districtForm, name: e.target.value })}
            placeholder={t('admin.districtNamePlaceholder')}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.searchLocation')}</label>
            <GooglePlacesAutocomplete
              onPlaceSelect={(place) => {
                setDistrictForm({
                  ...districtForm,
                  latitude: place.lat.toString(),
                  longitude: place.lng.toString(),
                });
              }}
              placeholder={t('admin.searchDistrictLocationPlaceholder')}
              className="mb-2"
            />
            <p className="text-xs text-gray-500 mb-2">{t('admin.enterCoordinatesManually')}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('admin.latitude')}
              type="number"
              step="any"
              value={districtForm.latitude}
              onChange={(e) => setDistrictForm({ ...districtForm, latitude: e.target.value })}
              placeholder="40.4093"
            />
            <Input
              label={t('admin.longitude')}
              type="number"
              step="any"
              value={districtForm.longitude}
              onChange={(e) => setDistrictForm({ ...districtForm, longitude: e.target.value })}
              placeholder="49.8671"
            />
          </div>
        </div>
      </Modal>

      {/* Township Modal */}
      <Modal
        isOpen={showTownshipModal}
        onClose={() => {
          setShowTownshipModal(false);
          setEditingTownship(null);
          setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
        }}
        title={editingTownship ? t('admin.editTownship') : t('admin.createTownship')}
        size="md"
        footer={
          <div className="flex justify-end space-x-3">
            <Button
              variant="ghost"
              onClick={() => {
                setShowTownshipModal(false);
                setEditingTownship(null);
                setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={editingTownship ? handleUpdateTownship : handleCreateTownship}
            >
              {editingTownship ? t('common.update') : t('common.create')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Select
            label={`${t('common.city')} (${t('common.optional')})`}
            value={townshipForm.cityId}
            onChange={async (e) => {
              const cityId = e.target.value;
              setTownshipForm({ ...townshipForm, cityId, districtId: '' });
              // Load districts for the selected city
              if (cityId) {
                try {
                  const cityDistricts = await getDistrictsByCity(cityId);
                  setDistricts(cityDistricts);
                } catch (err) {
                  console.error('Failed to load districts:', err);
                }
              } else {
                // If no city selected, load all districts
                try {
                  const allDistricts = await getAllDistricts();
                  setDistricts(allDistricts);
                } catch (err) {
                  console.error('Failed to load districts:', err);
                }
              }
            }}
            disabled={!!editingTownship}
            options={[
              { value: '', label: `${t('admin.selectCity')} (${t('common.optional')})...` },
              ...cities.map((city) => ({ value: city.id, label: city.name })),
            ]}
          />
          <Select
            label={`${t('common.district')} (${t('common.optional')})`}
            value={townshipForm.districtId}
            onChange={(e) => setTownshipForm({ ...townshipForm, districtId: e.target.value })}
            disabled={!!editingTownship || !townshipForm.cityId}
            helperText={townshipForm.cityId 
              ? t('admin.selectDistrictForCity', { cityName: cities.find(c => c.id === townshipForm.cityId)?.name || t('admin.selectedCity') })
              : t('admin.selectCityFirstForDistricts')}
            options={[
              { value: '', label: `${t('admin.selectDistrict')} (${t('common.optional')})...` },
              ...districts
                .filter(d => !townshipForm.cityId || d.cityId === townshipForm.cityId)
                .map((district) => ({ value: district.id, label: district.name })),
            ]}
          />
          <Input
            label={`${t('admin.townshipName')} *`}
            type="text"
            value={townshipForm.name}
            onChange={(e) => setTownshipForm({ ...townshipForm, name: e.target.value })}
            placeholder={t('admin.townshipNamePlaceholder')}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label={t('admin.latitude')}
              type="number"
              step="any"
              value={townshipForm.latitude}
              onChange={(e) => setTownshipForm({ ...townshipForm, latitude: e.target.value })}
              placeholder="40.4093"
            />
            <Input
              label={t('admin.longitude')}
              type="number"
              step="any"
              value={townshipForm.longitude}
              onChange={(e) => setTownshipForm({ ...townshipForm, longitude: e.target.value })}
              placeholder="49.8671"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
