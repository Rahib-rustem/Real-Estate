import { useState, useEffect } from 'react';
import {
  getAllTicketCategories,
  createTicketCategory,
  updateTicketCategory,
  deleteTicketCategory,
  TicketCategory,
} from '../../../lib/api';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { useToast } from '../../../shared/contexts/ToastContext';
import { useI18n } from '../../../shared/contexts/I18nContext';
import {
  Button,
  Badge,
  Card,
  CardContent,
  Input,
  Modal,
  ConfirmModal,
  Skeleton,
  EmptyState,
  CheckIcon,
  EditIcon,
  DeleteIcon,
} from '../../../shared/components';

export function CategoriesTab() {
  const { t } = useI18n();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TicketCategory | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<TicketCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const data = await getAllTicketCategories();
      setCategories(data);
    } catch (error: any) {
      const message = getApiErrorMessage(error, t('errors.generic'));
      if (message) showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingCategory(null);
    setFormName('');
    setFormDescription('');
    setFormIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (cat: TicketCategory) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormDescription(cat.description || '');
    setFormIsActive(cat.isActive);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const slug = formName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      if (editingCategory) {
        await updateTicketCategory(editingCategory.id, {
          name: formName,
          slug,
          description: formDescription || undefined,
          isActive: formIsActive,
        });
      } else {
        await createTicketCategory({
          name: formName,
          slug,
          description: formDescription || undefined,
        });
      }
      setModalOpen(false);
      await loadCategories();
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
      await deleteTicketCategory(deleteTarget.id);
      setDeleteTarget(null);
      await loadCategories();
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
            <h3 className="text-lg font-semibold text-gray-900">{t('admin.categoriesTab')}</h3>
            <Button variant="primary" size="sm" onClick={openAddModal}>
              {t('admin.addCategory')}
            </Button>
          </div>

          {categories.length === 0 ? (
            <EmptyState
              title={t('admin.categoriesTab')}
              description={t('admin.noDataFound')}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('admin.categoryName')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.description')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{t('common.status')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cat.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{cat.description || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge variant={cat.isActive ? 'success' : 'gray'} size="sm">
                          {cat.isActive ? t('admin.active') : t('admin.inactive')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="ghost" size="sm" icon={<EditIcon className="w-4 h-4" />} onClick={() => openEditModal(cat)}>
                          {t('common.edit')}
                        </Button>
                        <Button variant="ghost" size="sm" icon={<DeleteIcon className="w-4 h-4" />} onClick={() => setDeleteTarget(cat)}>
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
        title={editingCategory ? t('admin.editCategory') : t('admin.addCategory')}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={!formName.trim() || saving}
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
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin.categoryName')}</label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={t('admin.categoryName')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.description')}</label>
            <Input
              type="textarea"
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder={t('common.description')}
              rows={3}
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="categoryActive"
              checked={formIsActive}
              onChange={(e) => setFormIsActive(e.target.checked)}
              className="h-4 w-4 text-indigo-600 rounded border-gray-300"
            />
            <label htmlFor="categoryActive" className="text-sm text-gray-700">{t('admin.active')}</label>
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
