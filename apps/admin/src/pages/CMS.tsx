import { useState, useEffect } from 'react';
import {
  getAllCMSPages,
  createCMSPage,
  updateCMSPage,
  deleteCMSPage,
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  getAllEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  deleteEmailTemplate,
  getAllSMSTemplates,
  createSMSTemplate,
  updateSMSTemplate,
  deleteSMSTemplate,
  CMSPage,
  Banner,
  EmailTemplate,
  SMSTemplate,
} from '../lib/api';
import { LanguageTabs, LanguageInputField, Language } from '../components/LanguageTabs';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Badge, Card, DataTable, ConfirmModal, Select, EmptyState, Skeleton, Modal, Input, type Column, EditIcon, DeleteIcon, PlusIcon } from '../components';

type TabType = 'pages' | 'banners' | 'email' | 'sms';

export function CMS() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('pages');

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title={t('admin.cmsManagement')}
        description={t('admin.cmsDescription')}
      />

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('pages')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'pages'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.pages')}
          </button>
          <button
            onClick={() => setActiveTab('banners')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'banners'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.banners')}
          </button>
          <button
            onClick={() => setActiveTab('email')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'email'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.emailTemplates')}
          </button>
          <button
            onClick={() => setActiveTab('sms')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'sms'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.smsTemplates')}
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'pages' && <PagesManagement />}
      {activeTab === 'banners' && <BannersManagement />}
      {activeTab === 'email' && <EmailTemplatesManagement />}
      {activeTab === 'sms' && <SMSTemplatesManagement />}
    </div>
  );
}

// Pages Management Tab
function PagesManagement() {
  const { t } = useI18n();
  const [pages, setPages] = useState<CMSPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPage, setEditingPage] = useState<CMSPage | null>(null);

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      setLoading(true);
      const response = await getAllCMSPages({ limit: 100 });
      setPages(response.data);
    } catch (error) {
      console.error('Error fetching pages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
      if (!confirm(t('admin.confirmDeletePage'))) return;
    try {
      await deleteCMSPage(id);
      fetchPages();
    } catch (error) {
      console.error('Error deleting page:', error);
        alert(t('admin.failedToDeletePage'));
    }
  };

  const columns: Column<CMSPage>[] = [
    {
      key: 'slug',
      label: t('admin.slug'),
      render: (_, page) => <div className="text-sm font-mono text-gray-900">{page.slug}</div>,
      sortable: true,
    },
    {
      key: 'title',
      label: t('admin.title'),
      render: (_, page) => <div className="text-sm text-gray-900">{page.titleAz || page.title}</div>,
      sortable: true,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (_, page) => (
        <Badge variant={page.isPublished ? 'success' : 'gray'}>
          {page.isPublished ? t('admin.published') : t('admin.draft')}
        </Badge>
      ),
    },
    {
      key: 'views',
      label: t('admin.views'),
      render: (_, page) => <div className="text-sm text-gray-500">{page.viewCount || 0}</div>,
    },
    {
      key: 'actions',
      label: t('common.actions'),
      render: (_, page) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => {
            setEditingPage(page);
            setShowModal(true);
          }}>
            {t('common.edit')}
          </Button>
          <Button variant="ghost" size="sm" icon={<DeleteIcon className="w-4 h-4" />} onClick={() => handleDelete(page.id)}>
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => {
            setEditingPage(null);
            setShowModal(true);
          }}
        >
          {t('admin.createPage')}
        </Button>
      </div>

      {loading ? (
        <Skeleton variant="table" rows={5} columns={5} />
      ) : pages.length === 0 ? (
        <EmptyState
          title={t('admin.noPagesFound')}
          description={t('admin.createFirstPage')}
          action={
            <Button onClick={() => {
              setEditingPage(null);
                        setShowModal(true);
            }}>
              {t('admin.createPage')}
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={pages}
          loading={loading}
          filterable={true}
          searchable={true}
          searchPlaceholder={t('common.search')}
          emptyTitle={t('admin.noPagesFound')}
          emptyDescription={t('admin.createFirstPage')}
        />
      )}

      {showModal && (
        <PageModal
          page={editingPage}
          onClose={() => {
            setShowModal(false);
            setEditingPage(null);
          }}
          onSuccess={() => {
            fetchPages();
            setShowModal(false);
            setEditingPage(null);
          }}
        />
      )}
    </div>
  );
}

