import { useState, useEffect } from 'react';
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
} from '../lib/api';
import { usePermissions } from '../hooks/usePermissions';
import { useI18n } from '../contexts/I18nContext';
import { GooglePlacesAutocomplete } from '../components/GooglePlacesAutocomplete';
import { ToastContainer, Toast, ToastType } from '../components/Toast';

export function Locations() {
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      setError(err.response?.data?.message || t('errors.generic'));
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
        const errorMessage = err.response?.data?.message || err.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteCity = async (cityId: string) => {
    const cityName = cities.find(c => c.id === cityId)?.name || 'city';
    if (!confirm(t('common.confirm'))) {
      return;
    }
    try {
      setError(null);
      await deleteCity(cityId);
      showToast(t('success.deleted'), 'success');
      await loadCities();
      await loadAllDistricts();
      await loadAllTownships();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
        const errorMessage = err.response?.data?.message || err.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
  };

  const handleDeleteDistrict = async (districtId: string) => {
    const districtName = districts.find(d => d.id === districtId)?.name || 'district';
    if (!confirm(t('common.confirm'))) {
      return;
    }
    try {
      setError(null);
      await deleteDistrict(districtId);
      showToast(t('success.deleted'), 'success');
      // Reload all lists
      await loadCities();
      if (selectedCity) {
        await loadDistrictsByCity();
      } else {
        await loadAllDistricts();
      }
      await loadAllTownships();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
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
      if (err.response?.status && err.response.status >= 400) {
        const errorMessage = err.response?.data?.message || err.message || t('errors.generic');
        setError(errorMessage);
        showToast(errorMessage, 'error');
      } else {
        // For network errors or other issues, show the error
        const errorMessage = err.message || t('errors.generic');
        setError(errorMessage);
        showToast(errorMessage, 'error');
      }
    }
  };

  const handleDeleteTownship = async (townshipId: string) => {
    const townshipName = townships.find(t => t.id === townshipId)?.name || 'township';
    if (!confirm(t('common.confirm'))) {
      return;
    }
    try {
      setError(null);
      await deleteTownship(townshipId);
      showToast(t('success.deleted'), 'success');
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
      const errorMessage = err.response?.data?.message || t('errors.generic');
      setError(errorMessage);
      showToast(errorMessage, 'error');
    }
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

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('admin.locations')}</h1>
        <p className="text-gray-600">{t('admin.manageLocations')}</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('cities')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'cities'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.cities')}
          </button>
          <button
            onClick={() => setActiveTab('districts')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'districts'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.districts')}
          </button>
          <button
            onClick={() => setActiveTab('townships')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'townships'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.townships')}
          </button>
        </nav>
      </div>

      {/* Cities Tab */}
      {activeTab === 'cities' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">{t('admin.cities')}</h2>
            {hasPermission('locations.create') && (
              <button
                onClick={() => {
                  setEditingCity(null);
                  setCityForm({ name: '', latitude: '', longitude: '' });
                  setShowCityModal(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                + {t('admin.createCity')}
              </button>
            )}
          </div>

          {loading ? (
            <div className="text-center py-8">{t('common.loading')}</div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.latitude')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.longitude')}</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {cities.map((city) => (
                    <tr key={city.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{city.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{city.latitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{city.longitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {hasPermission('locations.update') && (
                          <button
                            onClick={() => openEditCity(city)}
                            className="text-blue-600 hover:text-blue-900 mr-4"
                          >
                            {t('common.edit')}
                          </button>
                        )}
                        {hasPermission('locations.delete') && (
                          <button
                            onClick={() => handleDeleteCity(city.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            {t('common.delete')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Districts Tab */}
      {activeTab === 'districts' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">{t('admin.districts')}</h2>
            {hasPermission('locations.create') && (
              <button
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
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                + {t('admin.createDistrict')}
              </button>
            )}
          </div>

          {/* City selector for districts */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.selectCity')}</label>
            <select
              value={selectedCity?.id || ''}
              onChange={(e) => {
                const city = cities.find(c => c.id === e.target.value);
                setSelectedCity(city || null);
              }}
              className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">{t('admin.selectCity')}</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="text-center py-8">{t('common.loading')}</div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.city')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.latitude')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.longitude')}</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {districts.map((district) => (
                    <tr key={district.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{district.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {cities.find(c => c.id === district.cityId)?.name || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{district.latitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{district.longitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {hasPermission('locations.update') && (
                          <button
                            onClick={() => openEditDistrict(district)}
                            className="text-blue-600 hover:text-blue-900 mr-4"
                          >
                            {t('common.edit')}
                          </button>
                        )}
                        {hasPermission('locations.delete') && (
                          <button
                            onClick={() => handleDeleteDistrict(district.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            {t('common.delete')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Townships Tab */}
      {activeTab === 'townships' && (
        <div>
          <div className="mb-4 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">{t('admin.townships')}</h2>
            {hasPermission('locations.create') && (
              <button
                onClick={() => {
                  setEditingTownship(null);
                  setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
                  setShowTownshipModal(true);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                + {t('admin.createTownship')}
              </button>
            )}
          </div>

          {/* City and District selectors for townships */}
          <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.selectCity')}</label>
              <select
                value={selectedCity?.id || ''}
                onChange={(e) => {
                  const city = cities.find(c => c.id === e.target.value);
                  setSelectedCity(city || null);
                  setSelectedDistrict(null);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">{t('admin.selectCity')}</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.selectDistrict')}</label>
              <select
                value={selectedDistrict?.id || ''}
                onChange={(e) => {
                  const district = districts.find(d => d.id === e.target.value);
                  setSelectedDistrict(district || null);
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={!selectedCity}
              >
                <option value="">{t('admin.selectDistrict')}</option>
                {districts
                  .filter(d => !selectedCity || d.cityId === selectedCity.id)
                  .map((district) => (
                    <option key={district.id} value={district.id}>
                      {district.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-8">{t('common.loading')}</div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.name')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.city')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.district')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.latitude')}</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('admin.longitude')}</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {townships.map((township) => (
                    <tr key={township.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{township.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {township.cityId ? cities.find(c => c.id === township.cityId)?.name || '-' : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {township.districtId ? districts.find(d => d.id === township.districtId)?.name || '-' : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{township.latitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{township.longitude || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {hasPermission('locations.update') && (
                          <button
                            onClick={() => openEditTownship(township)}
                            className="text-blue-600 hover:text-blue-900 mr-4"
                          >
                            {t('common.edit')}
                          </button>
                        )}
                        {hasPermission('locations.delete') && (
                          <button
                            onClick={() => handleDeleteTownship(township.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            {t('common.delete')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* City Modal */}
      {showCityModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editingCity ? t('admin.editCity') : t('admin.createCity')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.cityName')} *</label>
                <input
                  type="text"
                  value={cityForm.name}
                  onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('admin.cityNamePlaceholder')}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.latitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={cityForm.latitude}
                    onChange={(e) => setCityForm({ ...cityForm, latitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="40.4093"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.longitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={cityForm.longitude}
                    onChange={(e) => setCityForm({ ...cityForm, longitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="49.8671"
                  />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCityModal(false);
                  setEditingCity(null);
                  setCityForm({ name: '', latitude: '', longitude: '' });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={editingCity ? handleUpdateCity : handleCreateCity}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {editingCity ? t('common.update') : t('common.create')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* District Modal */}
      {showDistrictModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{editingDistrict ? t('admin.editDistrict') : t('admin.createDistrict')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.city')} *</label>
                <select
                  value={districtForm.cityId}
                  onChange={(e) => setDistrictForm({ ...districtForm, cityId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!editingDistrict}
                >
                  <option value="">{t('admin.selectCity')}...</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.districtName')} *</label>
                <input
                  type="text"
                  value={districtForm.name}
                  onChange={(e) => setDistrictForm({ ...districtForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('admin.districtNamePlaceholder')}
                />
              </div>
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
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.latitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={districtForm.latitude}
                    onChange={(e) => setDistrictForm({ ...districtForm, latitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="40.4093"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.longitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={districtForm.longitude}
                    onChange={(e) => setDistrictForm({ ...districtForm, longitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="49.8671"
                  />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDistrictModal(false);
                  setEditingDistrict(null);
                  setDistrictForm({ cityId: '', name: '', latitude: '', longitude: '' });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={editingDistrict ? handleUpdateDistrict : handleCreateDistrict}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {editingDistrict ? t('common.update') : t('common.create')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Township Modal */}
      {showTownshipModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">{editingTownship ? t('admin.editTownship') : t('admin.createTownship')}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.city')} ({t('common.optional')})</label>
                <select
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!editingTownship}
                >
                  <option value="">{t('admin.selectCity')} ({t('common.optional')})...</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.district')} ({t('common.optional')})</label>
                <select
                  value={townshipForm.districtId}
                  onChange={(e) => setTownshipForm({ ...townshipForm, districtId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!editingTownship || !townshipForm.cityId}
                >
                  <option value="">{t('admin.selectDistrict')} ({t('common.optional')})...</option>
                  {districts
                    .filter(d => !townshipForm.cityId || d.cityId === townshipForm.cityId)
                    .map((district) => (
                      <option key={district.id} value={district.id}>
                        {district.name}
                      </option>
                    ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  {townshipForm.cityId 
                    ? t('admin.selectDistrictForCity', { cityName: cities.find(c => c.id === townshipForm.cityId)?.name || t('admin.selectedCity') })
                    : t('admin.selectCityFirstForDistricts')}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.townshipName')} *</label>
                <input
                  type="text"
                  value={townshipForm.name}
                  onChange={(e) => setTownshipForm({ ...townshipForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder={t('admin.townshipNamePlaceholder')}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.latitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={townshipForm.latitude}
                    onChange={(e) => setTownshipForm({ ...townshipForm, latitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="40.4093"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.longitude')}</label>
                  <input
                    type="number"
                    step="any"
                    value={townshipForm.longitude}
                    onChange={(e) => setTownshipForm({ ...townshipForm, longitude: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="49.8671"
                  />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowTownshipModal(false);
                  setEditingTownship(null);
                  setTownshipForm({ cityId: '', districtId: '', name: '', latitude: '', longitude: '' });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={editingTownship ? handleUpdateTownship : handleCreateTownship}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {editingTownship ? t('common.update') : t('common.create')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

