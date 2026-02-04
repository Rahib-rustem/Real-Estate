import { useState, useEffect, useMemo } from 'react';
import {
  getResidentialComplexes,
  createResidentialComplex,
  updateResidentialComplex,
  deleteResidentialComplex,
  updateComplexStatus,
  getUnlinkedApplications,
  linkApplicationToEntity,
  setEntityStatus,
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
  ResidentialComplex,
  BusinessApplication,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { ImageUpload } from '../../../shared/components/ImageUpload';
import { LanguageTabs, LanguageInputField, Language } from '../../../shared/components/LanguageTabs';
import { PageHeader, Button, Badge, DataTable, ConfirmModal, Select, Modal, Input, Accordion, type AccordionItem, Checkbox, type Column, EditIcon, DeleteIcon, PlusIcon, SaveIcon } from '../../../shared/components';
import { useConfirmModal } from '../../../shared/hooks/useConfirmModal';

export function ResidentialComplexesView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [complexes, setComplexes] = useState<ResidentialComplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComplex, setEditingComplex] = useState<ResidentialComplex | null>(null);
  const [includeInactive, setIncludeInactive] = useState(true);
  const deleteModal = useConfirmModal();
  const [deletingComplexId, setDeletingComplexId] = useState<string | null>(null);

  useEffect(() => {
    loadComplexes();
  }, [includeInactive]);

  async function loadComplexes() {
    try {
      setLoading(true);
      setError(null);
      const data = await getResidentialComplexes(includeInactive);
      setComplexes(data);
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(data: CreateResidentialComplexDto | UpdateResidentialComplexDto) {
    try {
      await createResidentialComplex(data as CreateResidentialComplexDto);
      setShowCreateModal(false);
      showToast(t('success.created'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  }

  async function handleUpdate(id: string, data: UpdateResidentialComplexDto) {
    try {
      await updateResidentialComplex(id, data);
      setEditingComplex(null);
      showToast(t('success.updated'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  }

  async function handleDelete(id: string) {
    setDeletingComplexId(id);
    deleteModal.open();
  }

  async function confirmDelete() {
    if (!deletingComplexId) return;
    try {
      await deleteResidentialComplex(deletingComplexId);
      showToast(t('success.deleted'), 'success');
      deleteModal.close();
      setDeletingComplexId(null);
      await loadComplexes();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await updateComplexStatus(id, status);
      showToast(t('success.updated'), 'success');
      await loadComplexes();
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
    }
  }

  const ENTITY_STATUS_LABELS: Record<string, string> = {
    draft: 'Hazırlanır',
    pending_review: 'İstifadəçi gözləyir',
    active: 'Aktiv',
    inactive: 'Deaktiv',
    suspended: 'Dayandırılıb',
  };

  const ENTITY_STATUS_COLORS: Record<string, 'gray' | 'info' | 'success' | 'warning' | 'error'> = {
    draft: 'gray',
    pending_review: 'info',
    active: 'success',
    inactive: 'warning',
    suspended: 'error',
  };

  const columns: Column<ResidentialComplex>[] = useMemo(() => [
    {
      key: 'name',
      label: t('common.name'),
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
      label: t('common.city'),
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
      label: t('listings.title'),
      render: (_, complex) => <div className="text-sm text-gray-500">{complex.listingCount}</div>,
    },
    {
      key: 'status',
      label: t('common.status'),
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
      key: 'entityStatus',
      label: 'Biznes Status',
      render: (_, complex) => {
        const entityStatus = (complex as any).entityStatus || 'active';
        const hasOwner = !!(complex as any).ownerId;

        if (!hasOwner) {
          return <span className="text-xs text-gray-400">-</span>;
        }

        return (
          <div className="flex flex-col gap-1">
            <Badge variant={ENTITY_STATUS_COLORS[entityStatus] || 'gray'} size="sm">
              {ENTITY_STATUS_LABELS[entityStatus] || entityStatus}
            </Badge>
            {entityStatus === 'draft' && (
              <span className="text-xs text-gray-500">
                Saxladıqda avtomatik dəyişəcək
              </span>
            )}
          </div>
        );
      },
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
  ], [t, handleStatusChange, handleDelete, ENTITY_STATUS_LABELS, ENTITY_STATUS_COLORS]);

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.residentialComplexes')}
        description={t('admin.manageResidentialComplexes')}
      />
      <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
        <Checkbox
          checked={includeInactive}
          onChange={(e) => setIncludeInactive(e.target.checked)}
          label={t('admin.showInactive')}
          className="items-center"
        />
        <Button icon={<PlusIcon className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
          + {t('admin.newComplex')}
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={complexes}
        loading={loading}
        error={error}
        onRetry={loadComplexes}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-residential-complexes"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noComplexesFound')}
        emptyAction={
          <Button icon={<PlusIcon className="w-4 h-4" />} onClick={() => setShowCreateModal(true)}>
            {t('admin.newComplex')}
          </Button>
        }
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
          setDeletingComplexId(null);
        }}
        onConfirm={confirmDelete}
        type="delete"
        title={t('admin.deleteComplex')}
        message={deletingComplexId ? t('admin.confirmDeleteComplex', { 
          name: complexes.find(c => c.id === deletingComplexId)?.nameAz || complexes.find(c => c.id === deletingComplexId)?.name || t('admin.complex') 
        }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />

      {/* Create Modal */}
      {showCreateModal && (
        <ComplexModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          title={t('admin.createComplex')}
        />
      )}

      {/* Edit Modal */}
      {editingComplex && (
        <ComplexModal
          complex={editingComplex}
          onClose={() => setEditingComplex(null)}
          onSubmit={(data) => handleUpdate(editingComplex.id, data as UpdateResidentialComplexDto)}
          title={t('admin.editComplex')}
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
  const { t } = useI18n();
  const { showToast } = useToast();
  const entityStatus = (complex as any)?.entityStatus || 'active';
  const hasOwner = !!(complex as any)?.ownerId;
  const [unlinkedApplications, setUnlinkedApplications] = useState<BusinessApplication[]>([]);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string>('');
  const [linkingApplication, setLinkingApplication] = useState(false);
  const [sendingToOwner, setSendingToOwner] = useState(false);

  // Load unlinked applications for linking (only when editing)
  useEffect(() => {
    if (complex?.id) {
      loadUnlinkedApplications();
    }
  }, [complex?.id]);

  async function loadUnlinkedApplications() {
    try {
      const apps = await getUnlinkedApplications();
      // Filter to only show residential_complex type applications
      setUnlinkedApplications(apps.filter(app => app.serviceType === 'residential_complex'));
    } catch (err) {
      console.error('Error loading unlinked applications:', err);
    }
  }

  async function handleLinkApplication() {
    if (!complex?.id || !selectedApplicationId) return;

    try {
      setLinkingApplication(true);
      await linkApplicationToEntity(selectedApplicationId, complex.id);
      showToast('Müraciət kompleksə bağlandı. Admin məlumatları tamamladıqdan sonra sahibə göndərə bilər.', 'success');
      setSelectedApplicationId('');
      await loadUnlinkedApplications();
    } catch (err: any) {
      showToast(err.message || 'Müraciət bağlana bilmədi', 'error');
    } finally {
      setLinkingApplication(false);
    }
  }

  async function handleSendToOwner() {
    if (!complex?.id) return;
    try {
      setSendingToOwner(true);
      await setEntityStatus('residential_complex', complex.id, 'pending_review');
      showToast('Kompleks sahibinə baxış üçün göndərildi', 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'Status yenilənə bilmədi', 'error');
    } finally {
      setSendingToOwner(false);
    }
  }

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
  const [activeLanguage, setActiveLanguage] = useState<Language>('az');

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

  const handleAddPlan = () => {
    setFormData((prev) => ({
      ...prev,
      apartmentTypes: [
        ...prev.apartmentTypes,
        { bedrooms: 1, sizeMin: 0, sizeMax: 0, priceMin: 0, priceMax: 0, imageUrl: '', bathrooms: 1, balcony: 0 },
      ],
    }));
  };

  const accordionItems = [
    {
      id: 'basic',
      title: t('admin.basicInfoTitle'),
      subtitle: t('admin.basicInfoSubtitle'),
      tone: 'indigo',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              {t('common.name')} <span className="text-red-500">*</span>
            </label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, 'name')}
              accentColor="indigo"
            />
            {activeLanguage === 'az' && (
              <Input
                type="text"
                value={formData.nameAz}
                onChange={(e) => setFormData({ ...formData, nameAz: e.target.value })}
                placeholder="Kompleksin adını daxil edin (Azərbaycan dilində)"
                required
              />
            )}
            {activeLanguage === 'ru' && (
              <Input
                type="text"
                value={formData.nameRu}
                onChange={(e) => setFormData({ ...formData, nameRu: e.target.value })}
                placeholder="Введите название комплекса (на русском)"
              />
            )}
            {activeLanguage === 'en' && (
              <Input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter complex name (in English)"
              />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label={t('admin.developer')}
              type="text"
              value={formData.developerName}
              onChange={(e) => setFormData({ ...formData, developerName: e.target.value })}
              placeholder={t('admin.developerNamePlaceholder')}
            />
            <Select
              label={t('common.status')}
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              options={[
                { value: 'active', label: t('admin.active') },
                { value: 'inactive', label: t('admin.inactive') },
                { value: 'upcoming', label: t('admin.upcoming') },
                { value: 'completed', label: t('admin.completed') },
              ]}
            />
            <Select
              label={t('admin.finishType')}
              value={formData.finishType}
              onChange={(e) => setFormData({ ...formData, finishType: e.target.value })}
              options={[
                { value: '', label: t('common.select') },
                { value: 'raw', label: t('admin.finishTypeRaw') },
                { value: 'qara_suvaq', label: t('admin.finishTypePlaster') },
                { value: 'fully_finished', label: t('admin.finishTypeFinished') },
                { value: 'both', label: t('admin.finishTypeBoth') },
              ]}
            />
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-3">{t('admin.aboutDeveloper')}</label>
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
            <p className="text-xs text-gray-500 mt-2">{t('admin.developerDescriptionHelp')}</p>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-semibold text-gray-700 mb-4">{t('common.images')}</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">{t('admin.logo')}</label>
                <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <ImageUpload
                    label=""
                    value={formData.logoUrl ? [formData.logoUrl] : []}
                    onChange={(urls) => setFormData({ ...formData, logoUrl: urls[0] || '' })}
                    multiple={false}
                  />
                </div>
                <p className="text-xs text-gray-500">{t('admin.logoHelp')}</p>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">{t('admin.coverImage')}</label>
                <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <ImageUpload
                    label=""
                    value={formData.coverImageUrl ? [formData.coverImageUrl] : []}
                    onChange={(urls) => setFormData({ ...formData, coverImageUrl: urls[0] || '' })}
                    multiple={false}
                  />
                </div>
                <p className="text-xs text-gray-500">{t('admin.coverImageHelp')}</p>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-600">{t('admin.gallery')}</label>
                <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <ImageUpload
                    label=""
                    value={formData.images}
                    onChange={(urls) => setFormData({ ...formData, images: urls })}
                    multiple={true}
                    maxImages={30}
                  />
                </div>
                <p className="text-xs text-gray-500">{t('admin.galleryMax', { count: 30 })}</p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    // Business Application Linking (only show when editing an existing complex)
    ...(complex?.id ? [{
      id: 'linking',
      title: 'Biznes müraciəti',
      subtitle: 'İstifadəçinin biznes müraciətini bu kompleksə bağlayın',
      tone: 'orange',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
      content: (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            İstifadəçi biznes müraciəti göndərdikdən sonra, admin onu yaratdığı kompleksə bağlayır.
            Bağlandıqdan sonra istifadəçi kompleks səhifəsini nəzərdən keçirib dərc edə bilər.
          </p>

          {unlinkedApplications.length > 0 ? (
            <div className="space-y-3">
              <Select
                label="Bağlanacaq müraciət"
                value={selectedApplicationId}
                onChange={(e) => setSelectedApplicationId(e.target.value)}
                options={[
                  { value: '', label: 'Müraciət seçin...' },
                  ...unlinkedApplications.map(app => ({
                    value: app.id,
                    label: `${app.companyName} - ${app.name} (${app.mobileNumber})`,
                  })),
                ]}
              />
              {selectedApplicationId && (
                <Button
                  variant="primary"
                  onClick={handleLinkApplication}
                  disabled={linkingApplication}
                  isLoading={linkingApplication}
                >
                  Müraciəti bağla
                </Button>
              )}
            </div>
          ) : (
            <div className="p-4 bg-gray-50 rounded-lg text-center">
              <p className="text-sm text-gray-500">
                Bağlanacaq yaşayış kompleksi müraciəti yoxdur.
              </p>
            </div>
          )}
        </div>
      ),
    }] : []),
    {
      id: 'location',
      title: t('admin.locationTitle'),
      subtitle: t('admin.locationSubtitle'),
      tone: 'green',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label={t('common.city')}
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              placeholder={t('admin.cityPlaceholder')}
            />
            <Input
              label={t('common.district')}
              type="text"
              value={formData.district}
              onChange={(e) => setFormData({ ...formData, district: e.target.value })}
              placeholder={t('admin.districtPlaceholder')}
            />
            <div className="md:col-span-2">
              <Input
                label={t('common.address')}
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder={t('admin.addressPlaceholder')}
              />
            </div>
            <Input
              label={t('admin.latitude')}
              type="number"
              step="any"
              value={formData.lat}
              onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
              placeholder="40.4093"
              helperText={t('admin.coordinatesHelp')}
            />
            <Input
              label={t('admin.longitude')}
              type="number"
              step="any"
              value={formData.lng}
              onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
              placeholder="49.8671"
              helperText={t('admin.coordinatesHelp')}
            />
            <div className="md:col-span-2">
              <Input
                label={t('admin.nearbyLandmark')}
                type="text"
                value={formData.landmarkNearby}
                onChange={(e) => setFormData({ ...formData, landmarkNearby: e.target.value })}
                placeholder={t('admin.nearbyLandmarkPlaceholder')}
                helperText={t('admin.nearbyLandmarkHelp')}
              />
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-3">{t('admin.aboutLocation')}</label>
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
            <p className="text-xs text-gray-500 mt-2">{t('admin.locationDescriptionHelp')}</p>
          </div>
        </div>
      ),
    },
    {
      id: 'building',
      title: t('admin.buildingParamsTitle'),
      subtitle: t('admin.buildingParamsSubtitle'),
      tone: 'purple',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <Input
            label={t('admin.totalBuildings')}
            type="number"
            min="0"
            value={formData.totalBuildings}
            onChange={(e) => setFormData({ ...formData, totalBuildings: parseInt(e.target.value) || 0 })}
            placeholder="0"
          />
          <Input
            label={t('admin.totalApartments')}
            type="number"
            min="0"
            value={formData.totalApartments}
            onChange={(e) => setFormData({ ...formData, totalApartments: parseInt(e.target.value) || 0 })}
            placeholder="0"
          />
          <Input
            label={t('admin.totalFloors')}
            type="text"
            value={formData.totalFloors}
            onChange={(e) => setFormData({ ...formData, totalFloors: e.target.value })}
            placeholder="27-30"
            helperText={t('admin.rangeHelper', { example: '27-30' })}
          />
          <Input
            label={t('admin.elevatorsPerBlock')}
            type="number"
            min="0"
            value={formData.elevatorsPerBlock}
            onChange={(e) => setFormData({ ...formData, elevatorsPerBlock: parseInt(e.target.value) || 0 })}
            placeholder="0"
          />
          <Input
            label={t('admin.apartmentsPerFloor')}
            type="text"
            value={formData.apartmentsPerFloor}
            onChange={(e) => setFormData({ ...formData, apartmentsPerFloor: e.target.value })}
            placeholder="4-6"
            helperText={t('admin.rangeHelper', { example: '4-6' })}
          />
          <Input
            label={t('admin.completionYear')}
            type="number"
            min="2000"
            max="2100"
            value={formData.completionYear}
            onChange={(e) => setFormData({ ...formData, completionYear: parseInt(e.target.value) || new Date().getFullYear() })}
            placeholder={new Date().getFullYear().toString()}
          />
        </div>
      ),
    },
    {
      id: 'pricing',
      title: t('admin.pricingTitle'),
      subtitle: t('admin.pricingSubtitle'),
      tone: 'yellow',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t('admin.priceMin')}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMin}
            onChange={(e) => setFormData({ ...formData, priceRangeMin: parseFloat(e.target.value) || 0 })}
            placeholder="50000"
            helperText={t('admin.priceMinHelp')}
          />
          <Input
            label={t('admin.priceMax')}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMax}
            onChange={(e) => setFormData({ ...formData, priceRangeMax: parseFloat(e.target.value) || 0 })}
            placeholder="200000"
            helperText={t('admin.priceMaxHelp')}
          />
        </div>
      ),
    },
    {
      id: 'contact',
      title: t('admin.contactTitle'),
      subtitle: t('admin.contactSubtitle'),
      tone: 'indigo',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t('admin.contactPhone')}
            type="text"
            value={formData.contactPhone}
            onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
            placeholder={t('admin.contactPhonePlaceholder')}
          />
          <Input
            label={t('common.email')}
            type="email"
            value={formData.contactEmail}
            onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
            placeholder={t('admin.contactEmailPlaceholder')}
          />
          <Input
            label={t('admin.workingHours')}
            type="text"
            value={formData.workingHours}
            onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
            placeholder={t('admin.workingHoursPlaceholder')}
          />
          <Input
            label={t('admin.mainOfficeAddress')}
            type="text"
            value={formData.mainOfficeAddress}
            onChange={(e) => setFormData({ ...formData, mainOfficeAddress: e.target.value })}
            placeholder={t('admin.mainOfficeAddressPlaceholder')}
          />
          <div className="md:col-span-2">
            <Input
              label={t('admin.salesOfficeAddress')}
              type="text"
              value={formData.salesOfficeAddress}
              onChange={(e) => setFormData({ ...formData, salesOfficeAddress: e.target.value })}
              placeholder={t('admin.salesOfficeAddressPlaceholder')}
            />
          </div>
        </div>
      ),
    },
    {
      id: 'description',
      title: t('admin.descriptionTitle'),
      subtitle: t('admin.descriptionSubtitle'),
      tone: 'pink',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">{t('common.description')}</label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, 'description')}
              accentColor="pink"
            />
            {activeLanguage === 'az' && (
              <Input
                type="textarea"
                rows={4}
                value={formData.descriptionAz}
                onChange={(e) => setFormData({ ...formData, descriptionAz: e.target.value })}
                placeholder="Kompleks haqqında ətraflı məlumat (Azərbaycan dilində)"
              />
            )}
            {activeLanguage === 'ru' && (
              <Input
                type="textarea"
                rows={4}
                value={formData.descriptionRu}
                onChange={(e) => setFormData({ ...formData, descriptionRu: e.target.value })}
                placeholder="Подробная информация о комплексе (на русском)"
              />
            )}
            {activeLanguage === 'en' && (
              <Input
                type="textarea"
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Detailed information about the complex (in English)"
              />
            )}
          </div>

          <Input
            label={t('admin.amenities')}
            type="text"
            value={formData.amenities}
            onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
            placeholder={t('admin.amenitiesPlaceholder')}
            helperText={t('admin.commaSeparatedHelper')}
          />
          <Input
            label={t('admin.features')}
            type="text"
            value={formData.features}
            onChange={(e) => setFormData({ ...formData, features: e.target.value })}
            placeholder={t('admin.featuresPlaceholder')}
            helperText={t('admin.commaSeparatedHelper')}
          />
        </div>
      ),
    },
    {
      id: 'financing',
      title: t('admin.financingTitle'),
      subtitle: t('admin.financingSubtitle'),
      tone: 'emerald',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <Checkbox
              checked={formData.financing.available}
              onChange={(e) => setFormData({
                ...formData,
                financing: { ...formData.financing, available: e.target.checked },
              })}
              label={t('admin.financingAvailable')}
              className="items-center"
            />
          </div>

          {formData.financing.available && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <Input
                label={t('admin.downPaymentPercent')}
                type="number"
                value={formData.financing.downPaymentPercent}
                onChange={(e) => setFormData({
                  ...formData,
                  financing: { ...formData.financing, downPaymentPercent: parseInt(e.target.value) || 0 },
                })}
                min="0"
                max="100"
                placeholder="30"
                helperText={t('admin.percentRangeHelper')}
              />
              <Input
                label={t('admin.durationMonths')}
                type="number"
                value={formData.financing.durationMonths}
                onChange={(e) => setFormData({
                  ...formData,
                  financing: { ...formData.financing, durationMonths: parseInt(e.target.value) || 0 },
                })}
                min="1"
                placeholder="48"
                helperText={t('admin.durationMonthsHelp')}
              />
              <Input
                label={t('admin.interestRate')}
                type="number"
                step="0.1"
                value={formData.financing.interestRate}
                onChange={(e) => setFormData({
                  ...formData,
                  financing: { ...formData.financing, interestRate: parseFloat(e.target.value) || 0 },
                })}
                min="0"
                placeholder="0"
                helperText={t('admin.interestRateHelp')}
              />
              <Input
                label={t('common.description')}
                type="text"
                value={formData.financing.description}
                onChange={(e) => setFormData({
                  ...formData,
                  financing: { ...formData.financing, description: e.target.value },
                })}
                placeholder={t('admin.financingDescriptionPlaceholder')}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      id: 'plans',
      title: t('admin.plansTitle'),
      subtitle: t('admin.plansSubtitle'),
      tone: 'cyan',
      collapsible: false,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
        </svg>
      ),
      headerAction: (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={handleAddPlan}
        >
          Plan əlavə et
        </Button>
      ),
      content: (
        <div className="space-y-4">
          {formData.apartmentTypes.map((plan, index) => (
            <div
              key={index}
              className="border-2 border-gray-200 rounded-xl p-5 bg-gradient-to-br from-gray-50 to-white hover:border-cyan-300 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <Badge variant="info" size="sm">
                  Plan #{index + 1}
                </Badge>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  icon={<DeleteIcon className="w-4 h-4" />}
                  onClick={() => {
                    const newPlans = formData.apartmentTypes.filter((_, i) => i !== index);
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                >
                  Sil
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  label="Otaq sayı"
                  type="number"
                  min="1"
                  value={plan.bedrooms}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, bedrooms: parseInt(e.target.value) || 1 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="1"
                  required
                />
                <Input
                  label="Min sahə (m²)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={plan.sizeMin || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, sizeMin: parseFloat(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="0"
                />
                <Input
                  label="Max sahə (m²)"
                  type="number"
                  step="0.01"
                  min="0"
                  value={plan.sizeMax || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, sizeMax: parseFloat(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="0"
                />
                <Input
                  label="Min qiymət (AZN)"
                  type="number"
                  step="1000"
                  min="0"
                  value={plan.priceMin || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, priceMin: parseFloat(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="0"
                />
                <Input
                  label="Max qiymət (AZN)"
                  type="number"
                  step="1000"
                  min="0"
                  value={plan.priceMax || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, priceMax: parseFloat(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="0"
                />
                <Input
                  label="Sanitar qovşaq"
                  type="number"
                  min="0"
                  value={plan.bathrooms || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, bathrooms: parseInt(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="1"
                />
                <Input
                  label="Eyvan"
                  type="number"
                  min="0"
                  value={plan.balcony || ''}
                  onChange={(e) => {
                    const newPlans = [...formData.apartmentTypes];
                    newPlans[index] = { ...plan, balcony: parseInt(e.target.value) || 0 };
                    setFormData({ ...formData, apartmentTypes: newPlans });
                  }}
                  placeholder="0"
                />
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
      ),
    },
  ];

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
    <Modal
      isOpen={true}
      onClose={onClose}
      title={title}
      size="xl"
    >
      <div className="space-y-1 mb-4">
        <p className="text-sm text-gray-600">Bütün lazımi məlumatları daxil edin</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col">
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
          <Accordion
            items={accordionItems as AccordionItem[]}
            defaultExpandedIds={accordionItems.map((item) => item.id)}
          />
        </div>

        {/* Fixed Footer */}
        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200 mt-6">
          {complex?.id && hasOwner && entityStatus === 'draft' && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleSendToOwner}
              disabled={isSubmitting || sendingToOwner}
              isLoading={sendingToOwner}
            >
              Sahibə göndər (Baxış üçün)
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Ləğv et
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            icon={<SaveIcon className="w-4 h-4" />}
          >
            Yadda saxla
          </Button>
        </div>
        </form>
    </Modal>
  );
}
