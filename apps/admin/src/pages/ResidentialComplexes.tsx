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
import { ImageUpload } from '../components/ImageUpload';
import { LanguageTabs, LanguageInputField, Language } from '../components/LanguageTabs';
import { PageHeader, Button, Badge, Card, DataTable, ConfirmModal, Select, EmptyState, Skeleton, type Column, EditIcon, DeleteIcon, PlusIcon } from '../components';

export function ResidentialComplexes() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComplex, setEditingComplex] = useState<ResidentialComplex | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingComplexId, setDeletingComplexId] = useState<string | null>(null);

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
    setDeletingComplexId(id);
    setShowDeleteModal(true);
  }

  async function confirmDelete() {
    if (!deletingComplexId) return;
    try {
      await deleteResidentialComplex(deletingComplexId);
      showToast(t('success.deleted'), 'success');
      setShowDeleteModal(false);
      setDeletingComplexId(null);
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

  const columns: Column<ResidentialComplex>[] = [
    {
      key: 'name',
      label: t('admin.name'),
      render: (_, complex) => (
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
      ),
      sortable: true,
    },
    {
      key: 'city',
      label: t('admin.city'),
      render: (_, complex) => <div className="text-sm text-gray-500">{complex.city}</div>,
    },
    {
      key: 'developer',
      label: t('admin.developer'),
      render: (_, complex) => <div className="text-sm text-gray-500">{complex.developerName || '-'}</div>,
    },
    {
      key: 'completion',
      label: t('admin.completion'),
      render: (_, complex) => <div className="text-sm text-gray-500">{complex.completionYear || '-'}</div>,
    },
    {
      key: 'listings',
      label: t('admin.listings'),
      render: (_, complex) => <div className="text-sm text-gray-500">{complex.listingCount}</div>,
    },
    {
      key: 'status',
      label: t('admin.status'),
      render: (_, complex) => (
        <Select
          value={complex.status}
          onChange={(e) => handleStatusChange(complex.id, e.target.value)}
          options={[
            { value: 'active', label: t('admin.active') },
            { value: 'inactive', label: t('admin.inactive') },
            { value: 'upcoming', label: t('admin.upcoming') },
            { value: 'completed', label: t('admin.completed') },
          ]}
          className="w-32"
        />
      ),
    },
    {
      key: 'featured',
      label: t('admin.premium'),
      render: (_, complex) => (
        <Badge variant={complex.isFeatured ? 'warning' : 'gray'}>
          {complex.isFeatured ? t('admin.featured') : t('admin.notFeatured')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, complex) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => setEditingComplex(complex)}>
            {t('common.edit')}
          </Button>
          <Button variant="ghost" size="sm" icon={<DeleteIcon className="w-4 h-4" />} onClick={() => handleDelete(complex.id)}>
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.residentialComplexes')}
        description={t('admin.manageResidentialComplexes')}
        action={
          <div className="flex gap-4 items-center">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">{t('admin.showInactive')}</span>
            </label>
            <Button icon={<PlusIcon className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
              + {t('admin.newComplex')}
            </Button>
          </div>
        }
      />

      {loading ? (
        <Skeleton variant="table" rows={5} columns={8} />
      ) : complexes.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noComplexesFound')}
          action={
            <Button icon={<PlusIcon className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
              {t('admin.newComplex')}
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={complexes}
          loading={loading}
          filterable={true}
          searchable={true}
          searchPlaceholder={t('common.search')}
          emptyTitle={t('common.noData')}
          emptyDescription={t('admin.noComplexesFound')}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingComplexId(null);
        }}
        onConfirm={confirmDelete}
        type="delete"
        title={t('admin.deleteComplex')}
        message={deletingComplexId ? t('admin.confirmDeleteComplex', { 
          name: complexes.find(c => c.id === deletingComplexId)?.nameAz || complexes.find(c => c.id === deletingComplexId)?.name || 'complex' 
        }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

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

type Language = 'az' | 'ru' | 'en';

function ComplexModal({ complex, onClose, onSubmit, title }: ComplexModalProps) {
  const [formData, setFormData] = useState({
    name: complex?.name || '',
    nameAz: complex?.nameAz || '',
    nameRu: complex?.nameRu || '',
    description: complex?.description || '',
    descriptionAz: complex?.descriptionAz || '',
    descriptionRu: complex?.descriptionRu || '',
    developerName: complex?.developerName || '',
    developerDescription: complex?.developerDescription || '',
    developerDescriptionAz: complex?.developerDescriptionAz || '',
    developerDescriptionRu: complex?.developerDescriptionRu || '',
    logoUrl: complex?.logoUrl || '',
    coverImageUrl: complex?.coverImageUrl || '',
    images: complex?.images || [],
    city: complex?.city || '',
    district: complex?.district || '',
    address: complex?.address || '',
    lat: complex?.lat || 0,
    lng: complex?.lng || 0,
    locationDescription: complex?.locationDescription || '',
    locationDescriptionAz: complex?.locationDescriptionAz || '',
    locationDescriptionRu: complex?.locationDescriptionRu || '',
    totalBuildings: complex?.totalBuildings || 0,
    totalApartments: complex?.totalApartments || 0,
    totalFloors: complex?.totalFloors || '',
    elevatorsPerBlock: complex?.elevatorsPerBlock || 0,
    apartmentsPerFloor: complex?.apartmentsPerFloor || '',
    finishType: complex?.finishType || '',
    completionYear: complex?.completionYear || new Date().getFullYear(),
    status: complex?.status || 'active',
    priceRangeMin: complex?.priceRangeMin || 0,
    priceRangeMax: complex?.priceRangeMax || 0,
    amenities: complex?.amenities?.join(', ') || '',
    features: complex?.features?.join(', ') || '',
    contactPhone: complex?.contactPhone || '',
    contactEmail: complex?.contactEmail || '',
    workingHours: complex?.workingHours || '',
    mainOfficeAddress: complex?.mainOfficeAddress || '',
    salesOfficeAddress: complex?.salesOfficeAddress || '',
    landmarkNearby: complex?.landmarkNearby || '',
    financing: {
      available: complex?.financing?.available || false,
      downPaymentPercent: complex?.financing?.downPaymentPercent || 30,
      durationMonths: complex?.financing?.durationMonths || 48,
      interestRate: complex?.financing?.interestRate || 0,
      description: complex?.financing?.description || '',
    },
    apartmentTypes: complex?.apartmentTypes || [],
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [activeLanguage, setActiveLanguage] = useState<Language>('az');

  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  const languageLabels = {
    az: 'Azərbaycan',
    ru: 'Русский',
    en: 'English',
  };

  const hasContent = (lang: Language, field: 'name' | 'description' | 'developerDescription' | 'locationDescription') => {
    if (field === 'name') {
      if (lang === 'az') return !!formData.nameAz;
      if (lang === 'ru') return !!formData.nameRu;
      if (lang === 'en') return !!formData.name;
    } else if (field === 'description') {
      if (lang === 'az') return !!formData.descriptionAz;
      if (lang === 'ru') return !!formData.descriptionRu;
      if (lang === 'en') return !!formData.description;
    } else if (field === 'developerDescription') {
      if (lang === 'az') return !!formData.developerDescriptionAz;
      if (lang === 'ru') return !!formData.developerDescriptionRu;
      if (lang === 'en') return !!formData.developerDescription;
    } else if (field === 'locationDescription') {
      if (lang === 'az') return !!formData.locationDescriptionAz;
      if (lang === 'ru') return !!formData.locationDescriptionRu;
      if (lang === 'en') return !!formData.locationDescription;
    }
    return false;
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const submitData: any = {
        ...formData,
        amenities: formData.amenities.split(',').map((s) => s.trim()).filter(Boolean),
        features: formData.features.split(',').map((s) => s.trim()).filter(Boolean),
        coverImageUrl: formData.coverImageUrl || (formData.images.length > 0 ? formData.images[0] : ''),
        images: formData.images,
        logoUrl: formData.logoUrl || '',
        totalFloors: typeof formData.totalFloors === 'string' ? formData.totalFloors : formData.totalFloors.toString(),
        apartmentTypes: formData.apartmentTypes.filter((plan) => plan.bedrooms > 0), // Only include plans with valid bedroom count
      };

      await onSubmit(submitData);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col my-8">
        {/* Fixed Header */}
        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-indigo-50">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-600 mt-1">Bütün lazımi məlumatları daxil edin</p>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6 bg-gray-50">
            {/* Basic Information Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('basic')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Əsas məlumat</h3>
                    <p className="text-sm text-gray-500">Ad, status və təmir növü</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('basic') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('basic') && (
                <div className="px-6 pb-6 space-y-5">
                  {/* Language Tabs for Name */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Ad <span className="text-red-500">*</span>
                    </label>

                    {/* Language Tabs */}
                    <div className="flex gap-2 mb-3 border-b border-gray-200">
                      {(['az', 'ru', 'en'] as Language[]).map((lang) => (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setActiveLanguage(lang)}
                          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                            activeLanguage === lang
                              ? 'border-indigo-600 text-indigo-600'
                              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          {languageLabels[lang]}
                          {hasContent(lang, 'name') && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full"></span>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Name Inputs by Language */}
                    {activeLanguage === 'az' && (
                      <input
                        type="text"
                        value={formData.nameAz}
                        onChange={(e) => setFormData({ ...formData, nameAz: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Kompleksin adını daxil edin (Azərbaycan dilində)"
                        required
                      />
                    )}
                    {activeLanguage === 'ru' && (
                      <input
                        type="text"
                        value={formData.nameRu}
                        onChange={(e) => setFormData({ ...formData, nameRu: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Введите название комплекса (на русском)"
                      />
                    )}
                    {activeLanguage === 'en' && (
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Enter complex name (in English)"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        İnşaatçı
                      </label>
                      <input
                        type="text"
                        value={formData.developerName}
                        onChange={(e) => setFormData({ ...formData, developerName: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="İnşaat şirkətinin adı"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Status
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all cursor-pointer"
                      >
                        <option value="active">Aktiv</option>
                        <option value="inactive">Qeyri-aktiv</option>
                        <option value="upcoming">Gələcək</option>
                        <option value="completed">Tamamlanmış</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Təmir növü
                      </label>
                      <select
                        value={formData.finishType}
                        onChange={(e) => setFormData({ ...formData, finishType: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all cursor-pointer"
                      >
                        <option value="">Seçin</option>
                        <option value="raw">Xam</option>
                        <option value="qara_suvaq">Qara suvaq</option>
                        <option value="fully_finished">Tam təmirli</option>
                        <option value="both">Hər ikisi</option>
                      </select>
                    </div>
                  </div>

                  {/* Developer Description with Language Tabs */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">İnşaatçı haqqında</label>
                    <LanguageTabs
                      activeLanguage={activeLanguage}
                      onLanguageChange={setActiveLanguage}
                      hasContent={(lang) => hasContent(lang, 'developerDescription')}
                      accentColor="indigo"
                    />
                    <LanguageInputField
                      label=""
                      activeLanguage={activeLanguage}
                      values={{
                        az: formData.developerDescriptionAz,
                        ru: formData.developerDescriptionRu,
                        en: formData.developerDescription,
                      }}
                      onChange={(lang, value) => {
                        if (lang === 'az') setFormData({ ...formData, developerDescriptionAz: value });
                        if (lang === 'ru') setFormData({ ...formData, developerDescriptionRu: value });
                        if (lang === 'en') setFormData({ ...formData, developerDescription: value });
                      }}
                      type="textarea"
                      rows={4}
                      placeholder={{
                        az: 'Məsələn: "Azərbuild" şirkəti 10 ildən artıqdır ki, tikinti sahəsində fəaliyyət göstərir və beynəlxalq standartlara cavab verən premium klass binalar inşa edir. Biz şəhərin memarlığına uyğun, sakinlər üçün tam rahat və təhlükəsiz yaşayış komplekslərini təqdim edirik.',
                        ru: 'Например: Компания "Azərbuild" более 10 лет работает в строительной сфере и строит здания премиум-класса, отвечающие международным стандартам. Мы предлагаем комфортные и безопасные жилые комплексы для жильцов.',
                        en: 'Example: "Azərbuild" company has been operating in the construction industry for more than 10 years and builds premium-class buildings that meet international standards. We offer completely comfortable and safe residential complexes for residents.',
                      }}
                    />
                    <p className="text-xs text-gray-500 mt-2">İnşaat şirkətinin fəaliyyəti, təcrübəsi və uğurları haqqında məlumat</p>
                  </div>

                  {/* Image Uploads */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-4">Şəkillər</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Loqo</label>
                        <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <ImageUpload
                            label=""
                            value={formData.logoUrl ? [formData.logoUrl] : []}
                            onChange={(urls) => setFormData({ ...formData, logoUrl: urls[0] || '' })}
                            multiple={false}
                          />
                        </div>
                        <p className="text-xs text-gray-500">Kompleksin loqosu</p>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Üz şəkili</label>
                        <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <ImageUpload
                            label=""
                            value={formData.coverImageUrl ? [formData.coverImageUrl] : []}
                            onChange={(urls) => setFormData({ ...formData, coverImageUrl: urls[0] || '' })}
                            multiple={false}
                          />
                        </div>
                        <p className="text-xs text-gray-500">Əsas şəkil</p>
                      </div>
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Qalereya</label>
                        <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <ImageUpload
                            label=""
                            value={formData.images}
                            onChange={(urls) => setFormData({ ...formData, images: urls })}
                            multiple={true}
                            maxImages={30}
                          />
                        </div>
                        <p className="text-xs text-gray-500">Maksimum 30 şəkil</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Location Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('location')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Yerləşmə</h3>
                    <p className="text-sm text-gray-500">Ünvan və koordinatlar</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('location') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('location') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Şəhər</label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="Bakı"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Rayon</label>
                      <input
                        type="text"
                        value={formData.district}
                        onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="Nəsimi"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Ünvan</label>
                      <input
                        type="text"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="Tam ünvanı daxil edin"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Koordinat (Latitude)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.lat}
                        onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="40.4093"
                      />
                      <p className="text-xs text-gray-500 mt-1">Google Maps-dan götürün</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Koordinat (Longitude)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={formData.lng}
                        onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="49.8671"
                      />
                      <p className="text-xs text-gray-500 mt-1">Google Maps-dan götürün</p>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Yaxınlıqdakı oriyentir
                      </label>
                      <input
                        type="text"
                        value={formData.landmarkNearby}
                        onChange={(e) => setFormData({ ...formData, landmarkNearby: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                        placeholder="Məsələn: Heydar Əliyev Mərkəzi yaxınlığında"
                      />
                      <p className="text-xs text-gray-500 mt-1">İstifadəçilərə yerini tapmağa kömək edər</p>
                    </div>
                  </div>

                  {/* Location Description with Language Tabs */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">Yerləşmə haqqında</label>
                    <LanguageTabs
                      activeLanguage={activeLanguage}
                      onLanguageChange={setActiveLanguage}
                      hasContent={(lang) => hasContent(lang, 'locationDescription')}
                      accentColor="green"
                    />
                    <LanguageInputField
                      label=""
                      activeLanguage={activeLanguage}
                      values={{
                        az: formData.locationDescriptionAz,
                        ru: formData.locationDescriptionRu,
                        en: formData.locationDescription,
                      }}
                      onChange={(lang, value) => {
                        if (lang === 'az') setFormData({ ...formData, locationDescriptionAz: value });
                        if (lang === 'ru') setFormData({ ...formData, locationDescriptionRu: value });
                        if (lang === 'en') setFormData({ ...formData, locationDescription: value });
                      }}
                      type="textarea"
                      rows={4}
                      placeholder={{
                        az: 'Məsələn: Premium yaşayış kompleksi Bakının ən prestijli ərazilərindən birində, parklar və yaşıllıq zonası ilə əhatə olunan, inkişaf etmiş infrastruktur sahəsində yerləşir. Ərazidə mağazalar, məktəblər və nəqliyyat dayanacaqları mövcuddur.',
                        ru: 'Например: Премиум жилой комплекс расположен в одном из самых престижных районов Баку, в окружении парков и зеленых зон, в районе с развитой инфраструктурой. В районе есть магазины, школы и транспортные остановки.',
                        en: 'Example: Premium residential complex is located in one of the most prestigious areas of Baku, surrounded by parks and green areas, in an area with developed infrastructure. The area has shops, schools and transport stops.',
                      }}
                    />
                    <p className="text-xs text-gray-500 mt-2">Kompleksin yerləşdiyi ərazi, infrastruktur və ətraf mühit haqqında məlumat</p>
                  </div>
                </div>
              )}
            </div>

            {/* Building Details Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('building')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Bina parametrləri</h3>
                    <p className="text-sm text-gray-500">Korpus, mərtəbə və mənzil məlumatları</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('building') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('building') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Korpus sayı</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.totalBuildings}
                        onChange={(e) => setFormData({ ...formData, totalBuildings: parseInt(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Mənzil sayı</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.totalApartments}
                        onChange={(e) => setFormData({ ...formData, totalApartments: parseInt(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Mərtəbə sayı</label>
                      <input
                        type="text"
                        value={formData.totalFloors}
                        onChange={(e) => setFormData({ ...formData, totalFloors: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder="27-30"
                      />
                      <p className="text-xs text-gray-500 mt-1">Bir rəqəm və ya aralıq (27-30)</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Hər blokda lift sayı</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.elevatorsPerBlock}
                        onChange={(e) => setFormData({ ...formData, elevatorsPerBlock: parseInt(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Hər mərtəbədə mənzil</label>
                      <input
                        type="text"
                        value={formData.apartmentsPerFloor}
                        onChange={(e) => setFormData({ ...formData, apartmentsPerFloor: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder="4-6"
                      />
                      <p className="text-xs text-gray-500 mt-1">Bir rəqəm və ya aralıq (4-6)</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Tamamlanma ili</label>
                      <input
                        type="number"
                        min="2000"
                        max="2100"
                        value={formData.completionYear}
                        onChange={(e) => setFormData({ ...formData, completionYear: parseInt(e.target.value) || new Date().getFullYear() })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                        placeholder={new Date().getFullYear().toString()}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pricing Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('pricing')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Qiymət</h3>
                    <p className="text-sm text-gray-500">Qiymət aralığı</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('pricing') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('pricing') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Minimum qiymət (AZN)</label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={formData.priceRangeMin}
                        onChange={(e) => setFormData({ ...formData, priceRangeMin: parseFloat(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent transition-all"
                        placeholder="50000"
                      />
                      <p className="text-xs text-gray-500 mt-1">Ən aşağı qiymət</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Maksimum qiymət (AZN)</label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={formData.priceRangeMax}
                        onChange={(e) => setFormData({ ...formData, priceRangeMax: parseFloat(e.target.value) || 0 })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent transition-all"
                        placeholder="200000"
                      />
                      <p className="text-xs text-gray-500 mt-1">Ən yüksək qiymət</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Contact Information Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('contact')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Əlaqə məlumatları</h3>
                    <p className="text-sm text-gray-500">Telefon, email və ofis ünvanları</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('contact') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('contact') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Əlaqə telefonu</label>
                      <input
                        type="text"
                        value={formData.contactPhone}
                        onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="+994 XX XXX XX XX"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Əlaqə email</label>
                      <input
                        type="email"
                        value={formData.contactEmail}
                        onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="info@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">İş saatları</label>
                      <input
                        type="text"
                        value={formData.workingHours}
                        onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Bazar ertəsi - Cümə: 10:00 - 19:00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Əsas ofis ünvanı</label>
                      <input
                        type="text"
                        value={formData.mainOfficeAddress}
                        onChange={(e) => setFormData({ ...formData, mainOfficeAddress: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Ofis ünvanı"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Satış ofisi ünvanı</label>
                      <input
                        type="text"
                        value={formData.salesOfficeAddress}
                        onChange={(e) => setFormData({ ...formData, salesOfficeAddress: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                        placeholder="Satış ofisinin ünvanı"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Description Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('description')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-pink-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Təsvir və xüsusiyyətlər</h3>
                    <p className="text-sm text-gray-500">Ətraflı məlumat, imkanlar və xüsusiyyətlər</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('description') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('description') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="space-y-5">
                    {/* Language Tabs for Description */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Təsvir</label>

                      {/* Language Tabs */}
                      <div className="flex gap-2 mb-3 border-b border-gray-200">
                        {(['az', 'ru', 'en'] as Language[]).map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => setActiveLanguage(lang)}
                            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                              activeLanguage === lang
                                ? 'border-pink-600 text-pink-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            }`}
                          >
                            {languageLabels[lang]}
                            {hasContent(lang, 'description') && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full"></span>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Description Textareas by Language */}
                      {activeLanguage === 'az' && (
                        <textarea
                          value={formData.descriptionAz}
                          onChange={(e) => setFormData({ ...formData, descriptionAz: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all resize-y"
                          rows={4}
                          placeholder="Kompleks haqqında ətraflı məlumat (Azərbaycan dilində)"
                        />
                      )}
                      {activeLanguage === 'ru' && (
                        <textarea
                          value={formData.descriptionRu}
                          onChange={(e) => setFormData({ ...formData, descriptionRu: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all resize-y"
                          rows={4}
                          placeholder="Подробная информация о комплексе (на русском)"
                        />
                      )}
                      {activeLanguage === 'en' && (
                        <textarea
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all resize-y"
                          rows={4}
                          placeholder="Detailed information about the complex (in English)"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        İmkanlar
                      </label>
                      <input
                        type="text"
                        value={formData.amenities}
                        onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all"
                        placeholder="Hovuz, İdman zalı, Təhlükəsizlik"
                      />
                      <p className="text-xs text-gray-500 mt-1">Vergüllə ayıraraq daxil edin</p>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Xüsusiyyətlər
                      </label>
                      <input
                        type="text"
                        value={formData.features}
                        onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent transition-all"
                        placeholder="Ağıllı ev, Mərkəzi isitmə"
                      />
                      <p className="text-xs text-gray-500 mt-1">Vergüllə ayıraraq daxil edin</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Financing Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSection('financing')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">Kredit/Finanslaşdırma</h3>
                    <p className="text-sm text-gray-500">Ödəniş planı və kredit şərtləri</p>
                  </div>
                </div>
                <svg
                  className={`w-5 h-5 text-gray-400 transition-transform ${collapsedSections.has('financing') ? '' : 'rotate-180'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {!collapsedSections.has('financing') && (
                <div className="px-6 pb-6 space-y-5">
                  <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                    <input
                      type="checkbox"
                      id="financing-available"
                      checked={formData.financing.available}
                      onChange={(e) => setFormData({
                        ...formData,
                        financing: { ...formData.financing, available: e.target.checked }
                      })}
                      className="w-5 h-5 text-emerald-600 rounded focus:ring-2 focus:ring-emerald-500"
                    />
                    <label htmlFor="financing-available" className="text-sm font-semibold text-gray-700 cursor-pointer">
                      Kredit mövcuddur
                    </label>
                  </div>

                  {formData.financing.available && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">İlkin ödəniş (%)</label>
                        <input
                          type="number"
                          value={formData.financing.downPaymentPercent}
                          onChange={(e) => setFormData({
                            ...formData,
                            financing: { ...formData.financing, downPaymentPercent: parseInt(e.target.value) || 0 }
                          })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          min="0"
                          max="100"
                          placeholder="30"
                        />
                        <p className="text-xs text-gray-500 mt-1">0-100 arasında faiz</p>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Müddət (ay)</label>
                        <input
                          type="number"
                          value={formData.financing.durationMonths}
                          onChange={(e) => setFormData({
                            ...formData,
                            financing: { ...formData.financing, durationMonths: parseInt(e.target.value) || 0 }
                          })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          min="1"
                          placeholder="48"
                        />
                        <p className="text-xs text-gray-500 mt-1">Ay ilə</p>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Faiz dərəcəsi (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.financing.interestRate}
                          onChange={(e) => setFormData({
                            ...formData,
                            financing: { ...formData.financing, interestRate: parseFloat(e.target.value) || 0 }
                          })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          min="0"
                          placeholder="0"
                        />
                        <p className="text-xs text-gray-500 mt-1">İllik faiz dərəcəsi</p>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Təsvir</label>
                        <input
                          type="text"
                          value={formData.financing.description}
                          onChange={(e) => setFormData({
                            ...formData,
                            financing: { ...formData.financing, description: e.target.value }
                          })}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          placeholder="Məsələn: 48 ayadək hissəli ödəniş planı"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Plans Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 flex items-center justify-between border-b border-gray-200 bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-cyan-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Mənzil planları</h3>
                    <p className="text-sm text-gray-500">Müxtəlif tipli mənzillər</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      apartmentTypes: [
                        ...formData.apartmentTypes,
                        { bedrooms: 1, sizeMin: 0, sizeMax: 0, priceMin: 0, priceMax: 0, imageUrl: '', bathrooms: 1, balcony: 0 },
                      ],
                    });
                  }}
                  className="px-4 py-2 bg-cyan-600 text-white rounded-lg text-sm font-medium hover:bg-cyan-700 transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Plan əlavə et
                </button>
              </div>

              <div className="p-6 space-y-4">
                {formData.apartmentTypes.map((plan, index) => (
                  <div key={index} className="border-2 border-gray-200 rounded-xl p-5 bg-gradient-to-br from-gray-50 to-white hover:border-cyan-300 transition-colors">
                    <div className="flex items-center justify-between mb-4">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800">
                        Plan #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const newPlans = formData.apartmentTypes.filter((_, i) => i !== index);
                          setFormData({ ...formData, apartmentTypes: newPlans });
                        }}
                        className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Sil
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Otaq sayı</label>
                        <input
                          type="number"
                          min="1"
                          value={plan.bedrooms}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, bedrooms: parseInt(e.target.value) || 1 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="1"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Min sahə (m²)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={plan.sizeMin || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, sizeMin: parseFloat(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Max sahə (m²)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={plan.sizeMax || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, sizeMax: parseFloat(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Min qiymət (AZN)</label>
                        <input
                          type="number"
                          step="1000"
                          min="0"
                          value={plan.priceMin || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, priceMin: parseFloat(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Max qiymət (AZN)</label>
                        <input
                          type="number"
                          step="1000"
                          min="0"
                          value={plan.priceMax || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, priceMax: parseFloat(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Sanitar qovşaq</label>
                        <input
                          type="number"
                          min="0"
                          value={plan.bathrooms || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, bathrooms: parseInt(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Eyvan</label>
                        <input
                          type="number"
                          min="0"
                          value={plan.balcony || ''}
                          onChange={(e) => {
                            const newPlans = [...formData.apartmentTypes];
                            newPlans[index] = { ...plan, balcony: parseInt(e.target.value) || 0 };
                            setFormData({ ...formData, apartmentTypes: newPlans });
                          }}
                          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
                          placeholder="0"
                        />
                      </div>
                      <div className="md:col-span-2 lg:col-span-1">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Plan şəkili</label>
                        <div className="p-3 bg-white rounded-lg border-2 border-dashed border-gray-300">
                          <ImageUpload
                            label=""
                            value={plan.imageUrl ? [plan.imageUrl] : []}
                            onChange={(urls) => {
                              const newPlans = [...formData.apartmentTypes];
                              newPlans[index] = { ...plan, imageUrl: urls[0] || '' };
                              setFormData({ ...formData, apartmentTypes: newPlans });
                            }}
                            multiple={false}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {formData.apartmentTypes.length === 0 && (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-500 font-medium">Heç bir plan əlavə edilməyib</p>
                    <p className="text-xs text-gray-400 mt-1">Yuxarıdakı "Plan əlavə et" düyməsini klikləyin</p>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Fixed Footer */}
          <div className="px-6 sm:px-8 py-4 border-t border-gray-200 bg-white flex flex-col sm:flex-row justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-6 py-2.5 border-2 border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Ləğv et
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 min-w-[140px]"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Yaddaşa verilir...
                </>
              ) : (
                'Yadda saxla'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