function PageModal({
  page,
  onClose,
  onSuccess,
}: {
  page: CMSPage | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    slug: page?.slug || '',
    titleAz: page?.titleAz || '',
    titleEn: page?.titleEn || '',
    titleRu: page?.titleRu || '',
    contentAz: page?.contentAz || '',
    contentEn: page?.contentEn || '',
    contentRu: page?.contentRu || '',
    status: page?.status || 'draft',
  });
  const [loading, setLoading] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState<Language>('az');

  const hasContent = (lang: Language, field: 'title' | 'content') => {
    if (field === 'title') {
      if (lang === 'az') return !!formData.titleAz;
      if (lang === 'ru') return !!formData.titleRu;
      if (lang === 'en') return !!formData.titleEn;
    } else if (field === 'content') {
      if (lang === 'az') return !!formData.contentAz;
      if (lang === 'ru') return !!formData.contentRu;
      if (lang === 'en') return !!formData.contentEn;
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (page) {
        await updateCMSPage(page.id, formData);
      } else {
        await createCMSPage(formData);
      }
      onSuccess();
    } catch (error) {
      console.error('Error saving page:', error);
      alert('Failed to save page');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-indigo-50">
            <h3 className="text-2xl font-bold text-gray-900">{page ? t('admin.editPage') : t('admin.createPage')}</h3>
            <p className="text-sm text-gray-600 mt-1">Səhifə məlumatlarını daxil edin</p>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Slug</label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="about-us"
              />
              <p className="text-xs text-gray-500 mt-1">URL-də istifadə olunacaq unikal identifikator</p>
            </div>

            {/* Title with Language Tabs */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Başlıq <span className="text-red-500">*</span>
              </label>
              <LanguageTabs
                activeLanguage={activeLanguage}
                onLanguageChange={setActiveLanguage}
                hasContent={(lang) => hasContent(lang, 'title')}
                accentColor="blue"
              />
              <LanguageInputField
                label=""
                activeLanguage={activeLanguage}
                values={{
                  az: formData.titleAz,
                  ru: formData.titleRu,
                  en: formData.titleEn,
                }}
                onChange={(lang, value) => {
                  if (lang === 'az') setFormData({ ...formData, titleAz: value });
                  if (lang === 'ru') setFormData({ ...formData, titleRu: value });
                  if (lang === 'en') setFormData({ ...formData, titleEn: value });
                }}
                required={activeLanguage === 'az'}
                placeholder={{
                  az: 'Səhifə başlığı (Azərbaycan dilində)',
                  ru: 'Заголовок страницы (на русском)',
                  en: 'Page title (in English)',
                }}
              />
            </div>

            {/* Content with Language Tabs */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Məzmun <span className="text-red-500">*</span>
              </label>
              <LanguageTabs
                activeLanguage={activeLanguage}
                onLanguageChange={setActiveLanguage}
                hasContent={(lang) => hasContent(lang, 'content')}
                accentColor="indigo"
              />
              <LanguageInputField
                label=""
                activeLanguage={activeLanguage}
                values={{
                  az: formData.contentAz,
                  ru: formData.contentRu,
                  en: formData.contentEn,
                }}
                onChange={(lang, value) => {
                  if (lang === 'az') setFormData({ ...formData, contentAz: value });
                  if (lang === 'ru') setFormData({ ...formData, contentRu: value });
                  if (lang === 'en') setFormData({ ...formData, contentEn: value });
                }}
                required={activeLanguage === 'az'}
                type="textarea"
                rows={10}
                placeholder={{
                  az: 'Səhifə məzmunu (Azərbaycan dilində)',
                  ru: 'Содержание страницы (на русском)',
                  en: 'Page content (in English)',
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all cursor-pointer"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-2.5 border-2 border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Banners Management
function BannersManagement() {
  const { t } = useI18n();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const response = await getAllBanners({ limit: 100 });
      setBanners(response.data);
    } catch (error) {
      console.error('Error fetching banners:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingBanner) return;
    try {
      await deleteBanner(deletingBanner.id);
      fetchBanners();
      setShowDeleteModal(false);
      setDeletingBanner(null);
    } catch (error) {
      console.error('Error deleting banner:', error);
    }
  };

  const columns: Column<Banner>[] = [
    {
      key: 'titleAz',
      label: t('admin.title'),
      render: (_, banner) => <div className="text-sm font-medium text-gray-900">{banner.titleAz}</div>,
      sortable: true,
    },
    {
      key: 'position',
      label: t('admin.position'),
      render: (_, banner) => <div className="text-sm text-gray-600">{banner.position}</div>,
      sortable: true,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (_, banner) => (
        <Badge variant={banner.status === 'active' ? 'success' : 'gray'}>
          {banner.status === 'active' ? t('admin.active') : t('admin.inactive')}
        </Badge>
      ),
      sortable: true,
    },
    {
      key: 'stats',
      label: t('admin.statistics'),
      render: (_, banner) => (
        <div className="text-sm text-gray-600">
          {banner.clicks || 0} {t('admin.clicks')} / {banner.impressions || 0} {t('admin.impressions')}
        </div>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_, banner) => (
        <div className="flex gap-2 justify-end">
          <Button
            variant="ghost"
            size="sm"
            icon={<EditIcon className="w-4 h-4" />}
            onClick={() => {
              setEditingBanner(banner);
              setShowModal(true);
            }}
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<DeleteIcon className="w-4 h-4" />}
            onClick={() => {
              setDeletingBanner(banner);
              setShowDeleteModal(true);
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card padding="md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">{t('admin.banners')}</h2>
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => {
            setEditingBanner(null);
            setShowModal(true);
          }}
        >
          {t('admin.createBanner')}
        </Button>
      </div>

      {loading ? (
        <Skeleton variant="table" rows={5} columns={5} />
      ) : banners.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noBannersFound')}
        />
      ) : (
        <DataTable
          columns={columns}
          data={banners}
          loading={loading}
          filterable={true}
          searchable={true}
          searchPlaceholder={t('common.search')}
        />
      )}

      {showModal && (
        <BannerModal
          banner={editingBanner}
          onClose={() => {
            setShowModal(false);
            setEditingBanner(null);
          }}
          onSuccess={() => {
            fetchBanners();
            setShowModal(false);
            setEditingBanner(null);
          }}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingBanner(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('admin.deleteBanner')}
        message={deletingBanner ? t('admin.confirmDeleteBanner', { name: deletingBanner.titleAz }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />
    </Card>
  );
}

function BannerModal({ banner, onClose, onSuccess }: { banner: Banner | null; onClose: () => void; onSuccess: () => void }) {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    titleAz: banner?.titleAz || '',
    imageUrl: banner?.imageUrl || '',
    linkUrl: banner?.linkUrl || '',
    position: banner?.position || 'homepage-hero',
    status: banner?.status || 'active',
    priority: banner?.priority || 0,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      banner ? await updateBanner(banner.id, formData) : await createBanner(formData);
      onSuccess();
    } catch (error) {
      console.error('Error saving banner:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={banner ? t('admin.editBanner') : t('admin.createBanner')}
      size="md"
      footer={
        <div className="flex justify-end space-x-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`${t('admin.title')} (AZ) *`}
          type="text"
          value={formData.titleAz}
          onChange={(e) => setFormData({ ...formData, titleAz: e.target.value })}
          required
          placeholder={t('admin.bannerTitlePlaceholder')}
        />
        <Input
          label={`${t('admin.imageUrl')} *`}
          type="url"
          value={formData.imageUrl}
          onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
          required
          placeholder="https://example.com/image.jpg"
        />
        <Input
          label={t('admin.linkUrl')}
          type="url"
          value={formData.linkUrl}
          onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
          placeholder="https://example.com"
        />
        <Input
          label={`${t('admin.position')} *`}
          type="text"
          value={formData.position}
          onChange={(e) => setFormData({ ...formData, position: e.target.value })}
          required
          placeholder="homepage-hero"
        />
        <Select
          label={t('common.status')}
          value={formData.status}
          onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
          options={[
            { value: 'active', label: t('admin.active') },
            { value: 'inactive', label: t('admin.inactive') },
          ]}
        />
        <Input
          label={t('admin.priority')}
          type="number"
          value={formData.priority.toString()}
          onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
          placeholder="0"
        />
      </form>
    </Modal>
  );
}

// Email Templates Management
function EmailTemplatesManagement() {
  const { t } = useI18n();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState<EmailTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await getAllEmailTemplates({ limit: 100 });
      setTemplates(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTemplate) return;
    try {
      await deleteEmailTemplate(deletingTemplate.id);
      fetchTemplates();
      setShowDeleteModal(false);
      setDeletingTemplate(null);
    } catch (error) {
      console.error('Error deleting template:', error);
    }
  };

  const columns: Column<EmailTemplate>[] = [
    {
      key: 'name',
      label: t('common.name'),
      render: (_, template) => <div className="text-sm font-medium text-gray-900">{template.name}</div>,
      sortable: true,
    },
    {
      key: 'type',
      label: t('admin.type'),
      render: (_, template) => <div className="text-sm text-gray-600">{template.type}</div>,
      sortable: true,
    },
    {
      key: 'subject',
      label: t('admin.subject'),
      render: (_, template) => <div className="text-sm text-gray-600">{template.subject}</div>,
      sortable: true,
    },
    {
      key: 'usageCount',
      label: t('admin.usageCount'),
      render: (_, template) => <div className="text-sm text-gray-600">{template.usageCount || 0}</div>,
      sortable: true,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (_, template) => (
        <Badge variant={template.isActive ? 'success' : 'gray'}>
          {template.isActive ? t('admin.active') : t('admin.inactive')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_, template) => (
        <div className="flex gap-2 justify-end">
          <Button
            variant="ghost"
            size="sm"
            icon={<EditIcon className="w-4 h-4" />}
            onClick={() => {
              setEditingTemplate(template);
              setShowModal(true);
            }}
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<DeleteIcon className="w-4 h-4" />}
            onClick={() => {
              setDeletingTemplate(template);
              setShowDeleteModal(true);
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card padding="md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">{t('admin.emailTemplates')}</h2>
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => {
            setEditingTemplate(null);
            setShowModal(true);
          }}
        >
          {t('admin.createTemplate')}
        </Button>
        </div>

      {loading ? (
        <Skeleton variant="table" rows={5} columns={6} />
      ) : templates.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noEmailTemplatesFound')}
        />
      ) : (
        <DataTable
          columns={columns}
          data={templates}
          loading={loading}
          filterable={true}
          searchable={true}
          searchPlaceholder={t('common.search')}
        />
      )}

      {showModal && (
        <EmailTemplateModal
          template={editingTemplate}
          onClose={() => {
            setShowModal(false);
            setEditingTemplate(null);
          }}
          onSuccess={() => {
            fetchTemplates();
            setShowModal(false);
            setEditingTemplate(null);
          }}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingTemplate(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('admin.deleteEmailTemplate')}
        message={deletingTemplate ? t('admin.confirmDeleteEmailTemplate', { name: deletingTemplate.name }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />
    </Card>
  );
}

function EmailTemplateModal({ template, onClose, onSuccess }: { template: EmailTemplate | null; onClose: () => void; onSuccess: () => void }) {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    name: template?.name || '',
    type: template?.type || 'notification',
    subject: template?.subject || '',
    htmlContent: template?.htmlContent || '',
    isActive: template?.isActive ?? true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      template ? await updateEmailTemplate(template.id, formData) : await createEmailTemplate(formData);
      onSuccess();
    } catch (error) {
      console.error('Error saving template:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={template ? t('admin.editEmailTemplate') : t('admin.createEmailTemplate')}
      size="lg"
      footer={
        <div className="flex justify-end space-x-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`${t('common.name')} *`}
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          placeholder={t('admin.templateNamePlaceholder')}
        />
        <Input
          label={`${t('admin.type')} *`}
          type="text"
          value={formData.type}
          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
          required
          placeholder="notification"
        />
        <Input
          label={`${t('admin.subject')} *`}
          type="text"
          value={formData.subject}
          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
          required
          placeholder={t('admin.emailSubjectPlaceholder')}
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin.htmlContent')} *
        </label>
          <textarea
            value={formData.htmlContent}
            onChange={(e) => setFormData({ ...formData, htmlContent: e.target.value })}
            required
            rows={10}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder={t('admin.htmlContentPlaceholder')}
          />
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="isActive"
            checked={formData.isActive}
            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
            {t('admin.active')}
          </label>
    </div>
      </form>
    </Modal>
  );
}

// SMS Templates Management
function SMSTemplatesManagement() {
  const { t } = useI18n();
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingTemplate, setDeletingTemplate] = useState<SMSTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<SMSTemplate | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await getAllSMSTemplates({ limit: 100 });
      setTemplates(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTemplate) return;
    try {
      await deleteSMSTemplate(deletingTemplate.id);
      fetchTemplates();
      setShowDeleteModal(false);
      setDeletingTemplate(null);
    } catch (error) {
      console.error('Error deleting template:', error);
    }
  };

  const columns: Column<SMSTemplate>[] = [
    {
      key: 'name',
      label: t('common.name'),
      render: (_, template) => <div className="text-sm font-medium text-gray-900">{template.name}</div>,
      sortable: true,
    },
    {
      key: 'type',
      label: t('admin.type'),
      render: (_, template) => <div className="text-sm text-gray-600">{template.type}</div>,
      sortable: true,
    },
    {
      key: 'message',
      label: t('admin.messagePreview'),
      render: (_, template) => (
        <div className="text-sm text-gray-600 truncate max-w-xs" title={template.message}>
          {template.message}
        </div>
      ),
    },
    {
      key: 'usageCount',
      label: t('admin.usageCount'),
      render: (_, template) => <div className="text-sm text-gray-600">{template.usageCount || 0}</div>,
      sortable: true,
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (_, template) => (
        <Badge variant={template.isActive ? 'success' : 'gray'}>
          {template.isActive ? t('admin.active') : t('admin.inactive')}
        </Badge>
      ),
    },
    {
      key: 'actions',
      label: t('common.actions'),
      align: 'right',
      render: (_, template) => (
        <div className="flex gap-2 justify-end">
          <Button
            variant="ghost"
            size="sm"
            icon={<EditIcon className="w-4 h-4" />}
            onClick={() => {
              setEditingTemplate(template);
              setShowModal(true);
            }}
          >
            {t('common.edit')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<DeleteIcon className="w-4 h-4" />}
            onClick={() => {
              setDeletingTemplate(template);
              setShowDeleteModal(true);
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card padding="md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900">{t('admin.smsTemplates')}</h2>
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => {
            setEditingTemplate(null);
            setShowModal(true);
          }}
        >
          {t('admin.createTemplate')}
        </Button>
        </div>

      {loading ? (
        <Skeleton variant="table" rows={5} columns={6} />
      ) : templates.length === 0 ? (
        <EmptyState
          title={t('common.noData')}
          description={t('admin.noSMSTemplatesFound')}
        />
      ) : (
        <DataTable
          columns={columns}
          data={templates}
          loading={loading}
          filterable={true}
          searchable={true}
          searchPlaceholder={t('common.search')}
        />
      )}

      {showModal && (
        <SMSTemplateModal
          template={editingTemplate}
          onClose={() => {
            setShowModal(false);
            setEditingTemplate(null);
          }}
          onSuccess={() => {
            fetchTemplates();
            setShowModal(false);
            setEditingTemplate(null);
          }}
        />
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeletingTemplate(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title={t('admin.deleteSMSTemplate')}
        message={deletingTemplate ? t('admin.confirmDeleteSMSTemplate', { name: deletingTemplate.name }) : ''}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
      />
    </Card>
  );
}

function SMSTemplateModal({ template, onClose, onSuccess }: { template: SMSTemplate | null; onClose: () => void; onSuccess: () => void }) {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    name: template?.name || '',
    type: template?.type || 'notification',
    message: template?.message || '',
    isActive: template?.isActive ?? true,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      template ? await updateSMSTemplate(template.id, formData) : await createSMSTemplate(formData);
      onSuccess();
    } catch (error) {
      console.error('Error saving template:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={template ? t('admin.editSMSTemplate') : t('admin.createSMSTemplate')}
      size="md"
      footer={
        <div className="flex justify-end space-x-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading ? t('common.saving') : t('common.save')}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={`${t('common.name')} *`}
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
          placeholder={t('admin.templateNamePlaceholder')}
        />
        <Input
          label={`${t('admin.type')} *`}
          type="text"
          value={formData.type}
          onChange={(e) => setFormData({ ...formData, type: e.target.value })}
          required
          placeholder="notification"
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin.message')} *
        </label>
          <textarea
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            required
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder={t('admin.smsMessagePlaceholder')}
          />
          <p className="mt-1 text-xs text-gray-500">{t('admin.max160Characters')}</p>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="isActive"
            checked={formData.isActive}
            onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
            {t('admin.active')}
          </label>
    </div>
      </form>
    </Modal>
  );
}
