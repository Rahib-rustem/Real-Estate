import {
  PageHeader,
  Button,
  ConfirmModal,
  Checkbox,
  PlusIcon,
} from "@/shared/components";
import type { UpdateResidentialComplexDto } from "@/api/residentialApi";
import { ComplexModal } from "../components/ComplexModal/ComplexModal";
import { ResidentialComplexesTable } from "../components/ResidentialComplexesTable";
import { useResidentialComplexesList } from "../hooks/useResidentialComplexesList";

export function ResidentialComplexesListPage() {
  const list = useResidentialComplexesList();

  const deletingName = list.deletingComplexId
    ? list.complexes.find((c) => c.id === list.deletingComplexId)?.nameAz ||
      list.complexes.find((c) => c.id === list.deletingComplexId)?.name ||
      list.t("admin.complex")
    : "";

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={list.t("admin.residentialComplexes")}
        description={list.t("admin.manageResidentialComplexes")}
      />

      <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
        <Checkbox
          checked={list.includeInactive}
          onChange={(e) => list.setIncludeInactive(e.target.checked)}
          label={list.t("admin.showInactive")}
          className="items-center"
        />
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => list.setShowCreateModal(true)}
        >
          + {list.t("admin.newComplex")}
        </Button>
      </div>

      <ResidentialComplexesTable
        complexes={list.complexes}
        loading={list.loading}
        onRetry={list.loadComplexes}
        onEdit={(complex) => list.setEditingComplexId(complex.id)}
        onDelete={list.handleDelete}
        onStatusChange={list.handleStatusChange}
        onCreateClick={() => list.setShowCreateModal(true)}
      />

      <ConfirmModal
        isOpen={list.deleteModal.isOpen}
        onClose={() => {
          list.deleteModal.close();
          list.setDeletingComplexId(null);
        }}
        onConfirm={list.confirmDelete}
        type="delete"
        title={list.t("admin.deleteComplex")}
        message={
          list.deletingComplexId
            ? list.t("admin.confirmDeleteComplex", { name: deletingName })
            : ""
        }
        confirmText={list.t("common.delete")}
        cancelText={list.t("common.cancel")}
      />

      {list.showCreateModal && (
        <ComplexModal
          onClose={() => list.setShowCreateModal(false)}
          onSubmit={list.handleCreate}
          title={list.t("admin.createComplex")}
        />
      )}

      {list.editingComplex && (
        <ComplexModal
          complex={list.editingComplex}
          onClose={() => list.setEditingComplexId(null)}
          onSubmit={(data) =>
            list.handleUpdate(
              list.editingComplex!.id,
              data as UpdateResidentialComplexDto,
            )
          }
          title={list.t("admin.editComplex")}
        />
      )}
    </div>
  );
}

/** @deprecated Use ResidentialComplexesListPage */
export const ResidentialComplexesView = ResidentialComplexesListPage;
