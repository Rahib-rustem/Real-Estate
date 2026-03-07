import { useState, useEffect } from 'react';
import {
  getAllResponseTemplates,
  createResponseTemplate,
  updateResponseTemplate,
  deleteResponseTemplate,
  getAllTicketCategories,
  ResponseTemplate,
  TicketCategory,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import {
  Button,
  Card,
  CardContent,
  Input,
  Select,
  Modal,
  ConfirmModal,
  Skeleton,
  EmptyState,
  CheckIcon,
  EditIcon,
  DeleteIcon,
} from '../../../shared/components';

export function TemplatesTab() {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [templates, setTemplates] = useState<ResponseTemplate[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ResponseTemplate | null>(null);
  const [formName, setFormName] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<ResponseTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadTemplates();
    loadCategories();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await getAllResponseTemplates();
      setTemplates(data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await getAllTicketCategories();
      setCategories(data);
    } catch {
      // Categories are optional for template form
    }
  };

  const openAddModal = () => {
    setEditingTemplate(null);
    setFormName('');
    setFormContent('');
    setFormCategoryId('');
    setModalOpen(true);
  };

  const openEditModal = (tmpl: ResponseTemplate) => {
    setEditingTemplate(tmpl);
    setFormName(tmpl.name);
    setFormContent(tmpl.content);
    setFormCategoryId(tmpl.categoryId || '');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formContent.trim()) return;
    setSaving(true);
    try {
      const slug = formName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      if (editingTemplate) {
        await updateResponseTemplate(editingTemplate.id, {
          name: formName,
          slug,
          content: formContent,
          categoryId: formCategoryId || undefined,
        });
      } else {
        await createResponseTemplate({
          name: formName,
          slug,
          content: formContent,
          categoryId: formCategoryId || undefined,
        });
      }
      setModalOpen(false);
      await loadTemplates();
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteResponseTemplate(deleteTarget.id);
      setDeleteTarget(null);
      await loadTemplates();
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) showToast(message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} variant="text" width="100%" height={48} />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{t('admin.templatesTab')}</h3>
            <Button variant="primary" size="sm" onClick={openAddModal}>
              {t('admin.addTemplate')}
            </Button>
          </div>

          {templates.length === 0 ? (
            <EmptyState
              title={t('admin.templatesTab')}
              description={t('admin.noDataFound')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.templateName')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.categoriesTab')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.templateContent')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.usageCount')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {templates.map((tmpl) => (
                    <tr key={tmpl.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{tmpl.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{tmpl.category?.name || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">{tmpl.content}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{tmpl.usageCount}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => openEditModal(tmpl)}>
                          {t('common.edit')}
                        </Button>
                        <Button variant="ghost" size="sm" icon={<DeleteIcon className="w-4 h-4" />} onClick={() => setDeleteTarget(tmpl)}>
                          {t('common.delete')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTemplate ? t('admin.editTemplate') : t('admin.addTemplate')}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!formName.trim() || !formContent.trim() || saving}
              isLoading={saving}
              icon={<CheckIcon className="w-4 h-4" />}
            >
              {t('common.save')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.templateName')}</label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={t('admin.templateName')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.categoriesTab')}</label>
            <Select
              value={formCategoryId}
              onChange={(e) => setFormCategoryId(e.target.value)}
              options={[
                { value: '', label: '—' },
                ...categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                })),
              ]}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.templateContent')}</label>
            <Input
              type="textarea"
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              placeholder={t('admin.templateContent')}
              rows={6}
            />
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        type="delete"
        title={t('common.delete')}
        message={t('admin.deleteConfirm')}
        isLoading={deleting}
      />
    </>
  );
}
