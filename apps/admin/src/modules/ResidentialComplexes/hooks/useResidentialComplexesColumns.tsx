import { useMemo } from "react";
import type { ResidentialComplex } from "@/api/residentialApi";
import {
  Badge,
  Button,
  Select,
  type Column,
  EditIcon,
  DeleteIcon,
} from "@/shared/components";

interface UseResidentialComplexesColumnsParams {
  t: (key: string) => string;
  onEdit: (complex: ResidentialComplex) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: string) => void;
}

export function useResidentialComplexesColumns({
  t,
  onEdit,
  onDelete,
  onStatusChange,
}: UseResidentialComplexesColumnsParams) {
  const entityStatusLabels: Record<string, string> = {
    draft: t("admin.entityStatusDraft"),
    pending_review: t("admin.entityStatusPendingReview"),
    active: t("admin.entityStatusActive"),
    inactive: t("admin.entityStatusInactive"),
    suspended: t("admin.entityStatusSuspended"),
  };

  const entityStatusColors: Record<
    string,
    "gray" | "info" | "success" | "warning" | "error"
  > = {
    draft: "gray",
    pending_review: "info",
    active: "success",
    inactive: "warning",
    suspended: "error",
  };

  return useMemo<Column<ResidentialComplex>[]>(
    () => [
      {
        key: "name",
        label: t("common.name"),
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
        key: "city",
        label: t("common.city"),
        render: (_, complex) => (
          <div className="text-sm text-gray-500">{complex.city}</div>
        ),
      },
      {
        key: "developer",
        label: t("admin.developer"),
        render: (_, complex) => (
          <div className="text-sm text-gray-500">
            {complex.developerName || "-"}
          </div>
        ),
      },
      {
        key: "completion",
        label: t("admin.completion"),
        render: (_, complex) => (
          <div className="text-sm text-gray-500">
            {complex.completionYear || "-"}
          </div>
        ),
      },
      {
        key: "listings",
        label: t("listings.title"),
        render: (_, complex) => (
          <div className="text-sm text-gray-500">{complex.listingCount}</div>
        ),
      },
      {
        key: "status",
        label: t("common.status"),
        render: (_, complex) => (
          <Select
            value={complex.status}
            onChange={(e) => onStatusChange(complex.id, e.target.value)}
            options={[
              { value: "active", label: t("admin.active") },
              { value: "inactive", label: t("admin.inactive") },
              { value: "upcoming", label: t("admin.upcoming") },
              { value: "completed", label: t("admin.completed") },
            ]}
            className="w-32"
          />
        ),
      },
      {
        key: "entityStatus",
        label: t("admin.businessStatus"),
        render: (_, complex) => {
          const entityStatus =
            (complex as ResidentialComplex & { entityStatus?: string })
              .entityStatus || "active";
          const hasOwner = !!(complex as ResidentialComplex & { ownerId?: string })
            .ownerId;

          if (!hasOwner) {
            return <span className="text-xs text-gray-400">-</span>;
          }

          return (
            <div className="flex flex-col gap-1">
              <Badge
                variant={entityStatusColors[entityStatus] || "gray"}
                size="sm"
              >
                {entityStatusLabels[entityStatus] || entityStatus}
              </Badge>
              {entityStatus === "draft" && (
                <span className="text-xs text-gray-500">
                  {t("admin.entityStatusWillChangeOnSave")}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "featured",
        label: t("admin.premium"),
        render: (_, complex) => (
          <Badge variant={complex.isFeatured ? "warning" : "gray"}>
            {complex.isFeatured ? t("admin.featured") : t("admin.notFeatured")}
          </Badge>
        ),
      },
      {
        key: "actions",
        label: t("common.actions"),
        render: (_, complex) => (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<EditIcon className="w-4 h-4" />}
              onClick={() => onEdit(complex)}
            >
              {t("common.edit")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => onDelete(complex.id)}
            >
              {t("common.delete")}
            </Button>
          </div>
        ),
      },
    ],
    [t, onEdit, onDelete, onStatusChange, entityStatusLabels, entityStatusColors],
  );
}
