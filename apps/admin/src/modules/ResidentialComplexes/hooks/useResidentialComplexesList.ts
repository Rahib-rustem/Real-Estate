import { useState } from "react";
import {
  useGetResidentialComplexesQuery,
  useCreateResidentialComplexMutation,
  useUpdateResidentialComplexMutation,
  useDeleteResidentialComplexMutation,
  useUpdateComplexStatusMutation,
  type CreateResidentialComplexDto,
  type UpdateResidentialComplexDto,
} from "@/api/residentialApi";
import { getApiErrorMessage } from "@/shared/utils/apiError";
import { useToast } from "@/shared/contexts/ToastContext";
import { useI18n } from "@/shared/contexts/I18nContext";
import { useConfirmModal } from "@/shared/hooks/useConfirmModal";

export function useResidentialComplexesList() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComplexId, setEditingComplexId] = useState<string | null>(null);
  const [includeInactive, setIncludeInactive] = useState(true);
  const deleteModal = useConfirmModal();
  const [deletingComplexId, setDeletingComplexId] = useState<string | null>(null);

  const {
    data: complexes = [],
    isLoading: loading,
    refetch: refetchComplexes,
  } = useGetResidentialComplexesQuery({ includeInactive });

  const [createResidentialComplex] = useCreateResidentialComplexMutation();
  const [updateResidentialComplex] = useUpdateResidentialComplexMutation();
  const [deleteResidentialComplex] = useDeleteResidentialComplexMutation();
  const [updateComplexStatus] = useUpdateComplexStatusMutation();

  const editingComplex =
    editingComplexId != null
      ? complexes.find((c) => c.id === editingComplexId) ?? null
      : null;

  const loadComplexes = () => refetchComplexes();

  async function handleCreate(
    data: CreateResidentialComplexDto | UpdateResidentialComplexDto,
  ) {
    try {
      await createResidentialComplex(
        data as CreateResidentialComplexDto,
      ).unwrap();
      setShowCreateModal(false);
      showToast(t("success.created"), "success");
      loadComplexes();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  }

  async function handleUpdate(id: string, data: UpdateResidentialComplexDto) {
    try {
      await updateResidentialComplex({ id, data }).unwrap();
      setEditingComplexId(null);
      showToast(t("success.updated"), "success");
      loadComplexes();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  }

  function handleDelete(id: string) {
    setDeletingComplexId(id);
    deleteModal.open();
  }

  async function confirmDelete() {
    if (!deletingComplexId) return;
    try {
      await deleteResidentialComplex(deletingComplexId).unwrap();
      showToast(t("success.deleted"), "success");
      deleteModal.close();
      setDeletingComplexId(null);
      loadComplexes();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await updateComplexStatus({ id, status }).unwrap();
      showToast(t("success.updated"), "success");
      loadComplexes();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  }

  return {
    t,
    complexes,
    loading,
    includeInactive,
    setIncludeInactive,
    showCreateModal,
    setShowCreateModal,
    editingComplex,
    setEditingComplexId,
    deleteModal,
    deletingComplexId,
    setDeletingComplexId,
    loadComplexes,
    handleCreate,
    handleUpdate,
    handleDelete,
    confirmDelete,
    handleStatusChange,
  };
}
