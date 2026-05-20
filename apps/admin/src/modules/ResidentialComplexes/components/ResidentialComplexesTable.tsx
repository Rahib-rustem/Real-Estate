import type { ResidentialComplex } from "@/api/residentialApi";
import { useI18n } from "@/shared/contexts/I18nContext";
import { Button, DataTable, PlusIcon } from "@/shared/components";
import { useResidentialComplexesColumns } from "../hooks/useResidentialComplexesColumns";

interface ResidentialComplexesTableProps {
  complexes: ResidentialComplex[];
  loading: boolean;
  onRetry: () => void;
  onEdit: (complex: ResidentialComplex) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
  onCreateClick: () => void;
}

export function ResidentialComplexesTable({
  complexes,
  loading,
  onRetry,
  onEdit,
  onDelete,
  onStatusChange,
  onCreateClick,
}: ResidentialComplexesTableProps) {
  const { t } = useI18n();
  const columns = useResidentialComplexesColumns({
    t,
    onEdit,
    onDelete,
    onStatusChange,
  });

  return (
    <DataTable
      columns={columns}
      data={complexes}
      loading={loading}
      onRetry={onRetry}
      filterable
      searchable
      searchPlaceholder={t("common.search")}
      enableSavedViews
      viewStorageKey="admin-residential-complexes"
      virtualize
      showLastUpdated
      emptyTitle={t("common.noData")}
      emptyDescription={t("admin.noComplexesFound")}
      emptyAction={
        <Button icon={<PlusIcon className="w-4 h-4" />} onClick={onCreateClick}>
          {t("admin.newComplex")}
        </Button>
      }
    />
  );
}
