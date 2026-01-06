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

type TabType = 'pages' | 'banners' | 'email' | 'sms';

export function CMS() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<TabType>('pages');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('admin.cmsManagement')}</h1>
          <p className="text-gray-500 mt-1">{t('admin.cmsDescription')}</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('pages')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'pages'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.pages')}
          </button>
          <button
            onClick={() => setActiveTab('banners')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'banners'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.banners')}
          </button>
          <button
            onClick={() => setActiveTab('email')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'email'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {t('admin.emailTemplates')}
          </button>
          <button
            onClick={() => setActiveTab('sms')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'sms'
                ? 'border-blue-500 text-blue-600'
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

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => {
            setEditingPage(null);
            setShowModal(true);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {t('admin.createPage')}
        </button>
      </div>

      {loading ? (
          <div className="p-8 text-center text-gray-500">{t('admin.loadingPages')}</div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.slug')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.title')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.status')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.views')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pages.map((page) => (
                <tr key={page.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-mono text-gray-900">{page.slug}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{page.titleAz}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      page.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {page.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{page.views}</td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button
                      onClick={() => {
                        setEditingPage(page);
                        setShowModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-800"
                    >
                        {t('common.edit')}
                      </button>
                      <button
                        onClick={() => handleDelete(page.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        {t('common.delete')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
          <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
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
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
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
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all cursor-pointer"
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
              className="flex-1 px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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

// Banners Management (simplified similar structure)
function BannersManagement() {
  const { t } = useI18n();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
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

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure?')) return;
    try {
      await deleteBanner(id);
      fetchBanners();
    } catch (error) {
      alert('Failed to delete');
    }
  };

  return (
    <div className="space-y-4">
      <button
        onClick={() => { setEditingBanner(null); setShowModal(true); }}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Create Banner
      </button>

      {loading ? (
        <div className="p-8 text-center">Loading...</div>
      ) : (
        <div className="grid gap-4">
          {banners.map((banner) => (
            <div key={banner.id} className="bg-white border rounded-lg p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{banner.titleAz}</div>
                <div className="text-sm text-gray-500">
                  {banner.position} • {banner.status} • {banner.clicks} clicks / {banner.impressions} impressions
                </div>
              </div>
              <div className="space-x-2">
                <button onClick={() => { setEditingBanner(banner); setShowModal(true); }} className="text-blue-600">Edit</button>
                <button onClick={() => handleDelete(banner.id)} className="text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <BannerModal banner={editingBanner} onClose={() => setShowModal(false)} onSuccess={() => { fetchBanners(); setShowModal(false); }} />
      )}
    </div>
  );
}

function BannerModal({ banner, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    titleAz: banner?.titleAz || '',
    imageUrl: banner?.imageUrl || '',
    linkUrl: banner?.linkUrl || '',
    position: banner?.position || 'homepage-hero',
    status: banner?.status || 'active',
    priority: banner?.priority || 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      banner ? await updateBanner(banner.id, formData) : await createBanner(formData);
      onSuccess();
    } catch (error) {
      alert('Failed to save');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 max-w-lg w-full space-y-4">
        <h3 className="text-lg font-bold">{banner ? 'Edit' : 'Create'} Banner</h3>
        <input placeholder="Title (AZ)" value={formData.titleAz} onChange={(e) => setFormData({ ...formData, titleAz: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <input placeholder="Image URL" value={formData.imageUrl} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <input placeholder="Link URL" value={formData.linkUrl} onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })} className="w-full border rounded px-3 py-2" />
        <input placeholder="Position" value={formData.position} onChange={(e) => setFormData({ ...formData, position: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="w-full border rounded px-3 py-2">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 border rounded px-4 py-2">Cancel</button>
          <button type="submit" className="flex-1 bg-blue-600 text-white rounded px-4 py-2">Save</button>
        </div>
      </form>
    </div>
  );
}

// Email Templates Management
function EmailTemplatesManagement() {
  const { t } = useI18n();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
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

  const handleDelete = async (id: string) => {
    if (!confirm('Delete?')) return;
    try {
      await deleteEmailTemplate(id);
      fetchTemplates();
    } catch (error) {
      alert('Failed');
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={() => { setEditingTemplate(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded">{t('admin.createTemplate')}</button>

      {loading ? <div className="p-8 text-center">Loading...</div> : (
        <div className="bg-white border rounded">
          <table className="min-w-full divide-y">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs">Name</th>
                <th className="px-6 py-3 text-left text-xs">Type</th>
                <th className="px-6 py-3 text-left text-xs">Subject</th>
                <th className="px-6 py-3 text-left text-xs">Usage</th>
                <th className="px-6 py-3 text-left text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {templates.map((t) => (
                <tr key={t.id}>
                  <td className="px-6 py-4 text-sm">{t.name}</td>
                  <td className="px-6 py-4 text-sm">{t.type}</td>
                  <td className="px-6 py-4 text-sm">{t.subject}</td>
                  <td className="px-6 py-4 text-sm">{t.usageCount}</td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button onClick={() => { setEditingTemplate(t); setShowModal(true); }} className="text-blue-600">Edit</button>
                    <button onClick={() => handleDelete(t.id)} className="text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <EmailTemplateModal template={editingTemplate} onClose={() => setShowModal(false)} onSuccess={() => { fetchTemplates(); setShowModal(false); }} />}
    </div>
  );
}

function EmailTemplateModal({ template, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    name: template?.name || '',
    type: template?.type || 'notification',
    subject: template?.subject || '',
    htmlContent: template?.htmlContent || '',
    isActive: template?.isActive ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      template ? await updateEmailTemplate(template.id, formData) : await createEmailTemplate(formData);
      onSuccess();
    } catch (error) {
      alert('Failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <form onSubmit={handleSubmit} className="bg-white rounded p-6 max-w-2xl w-full space-y-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold">{template ? 'Edit' : 'Create'} Email Template</h3>
        <input placeholder="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <input placeholder="Type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <input placeholder="Subject" value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <textarea placeholder="HTML Content" value={formData.htmlContent} onChange={(e) => setFormData({ ...formData, htmlContent: e.target.value })} required rows={10} className="w-full border rounded px-3 py-2" />
        <label className="flex items-center">
          <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="mr-2" />
          Active
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 border rounded px-4 py-2">Cancel</button>
          <button type="submit" className="flex-1 bg-blue-600 text-white rounded px-4 py-2">Save</button>
        </div>
      </form>
    </div>
  );
}

// SMS Templates Management
function SMSTemplatesManagement() {
  const { t } = useI18n();
  const [templates, setTemplates] = useState<SMSTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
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

  const handleDelete = async (id: string) => {
    if (!confirm('Delete?')) return;
    try {
      await deleteSMSTemplate(id);
      fetchTemplates();
    } catch (error) {
      alert('Failed');
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={() => { setEditingTemplate(null); setShowModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded">{t('admin.createTemplate')}</button>

      {loading ? <div className="p-8 text-center">Loading...</div> : (
        <div className="bg-white border rounded">
          <table className="min-w-full divide-y">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs">Name</th>
                <th className="px-6 py-3 text-left text-xs">Type</th>
                <th className="px-6 py-3 text-left text-xs">{t('admin.messagePreview')}</th>
                <th className="px-6 py-3 text-left text-xs">Usage</th>
                <th className="px-6 py-3 text-left text-xs">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {templates.map((t) => (
                <tr key={t.id}>
                  <td className="px-6 py-4 text-sm">{t.name}</td>
                  <td className="px-6 py-4 text-sm">{t.type}</td>
                  <td className="px-6 py-4 text-sm truncate max-w-xs">{t.message}</td>
                  <td className="px-6 py-4 text-sm">{t.usageCount}</td>
                  <td className="px-6 py-4 text-sm space-x-2">
                    <button onClick={() => { setEditingTemplate(t); setShowModal(true); }} className="text-blue-600">Edit</button>
                    <button onClick={() => handleDelete(t.id)} className="text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && <SMSTemplateModal template={editingTemplate} onClose={() => setShowModal(false)} onSuccess={() => { fetchTemplates(); setShowModal(false); }} />}
    </div>
  );
}

function SMSTemplateModal({ template, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    name: template?.name || '',
    type: template?.type || 'notification',
    message: template?.message || '',
    isActive: template?.isActive ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      template ? await updateSMSTemplate(template.id, formData) : await createSMSTemplate(formData);
      onSuccess();
    } catch (error) {
      alert('Failed');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <form onSubmit={handleSubmit} className="bg-white rounded p-6 max-w-lg w-full space-y-4">
        <h3 className="text-lg font-bold">{template ? 'Edit' : 'Create'} SMS Template</h3>
        <input placeholder="Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <input placeholder="Type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} required className="w-full border rounded px-3 py-2" />
        <textarea placeholder="Message" value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} required rows={4} className="w-full border rounded px-3 py-2" />
        <div className="text-xs text-gray-500">Max 160 characters recommended</div>
        <label className="flex items-center">
          <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="mr-2" />
          Active
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 border rounded px-4 py-2">Cancel</button>
          <button type="submit" className="flex-1 bg-blue-600 text-white rounded px-4 py-2">Save</button>
        </div>
      </form>
    </div>
  );
}
