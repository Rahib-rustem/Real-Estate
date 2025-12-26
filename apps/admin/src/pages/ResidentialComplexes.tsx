import { useState, useEffect } from 'react';
import {
  getResidentialComplexes,
  createResidentialComplex,
  updateResidentialComplex,
  deleteResidentialComplex,
  toggleComplexFeatured,
  updateComplexStatus,
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
  ResidentialComplex,
} from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';

export function ResidentialComplexes() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComplex, setEditingComplex] = useState<ResidentialComplex | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);

  useEffect(() => {
    loadComplexes();
  }, [includeInactive]);

  async function loadComplexes() {
    try {
      setLoading(true);
      const data = await getResidentialComplexes(includeInactive);
      setComplexes(data);
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(data: CreateResidentialComplexDto) {
    try {
      await createResidentialComplex(data);
      setShowCreateModal(false);
      showToast(t('success.created'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  }

  async function handleUpdate(id: string, data: UpdateResidentialComplexDto) {
    try {
      await updateResidentialComplex(id, data);
      setEditingComplex(null);
      showToast(t('success.updated'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(t('common.confirm'))) {
      return;
    }

    try {
      await deleteResidentialComplex(id);
      showToast(t('success.deleted'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  }

  async function handleToggleFeatured(id: string) {
    try {
      await toggleComplexFeatured(id);
      showToast(t('success.updated'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await updateComplexStatus(id, status);
      showToast(t('success.updated'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(err.response?.data?.message || t('errors.generic'), 'error');
    }
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Yaşayış kompleksləri</h1>
        <div className="flex gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="rounded"
            />
            <span>Qeyri-aktivləri göstər</span>
          </label>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            + Yeni kompleks
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Ad
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Şəhər
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  İnşaatçı
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Tamamlanma
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Elanlar
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Premium
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Əməliyyatlar
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {complexes.map((complex) => (
                <tr key={complex.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {complex.logoUrl && (
                        <img
                          src={complex.logoUrl}
                          alt={complex.name}
                          className="h-10 w-10 rounded-full mr-3 object-cover"
                        />
                      )}
                      <div className="text-sm font-medium text-gray-900">
                        {complex.nameAz || complex.name}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {complex.city}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {complex.developerName || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {complex.completionYear || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {complex.listingCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <select
                      value={complex.status}
                      onChange={(e) => handleStatusChange(complex.id, e.target.value)}
                      className="text-sm border rounded px-2 py-1"
                    >
                      <option value="active">Aktiv</option>
                      <option value="inactive">Qeyri-aktiv</option>
                      <option value="upcoming">Gələcək</option>
                      <option value="completed">Tamamlanmış</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleFeatured(complex.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        complex.isFeatured
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {complex.isFeatured ? '⭐ Premium' : 'Premium yox'}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setEditingComplex(complex)}
                      className="text-blue-600 hover:text-blue-900 mr-4"
                    >
                      Redaktə et
                    </button>
                    <button
                      onClick={() => handleDelete(complex.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <ComplexModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          title="Yeni kompleks yarat"
        />
      )}

      {/* Edit Modal */}
      {editingComplex && (
        <ComplexModal
          complex={editingComplex}
          onClose={() => setEditingComplex(null)}
          onSubmit={(data) => handleUpdate(editingComplex.id, data)}
          title="Kompleksi redaktə et"
        />
      )}
    </div>
  );
}

interface ComplexModalProps {
  complex?: ResidentialComplex;
  onClose: () => void;
  onSubmit: (data: CreateResidentialComplexDto | UpdateResidentialComplexDto) => void;
  title: string;
}

function ComplexModal({ complex, onClose, onSubmit, title }: ComplexModalProps) {
  const [formData, setFormData] = useState({
    name: complex?.name || '',
    nameAz: complex?.nameAz || '',
    nameRu: complex?.nameRu || '',
    description: complex?.description || '',
    descriptionAz: complex?.descriptionAz || '',
    descriptionRu: complex?.descriptionRu || '',
    developerName: complex?.developerName || '',
    logoUrl: complex?.logoUrl || '',
    coverImageUrl: complex?.coverImageUrl || '',
    city: complex?.city || '',
    district: complex?.district || '',
    address: complex?.address || '',
    totalBuildings: complex?.totalBuildings || 0,
    totalApartments: complex?.totalApartments || 0,
    totalFloors: complex?.totalFloors || 0,
    elevatorsPerBlock: complex?.elevatorsPerBlock || 0,
    apartmentsPerFloor: complex?.apartmentsPerFloor || '',
    completionYear: complex?.completionYear || new Date().getFullYear(),
    status: complex?.status || 'active',
    priceRangeMin: complex?.priceRangeMin || 0,
    priceRangeMax: complex?.priceRangeMax || 0,
    amenities: complex?.amenities?.join(', ') || '',
    features: complex?.features?.join(', ') || '',
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const submitData: any = {
      ...formData,
      amenities: formData.amenities.split(',').map((s) => s.trim()).filter(Boolean),
      features: formData.features.split(',').map((s) => s.trim()).filter(Boolean),
    };

    onSubmit(submitData);
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Fixed Header */}
        <div className="px-8 pt-8 pb-4 border-b">
          <h2 className="text-2xl font-bold">{title}</h2>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Ad</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full border rounded px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ad (AZ)</label>
              <input
                type="text"
                value={formData.nameAz}
                onChange={(e) => setFormData({ ...formData, nameAz: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">İnşaatçı</label>
              <input
                type="text"
                value={formData.developerName}
                onChange={(e) => setFormData({ ...formData, developerName: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Şəhər</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Rayon</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ünvan</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Korpus sayı</label>
              <input
                type="number"
                value={formData.totalBuildings}
                onChange={(e) => setFormData({ ...formData, totalBuildings: parseInt(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mənzil sayı</label>
              <input
                type="number"
                value={formData.totalApartments}
                onChange={(e) => setFormData({ ...formData, totalApartments: parseInt(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mərtəbə sayı</label>
              <input
                type="number"
                value={formData.totalFloors}
                onChange={(e) => setFormData({ ...formData, totalFloors: parseInt(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Hər blokda lift sayı</label>
              <input
                type="number"
                value={formData.elevatorsPerBlock}
                onChange={(e) => setFormData({ ...formData, elevatorsPerBlock: parseInt(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Hər mərtəbədə mənzil sayı</label>
              <input
                type="text"
                value={formData.apartmentsPerFloor}
                onChange={(e) => setFormData({ ...formData, apartmentsPerFloor: e.target.value })}
                className="w-full border rounded px-3 py-2"
                placeholder="Məsələn: 4-6"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tamamlanma ili</label>
              <input
                type="number"
                value={formData.completionYear}
                onChange={(e) => setFormData({ ...formData, completionYear: parseInt(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full border rounded px-3 py-2"
              >
                <option value="active">Aktiv</option>
                <option value="inactive">Qeyri-aktiv</option>
                <option value="upcoming">Gələcək</option>
                <option value="completed">Tamamlanmış</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Minimum qiymət</label>
              <input
                type="number"
                value={formData.priceRangeMin}
                onChange={(e) => setFormData({ ...formData, priceRangeMin: parseFloat(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Maksimum qiymət</label>
              <input
                type="number"
                value={formData.priceRangeMax}
                onChange={(e) => setFormData({ ...formData, priceRangeMax: parseFloat(e.target.value) })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Loqo URL</label>
              <input
                type="text"
                value={formData.logoUrl}
                onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Üz şəkil URL</label>
              <input
                type="text"
                value={formData.coverImageUrl}
                onChange={(e) => setFormData({ ...formData, coverImageUrl: e.target.value })}
                className="w-full border rounded px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Təsvir (AZ)</label>
            <textarea
              value={formData.descriptionAz}
              onChange={(e) => setFormData({ ...formData, descriptionAz: e.target.value })}
              className="w-full border rounded px-3 py-2"
              rows={4}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">İmkanlar (vergüllə ayırın)</label>
            <input
              type="text"
              value={formData.amenities}
              onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
              className="w-full border rounded px-3 py-2"
              placeholder="Hovuz, İdman zalı, Təhlükəsizlik"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Xüsusiyyətlər (vergüllə ayırın)</label>
            <input
              type="text"
              value={formData.features}
              onChange={(e) => setFormData({ ...formData, features: e.target.value })}
              className="w-full border rounded px-3 py-2"
              placeholder="Ağıllı ev, Mərkəzi isitmə"
            />
          </div>
        </div>

          {/* Fixed Footer */}
          <div className="px-8 py-4 border-t bg-gray-50 flex justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded hover:bg-gray-100"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Yadda saxla
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
