import { useState, useEffect, useMemo } from 'react';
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
import { getApiErrorMessage } from '../utils/apiError';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, Button, Badge, Card, DataTable, ConfirmModal, Select, Modal, Input, Tabs, Checkbox, Alert, type Column, type Tab, EditIcon, DeleteIcon, PlusIcon } from '../components';
import { useConfirmModal } from '../hooks/useConfirmModal';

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
      <Tabs
        tabs={[
          { id: 'pages', label: t('admin.pages') },
          { id: 'banners', label: t('admin.banners') },
          { id: 'email', label: t('admin.emailTemplates') },
          { id: 'sms', label: t('admin.smsTemplates') },
        ]}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as TabType)}
      />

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
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPage, setEditingPage] = useState<CMSPage | null>(null);

  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllCMSPages({ limit: 100 });
      setPages(response.data);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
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
      setError(getApiErrorMessage(error, t('admin.failedToDeletePage')));
    }
  };

  const columns: Column<CMSPage>[] = useMemo(() => [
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
  ], [t, handleDelete]);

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

      <DataTable
        columns={columns}
        data={pages}
        loading={loading}
        error={error}
        onRetry={fetchPages}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-cms-pages"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('admin.noPagesFound')}
        emptyDescription={t('admin.createFirstPage')}
        emptyAction={
          <Button onClick={() => {
            setEditingPage(null);
            setShowModal(true);
          }}>
            {t('admin.createPage')}
          </Button>
        }
      />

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
  const { t } = useI18n();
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
  const [error, setError] = useState<string | null>(null);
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

  const handleSubmit = async (
    e?: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
  ) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (page) {
        await updateCMSPage(page.id, formData);
      } else {
        await createCMSPage(formData);
      }
      onSuccess();
    } catch (error) {
      setError(getApiErrorMessage(error, t('admin.failedToSavePage')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={page ? t('admin.editPage') : t('admin.createPage')}
      size="xl"
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading} isLoading={loading}>
            {t('common.save')}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label="Slug"
          type="text"
          value={formData.slug}
          onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
          required
          placeholder="about-us"
          helperText="URL-də istifadə olunacaq unikal identifikator"
        />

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

        <Select
          label="Status"
          value={formData.status}
          onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
          options={[
            { value: 'draft', label: 'Draft' },
            { value: 'published', label: 'Published' },
          ]}
        />
      </form>
    </Modal>
  );
}

// Banners Management
function BannersManagement() {
  const { t } = useI18n();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const deleteModal = useConfirmModal();
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllBanners({ limit: 100 });
      setBanners(response.data);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingBanner) return;
    try {
      await deleteBanner(deletingBanner.id);
      fetchBanners();
      deleteModal.close();
      setDeletingBanner(null);
    } catch (error) {
      setError(getApiErrorMessage(error, t('admin.failedToDeleteBanner')));
    }
  };

  const columns: Column<Banner>[] = useMemo(() => [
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
              deleteModal.open();
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ], [t]);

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

      <DataTable
        columns={columns}
        data={banners}
        loading={loading}
        error={error}
        onRetry={fetchBanners}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-cms-banners"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noBannersFound')}
      />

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
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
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
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (
    e?: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
  ) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      banner ? await updateBanner(banner.id, formData) : await createBanner(formData);
      onSuccess();
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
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
        {error && <Alert variant="error">{error}</Alert>}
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
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const deleteModal = useConfirmModal();
  const [deletingTemplate, setDeletingTemplate] = useState<EmailTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllEmailTemplates({ limit: 100 });
      setTemplates(response.data);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTemplate) return;
    try {
      await deleteEmailTemplate(deletingTemplate.id);
      fetchTemplates();
      deleteModal.close();
      setDeletingTemplate(null);
    } catch (error) {
      setError(getApiErrorMessage(error, t('admin.failedToDeleteTemplate')));
    }
  };

  const columns: Column<EmailTemplate>[] = useMemo(() => [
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
              deleteModal.open();
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ], [t]);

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

      <DataTable
        columns={columns}
        data={templates}
        loading={loading}
        error={error}
        onRetry={fetchTemplates}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-cms-email-templates"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noEmailTemplatesFound')}
      />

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
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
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
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (
    e?: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
  ) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      template ? await updateEmailTemplate(template.id, formData) : await createEmailTemplate(formData);
      onSuccess();
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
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
        {error && <Alert variant="error">{error}</Alert>}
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
        <Input
          label={`${t('admin.htmlContent')} *`}
          type="textarea"
          value={formData.htmlContent}
          onChange={(e) => setFormData({ ...formData, htmlContent: e.target.value })}
          required
          rows={10}
          placeholder={t('admin.htmlContentPlaceholder')}
        />
        <Checkbox
          checked={formData.isActive}
          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
          label={t('admin.active')}
          className="items-center"
        />
      </form>
    </Modal>
  );
}

// SMS Templates Management
function SMSTemplatesManagement() {
  const { t } = useI18n();
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const deleteModal = useConfirmModal();
  const [deletingTemplate, setDeletingTemplate] = useState<SMSTemplate | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<SMSTemplate | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getAllSMSTemplates({ limit: 100 });
      setTemplates(response.data);
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTemplate) return;
    try {
      await deleteSMSTemplate(deletingTemplate.id);
      fetchTemplates();
      deleteModal.close();
      setDeletingTemplate(null);
    } catch (error) {
      setError(getApiErrorMessage(error, t('admin.failedToDeleteTemplate')));
    }
  };

  const columns: Column<SMSTemplate>[] = useMemo(() => [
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
              deleteModal.open();
            }}
          >
            {t('common.delete')}
          </Button>
        </div>
      ),
    },
  ], [t]);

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

      <DataTable
        columns={columns}
        data={templates}
        loading={loading}
        error={error}
        onRetry={fetchTemplates}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-cms-sms-templates"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noSMSTemplatesFound')}
      />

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
        isOpen={deleteModal.isOpen}
        onClose={() => {
          deleteModal.close();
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
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (
    e?: React.FormEvent<HTMLFormElement> | React.MouseEvent<HTMLButtonElement>,
  ) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      template ? await updateSMSTemplate(template.id, formData) : await createSMSTemplate(formData);
      onSuccess();
    } catch (error) {
      setError(getApiErrorMessage(error, t('errors.generic')));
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
        {error && <Alert variant="error">{error}</Alert>}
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
          label={`${t('admin.message')} *`}
          type="textarea"
          value={formData.message}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          required
          rows={4}
          placeholder={t('admin.smsMessagePlaceholder')}
          helperText={t('admin.max160Characters')}
        />
        <Checkbox
          checked={formData.isActive}
          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
          label={t('admin.active')}
          className="items-center"
        />
      </form>
    </Modal>
  );
}
