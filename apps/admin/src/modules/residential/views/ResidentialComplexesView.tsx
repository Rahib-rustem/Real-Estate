import { useState, useMemo, useEffect } from "react";
import {
  useGetResidentialComplexesQuery,
  useCreateResidentialComplexMutation,
  useUpdateResidentialComplexMutation,
  useDeleteResidentialComplexMutation,
  useUpdateComplexStatusMutation,
  type CreateResidentialComplexDto,
  type UpdateResidentialComplexDto,
  type ResidentialComplex,
} from "@/api/residentialApi";
import {
  useGetUnlinkedApplicationsQuery,
  useLinkApplicationToEntityMutation,
  useSetEntityStatusMutation,
} from "@/api/businessApplicationsApi";
import { getApiErrorMessage } from "@/shared/utils/apiError";
import { useToast } from "@/shared/contexts/ToastContext";
import { useI18n } from "@/shared/contexts/I18nContext";
import { ImageUpload, type ImageItem } from "@/shared/components/ImageUpload";
import { prepareResidentialComplexImages } from "@/shared/utils/prepareEntityImages";
import {
  LanguageTabs,
  LanguageInputField,
  Language,
} from "@/shared/components/LanguageTabs";
import {
  PageHeader,
  Button,
  Badge,
  DataTable,
  ConfirmModal,
  Select,
  Modal,
  Input,
  Accordion,
  type AccordionItem,
  Checkbox,
  type Column,
  EditIcon,
  DeleteIcon,
  PlusIcon,
  SaveIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@/shared/components";
import { useConfirmModal } from "@/shared/hooks/useConfirmModal";

export function ResidentialComplexesView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [error] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingComplex, setEditingComplex] =
    useState<ResidentialComplex | null>(null);
  const [includeInactive, setIncludeInactive] = useState(true);
  const deleteModal = useConfirmModal();
  const [deletingComplexId, setDeletingComplexId] = useState<string | null>(
    null,
  );

  const {
    data: complexes = [],
    isLoading: loading,
    refetch: refetchComplexes,
  } = useGetResidentialComplexesQuery({
    includeInactive,
  });
  const [createResidentialComplex] = useCreateResidentialComplexMutation();
  const [updateResidentialComplex] = useUpdateResidentialComplexMutation();
  const [deleteResidentialComplex] = useDeleteResidentialComplexMutation();
  const [updateComplexStatus] = useUpdateComplexStatusMutation();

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
      setEditingComplex(null);
      showToast(t("success.updated"), "success");
      loadComplexes();
    } catch (err: unknown) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  }

  async function handleDelete(id: string) {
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

  const ENTITY_STATUS_LABELS: Record<string, string> = {
    draft: t("admin.entityStatusDraft"),
    pending_review: t("admin.entityStatusPendingReview"),
    active: t("admin.entityStatusActive"),
    inactive: t("admin.entityStatusInactive"),
    suspended: t("admin.entityStatusSuspended"),
  };

  const ENTITY_STATUS_COLORS: Record<
    string,
    "gray" | "info" | "success" | "warning" | "error"
  > = {
    draft: "gray",
    pending_review: "info",
    active: "success",
    inactive: "warning",
    suspended: "error",
  };

  const columns: Column<ResidentialComplex>[] = useMemo(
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
            onChange={(e) => handleStatusChange(complex.id, e.target.value)}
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
          const entityStatus = (complex as any).entityStatus || "active";
          const hasOwner = !!(complex as any).ownerId;

          if (!hasOwner) {
            return <span className="text-xs text-gray-400">-</span>;
          }

          return (
            <div className="flex flex-col gap-1">
              <Badge
                variant={ENTITY_STATUS_COLORS[entityStatus] || "gray"}
                size="sm"
              >
                {ENTITY_STATUS_LABELS[entityStatus] || entityStatus}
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
              onClick={() => setEditingComplex(complex)}
            >
              {t("common.edit")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<DeleteIcon className="w-4 h-4" />}
              onClick={() => handleDelete(complex.id)}
            >
              {t("common.delete")}
            </Button>
          </div>
        ),
      },
    ],
    [
      t,
      handleStatusChange,
      handleDelete,
      ENTITY_STATUS_LABELS,
      ENTITY_STATUS_COLORS,
    ],
  );

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t("admin.residentialComplexes")}
        description={t("admin.manageResidentialComplexes")}
      />
      <div className="flex flex-wrap gap-4 items-center justify-between mb-6">
        <Checkbox
          checked={includeInactive}
          onChange={(e) => setIncludeInactive(e.target.checked)}
          label={t("admin.showInactive")}
          className="items-center"
        />
        <Button
          icon={<PlusIcon className="w-4 h-4" />}
          onClick={() => setShowCreateModal(true)}
        >
          + {t("admin.newComplex")}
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
        searchPlaceholder={t("common.search")}
        enableSavedViews={true}
        viewStorageKey="admin-residential-complexes"
        virtualize={true}
        showLastUpdated={true}
        emptyTitle={t("common.noData")}
        emptyDescription={t("admin.noComplexesFound")}
        emptyAction={
          <Button
            icon={<PlusIcon className="w-4 h-4" />}
            onClick={() => setShowCreateModal(true)}
          >
            {t("admin.newComplex")}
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
        title={t("admin.deleteComplex")}
        message={
          deletingComplexId
            ? t("admin.confirmDeleteComplex", {
                name:
                  complexes.find((c) => c.id === deletingComplexId)?.nameAz ||
                  complexes.find((c) => c.id === deletingComplexId)?.name ||
                  t("admin.complex"),
              })
            : ""
        }
        confirmText={t("common.delete")}
        cancelText={t("common.cancel")}
      />

      {/* Create Modal */}
      {showCreateModal && (
        <ComplexModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
          title={t("admin.createComplex")}
        />
      )}

      {/* Edit Modal */}
      {editingComplex && (
        <ComplexModal
          complex={editingComplex}
          onClose={() => setEditingComplex(null)}
          onSubmit={(data) =>
            handleUpdate(editingComplex.id, data as UpdateResidentialComplexDto)
          }
          title={t("admin.editComplex")}
        />
      )}
    </div>
  );
}

interface ComplexModalProps {
  complex?: ResidentialComplex;
  onClose: () => void;
  onSubmit: (
    data: CreateResidentialComplexDto | UpdateResidentialComplexDto,
  ) => void;
  title: string;
}

function ComplexModal({
  complex,
  onClose,
  onSubmit,
  title,
}: ComplexModalProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const entityStatus = (complex as any)?.entityStatus || "active";
  const hasOwner = !!(complex as any)?.ownerId;
  const [selectedApplicationId, setSelectedApplicationId] =
    useState<string>("");
  const [collapsedPlans, setCollapsedPlans] = useState<Set<number>>(new Set());

  // Keep plan rows collapsed by default when modal opens (edit or create)
  useEffect(() => {
    const count = formData.apartmentTypes.length;
    if (count > 0) {
      setCollapsedPlans(new Set(Array.from({ length: count }, (_, i) => i)));
    } else {
      setCollapsedPlans(new Set());
    }
  }, [complex?.id]); // Reset when opening modal with different complex

  const togglePlanExpanded = (index: number) => {
    setCollapsedPlans((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const onDeletePlan = (index: number) => {
    const newPlans = formData.apartmentTypes.filter((_, i) => i !== index);
    setFormData({ ...formData, apartmentTypes: newPlans });
    setCollapsedPlans((prev) => {
      const next = new Set<number>();
      prev.forEach((i) => {
        if (i === index) return;
        next.add(i > index ? i - 1 : i);
      });
      return next;
    });
  };

  const { data: unlinkedApps = [], refetch: refetchUnlinked } =
    useGetUnlinkedApplicationsQuery(undefined, {
      skip: !complex?.id,
    });
  const unlinkedApplications = unlinkedApps.filter(
    (app) => app.serviceType === "residential_complex",
  );

  const [linkApplicationToEntity, { isLoading: linkingApplication }] =
    useLinkApplicationToEntityMutation();
  const [setEntityStatus, { isLoading: sendingToOwner }] =
    useSetEntityStatusMutation();

  async function handleLinkApplication() {
    if (!complex?.id || !selectedApplicationId) return;

    try {
      await linkApplicationToEntity({
        applicationId: selectedApplicationId,
        entityId: complex.id,
      }).unwrap();
      showToast(t("admin.applicationLinkedSuccess"), "success");
      setSelectedApplicationId("");
      refetchUnlinked();
    } catch (err: unknown) {
      showToast(
        (err as Error)?.message || t("admin.applicationLinkFailed"),
        "error",
      );
    }
  }

  async function handleSendToOwner() {
    if (!complex?.id) return;
    try {
      await setEntityStatus({
        entityType: "residential_complex",
        entityId: complex.id,
        status: "pending_review",
      }).unwrap();
      showToast(t("admin.sentToOwnerSuccess"), "success");
      onClose();
    } catch (err: unknown) {
      showToast(
        (err as Error)?.message || t("admin.statusUpdateFailed"),
        "error",
      );
    }
  }

  const [formData, setFormData] = useState<{
    name: string;
    nameAz: string;
    nameRu: string;
    description: string;
    descriptionAz: string;
    descriptionRu: string;
    developerName: string;
    developerDescription: string;
    developerDescriptionAz: string;
    developerDescriptionRu: string;
    logoUrl: ImageItem | string;
    coverImageUrl: ImageItem | string;
    images: ImageItem[];
    city: string;
    district: string;
    address: string;
    lat: number;
    lng: number;
    locationDescription: string;
    locationDescriptionAz: string;
    locationDescriptionRu: string;
    totalBuildings: number;
    totalApartments: number;
    totalFloors: string | number;
    elevatorsPerBlock: number;
    apartmentsPerFloor: string;
    finishType: string;
    completionYear: number;
    status: string;
    priceRangeMin: number;
    priceRangeMax: number;
    amenities: string;
    features: string;
    contactPhone: string;
    contactEmail: string;
    workingHours: string;
    mainOfficeAddress: string;
    salesOfficeAddress: string;
    landmarkNearby: string;
    financing: {
      available: boolean;
      downPaymentPercent: number;
      durationMonths: number;
      interestRate: number;
      description: string;
    };
    apartmentTypes: Array<{
      bedrooms: number;
      sizeMin?: number;
      sizeMax?: number;
      priceMin?: number;
      priceMax?: number;
      imageUrl?: ImageItem | string;
      bathrooms?: number;
      balcony?: number;
    }>;
  }>({
    name: complex?.name || "",
    nameAz: complex?.nameAz || "",
    nameRu: complex?.nameRu || "",
    description: complex?.description || "",
    descriptionAz: complex?.descriptionAz || "",
    descriptionRu: complex?.descriptionRu || "",
    developerName: complex?.developerName || "",
    developerDescription: complex?.developerDescription || "",
    developerDescriptionAz: complex?.developerDescriptionAz || "",
    developerDescriptionRu: complex?.developerDescriptionRu || "",
    logoUrl: complex?.logoUrl || "",
    coverImageUrl: complex?.coverImageUrl || "",
    images: complex?.images || [],
    city: complex?.city || "",
    district: complex?.district || "",
    address: complex?.address || "",
    lat: complex?.lat || 0,
    lng: complex?.lng || 0,
    locationDescription: complex?.locationDescription || "",
    locationDescriptionAz: complex?.locationDescriptionAz || "",
    locationDescriptionRu: complex?.locationDescriptionRu || "",
    totalBuildings: complex?.totalBuildings || 0,
    totalApartments: complex?.totalApartments || 0,
    totalFloors: complex?.totalFloors || "",
    elevatorsPerBlock: complex?.elevatorsPerBlock || 0,
    apartmentsPerFloor: complex?.apartmentsPerFloor || "",
    finishType: complex?.finishType || "",
    completionYear: complex?.completionYear || new Date().getFullYear(),
    status: complex?.status || "active",
    priceRangeMin: complex?.priceRangeMin || 0,
    priceRangeMax: complex?.priceRangeMax || 0,
    amenities: complex?.amenities?.join(", ") || "",
    features: complex?.features?.join(", ") || "",
    contactPhone: complex?.contactPhone || "",
    contactEmail: complex?.contactEmail || "",
    workingHours: complex?.workingHours || "",
    mainOfficeAddress: complex?.mainOfficeAddress || "",
    salesOfficeAddress: complex?.salesOfficeAddress || "",
    landmarkNearby: complex?.landmarkNearby || "",
    financing: {
      available: complex?.financing?.available || false,
      downPaymentPercent: complex?.financing?.downPaymentPercent || 30,
      durationMonths: complex?.financing?.durationMonths || 48,
      interestRate: complex?.financing?.interestRate || 0,
      description: complex?.financing?.description || "",
    },
    apartmentTypes: complex?.apartmentTypes || [],
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState<Language>("az");

  const hasContent = (
    lang: Language,
    field:
      | "name"
      | "description"
      | "developerDescription"
      | "locationDescription",
  ) => {
    if (field === "name") {
      if (lang === "az") return !!formData.nameAz;
      if (lang === "ru") return !!formData.nameRu;
      if (lang === "en") return !!formData.name;
    } else if (field === "description") {
      if (lang === "az") return !!formData.descriptionAz;
      if (lang === "ru") return !!formData.descriptionRu;
      if (lang === "en") return !!formData.description;
    } else if (field === "developerDescription") {
      if (lang === "az") return !!formData.developerDescriptionAz;
      if (lang === "ru") return !!formData.developerDescriptionRu;
      if (lang === "en") return !!formData.developerDescription;
    } else if (field === "locationDescription") {
      if (lang === "az") return !!formData.locationDescriptionAz;
      if (lang === "ru") return !!formData.locationDescriptionRu;
      if (lang === "en") return !!formData.locationDescription;
    }
    return false;
  };

  const handleAddPlan = () => {
    setFormData((prev) => ({
      ...prev,
      apartmentTypes: [
        ...prev.apartmentTypes,
        {
          bedrooms: 1,
          sizeMin: 0,
          sizeMax: 0,
          priceMin: 0,
          priceMax: 0,
          imageUrl: "",
          bathrooms: 1,
          balcony: 0,
        },
      ],
    }));
  };

  const accordionItems = [
    {
      id: "basic",
      title: t("admin.basicInfoTitle"),
      subtitle: t("admin.basicInfoSubtitle"),
      tone: "indigo",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              {t("common.name")} <span className="text-red-500">*</span>
            </label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, "name")}
              accentColor="indigo"
            />
            {activeLanguage === "az" && (
              <Input
                type="text"
                value={formData.nameAz}
                onChange={(e) =>
                  setFormData({ ...formData, nameAz: e.target.value })
                }
                placeholder={t("admin.complexNamePlaceholderAz")}
                required
              />
            )}
            {activeLanguage === "ru" && (
              <Input
                type="text"
                value={formData.nameRu}
                onChange={(e) =>
                  setFormData({ ...formData, nameRu: e.target.value })
                }
                placeholder={t("admin.complexNamePlaceholderRu")}
              />
            )}
            {activeLanguage === "en" && (
              <Input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder={t("admin.complexNamePlaceholderEn")}
              />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label={t("admin.developer")}
              type="text"
              value={formData.developerName}
              onChange={(e) =>
                setFormData({ ...formData, developerName: e.target.value })
              }
              placeholder={t("admin.developerNamePlaceholder")}
            />
            <Select
              label={t("common.status")}
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as any })
              }
              options={[
                { value: "active", label: t("admin.active") },
                { value: "inactive", label: t("admin.inactive") },
                { value: "upcoming", label: t("admin.upcoming") },
                { value: "completed", label: t("admin.completed") },
              ]}
            />
            <Select
              label={t("admin.finishType")}
              value={formData.finishType}
              onChange={(e) =>
                setFormData({ ...formData, finishType: e.target.value })
              }
              options={[
                { value: "", label: t("common.select") },
                { value: "raw", label: t("admin.finishTypeRaw") },
                { value: "qara_suvaq", label: t("admin.finishTypePlaster") },
                {
                  value: "fully_finished",
                  label: t("admin.finishTypeFinished"),
                },
                { value: "both", label: t("admin.finishTypeBoth") },
              ]}
            />
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              {t("admin.aboutDeveloper")}
            </label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, "developerDescription")}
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
                if (lang === "az")
                  setFormData({ ...formData, developerDescriptionAz: value });
                if (lang === "ru")
                  setFormData({ ...formData, developerDescriptionRu: value });
                if (lang === "en")
                  setFormData({ ...formData, developerDescription: value });
              }}
              type="textarea"
              rows={4}
              placeholder={{
                az: t("admin.developerDescriptionPlaceholderAz"),
                ru: t("admin.developerDescriptionPlaceholderRu"),
                en: t("admin.developerDescriptionPlaceholderEn"),
              }}
            />
            <p className="text-xs text-gray-500 mt-2">
              {t("admin.developerDescriptionHelp")}
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-semibold text-gray-700 mb-4">
              {t("common.images")}
            </h4>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="min-w-0 space-y-2">
                <label className="block text-xs font-medium text-gray-600">
                  {t("admin.logo")}
                </label>
                <div className="min-w-0 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-4 px-5 py-4 sm:px-6 sm:pr-8">
                  <ImageUpload
                    label=""
                    value={formData.logoUrl ? [formData.logoUrl] : []}
                    onChange={(urls) =>
                      setFormData({ ...formData, logoUrl: urls[0] || "" })
                    }
                    multiple={false}
                  />
                </div>
                <p className="text-xs text-gray-500">{t("admin.logoHelp")}</p>
              </div>
              <div className="min-w-0 space-y-2">
                <label className="block text-xs font-medium text-gray-600">
                  {t("admin.coverImage")}
                </label>
                <div className="min-w-0 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-4 px-5 py-4 sm:px-6 sm:pr-8">
                  <ImageUpload
                    label=""
                    value={
                      formData.coverImageUrl ? [formData.coverImageUrl] : []
                    }
                    onChange={(urls) =>
                      setFormData({ ...formData, coverImageUrl: urls[0] || "" })
                    }
                    multiple={false}
                  />
                </div>
                <p className="text-xs text-gray-500">
                  {t("admin.coverImageHelp")}
                </p>
              </div>
              <div className="min-w-0 space-y-2">
                <label className="block text-xs font-medium text-gray-600">
                  {t("admin.gallery")}
                </label>
                <div className="min-w-0 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-4 px-5 py-4 sm:px-6 sm:pr-8">
                  <ImageUpload
                    label=""
                    value={formData.images}
                    onChange={(urls) =>
                      setFormData({ ...formData, images: urls })
                    }
                    multiple={true}
                    maxImages={30}
                  />
                </div>
                <p className="text-xs text-gray-500">
                  {t("admin.galleryMax", { count: 30 })}
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    // Business Application Linking (only show when editing an existing complex)
    ...(complex?.id
      ? [
          {
            id: "linking",
            title: t("admin.businessApplicationTitle"),
            subtitle: t("admin.businessApplicationSubtitle"),
            tone: "orange",
            icon: (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                />
              </svg>
            ),
            content: (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  {t("admin.businessApplicationDescription")}
                </p>

                {unlinkedApplications.length > 0 ? (
                  <div className="space-y-3">
                    <Select
                      label={t("admin.applicationToLink")}
                      value={selectedApplicationId}
                      onChange={(e) => setSelectedApplicationId(e.target.value)}
                      options={[
                        { value: "", label: t("admin.selectApplication") },
                        ...unlinkedApplications.map((app) => ({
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
                        {t("admin.linkApplication")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">
                      {t("admin.noResidentialApplications")}
                    </p>
                  </div>
                )}
              </div>
            ),
          },
        ]
      : []),
    {
      id: "location",
      title: t("admin.locationTitle"),
      subtitle: t("admin.locationSubtitle"),
      tone: "green",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label={t("common.city")}
              type="text"
              value={formData.city}
              onChange={(e) =>
                setFormData({ ...formData, city: e.target.value })
              }
              placeholder={t("admin.cityPlaceholder")}
            />
            <Input
              label={t("common.district")}
              type="text"
              value={formData.district}
              onChange={(e) =>
                setFormData({ ...formData, district: e.target.value })
              }
              placeholder={t("admin.districtPlaceholder")}
            />
            <div className="md:col-span-2">
              <Input
                label={t("common.address")}
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                placeholder={t("admin.addressPlaceholder")}
              />
            </div>
            <Input
              label={t("admin.latitude")}
              type="number"
              step="any"
              value={formData.lat}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  lat: parseFloat(e.target.value) || 0,
                })
              }
              placeholder={t("admin.latitudePlaceholder")}
              helperText={t("admin.coordinatesHelp")}
            />
            <Input
              label={t("admin.longitude")}
              type="number"
              step="any"
              value={formData.lng}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  lng: parseFloat(e.target.value) || 0,
                })
              }
              placeholder={t("admin.longitudePlaceholder")}
              helperText={t("admin.coordinatesHelp")}
            />
            <div className="md:col-span-2">
              <Input
                label={t("admin.nearbyLandmark")}
                type="text"
                value={formData.landmarkNearby}
                onChange={(e) =>
                  setFormData({ ...formData, landmarkNearby: e.target.value })
                }
                placeholder={t("admin.nearbyLandmarkPlaceholder")}
                helperText={t("admin.nearbyLandmarkHelp")}
              />
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              {t("admin.aboutLocation")}
            </label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, "locationDescription")}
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
                if (lang === "az")
                  setFormData({ ...formData, locationDescriptionAz: value });
                if (lang === "ru")
                  setFormData({ ...formData, locationDescriptionRu: value });
                if (lang === "en")
                  setFormData({ ...formData, locationDescription: value });
              }}
              type="textarea"
              rows={4}
              placeholder={{
                az: t("admin.locationDescriptionPlaceholderAz"),
                ru: t("admin.locationDescriptionPlaceholderRu"),
                en: t("admin.locationDescriptionPlaceholderEn"),
              }}
            />
            <p className="text-xs text-gray-500 mt-2">
              {t("admin.locationDescriptionHelp")}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "building",
      title: t("admin.buildingParamsTitle"),
      subtitle: t("admin.buildingParamsSubtitle"),
      tone: "purple",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <Input
            label={t("admin.totalBuildings")}
            type="number"
            min="0"
            value={formData.totalBuildings}
            onChange={(e) =>
              setFormData({
                ...formData,
                totalBuildings: parseInt(e.target.value) || 0,
              })
            }
            placeholder="0"
          />
          <Input
            label={t("admin.totalApartments")}
            type="number"
            min="0"
            value={formData.totalApartments}
            onChange={(e) =>
              setFormData({
                ...formData,
                totalApartments: parseInt(e.target.value) || 0,
              })
            }
            placeholder="0"
          />
          <Input
            label={t("admin.totalFloors")}
            type="text"
            value={formData.totalFloors}
            onChange={(e) =>
              setFormData({ ...formData, totalFloors: e.target.value })
            }
            placeholder="27-30"
            helperText={t("admin.rangeHelper", { example: "27-30" })}
          />
          <Input
            label={t("admin.elevatorsPerBlock")}
            type="number"
            min="0"
            value={formData.elevatorsPerBlock}
            onChange={(e) =>
              setFormData({
                ...formData,
                elevatorsPerBlock: parseInt(e.target.value) || 0,
              })
            }
            placeholder="0"
          />
          <Input
            label={t("admin.apartmentsPerFloor")}
            type="text"
            value={formData.apartmentsPerFloor}
            onChange={(e) =>
              setFormData({ ...formData, apartmentsPerFloor: e.target.value })
            }
            placeholder="4-6"
            helperText={t("admin.rangeHelper", { example: "4-6" })}
          />
          <Input
            label={t("admin.completionYear")}
            type="number"
            min="2000"
            max="2100"
            value={formData.completionYear}
            onChange={(e) =>
              setFormData({
                ...formData,
                completionYear:
                  parseInt(e.target.value) || new Date().getFullYear(),
              })
            }
            placeholder={new Date().getFullYear().toString()}
          />
        </div>
      ),
    },
    {
      id: "pricing",
      title: t("admin.pricingTitle"),
      subtitle: t("admin.pricingSubtitle"),
      tone: "yellow",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t("admin.priceMin")}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMin}
            onChange={(e) =>
              setFormData({
                ...formData,
                priceRangeMin: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="50000"
            helperText={t("admin.priceMinHelp")}
          />
          <Input
            label={t("admin.priceMax")}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMax}
            onChange={(e) =>
              setFormData({
                ...formData,
                priceRangeMax: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="200000"
            helperText={t("admin.priceMaxHelp")}
          />
        </div>
      ),
    },
    {
      id: "contact",
      title: t("admin.contactTitle"),
      subtitle: t("admin.contactSubtitle"),
      tone: "indigo",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t("admin.contactPhone")}
            type="text"
            value={formData.contactPhone}
            onChange={(e) =>
              setFormData({ ...formData, contactPhone: e.target.value })
            }
            placeholder={t("admin.contactPhonePlaceholder")}
          />
          <Input
            label={t("common.email")}
            type="email"
            value={formData.contactEmail}
            onChange={(e) =>
              setFormData({ ...formData, contactEmail: e.target.value })
            }
            placeholder={t("admin.contactEmailPlaceholder")}
          />
          <Input
            label={t("admin.workingHours")}
            type="text"
            value={formData.workingHours}
            onChange={(e) =>
              setFormData({ ...formData, workingHours: e.target.value })
            }
            placeholder={t("admin.workingHoursPlaceholder")}
          />
          <Input
            label={t("admin.mainOfficeAddress")}
            type="text"
            value={formData.mainOfficeAddress}
            onChange={(e) =>
              setFormData({ ...formData, mainOfficeAddress: e.target.value })
            }
            placeholder={t("admin.mainOfficeAddressPlaceholder")}
          />
          <div className="md:col-span-2">
            <Input
              label={t("admin.salesOfficeAddress")}
              type="text"
              value={formData.salesOfficeAddress}
              onChange={(e) =>
                setFormData({ ...formData, salesOfficeAddress: e.target.value })
              }
              placeholder={t("admin.salesOfficeAddressPlaceholder")}
            />
          </div>
        </div>
      ),
    },
    {
      id: "description",
      title: t("admin.descriptionTitle"),
      subtitle: t("admin.descriptionSubtitle"),
      tone: "pink",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h7"
          />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              {t("common.description")}
            </label>
            <LanguageTabs
              activeLanguage={activeLanguage}
              onLanguageChange={setActiveLanguage}
              hasContent={(lang) => hasContent(lang, "description")}
              accentColor="pink"
            />
            {activeLanguage === "az" && (
              <Input
                type="textarea"
                rows={4}
                value={formData.descriptionAz}
                onChange={(e) =>
                  setFormData({ ...formData, descriptionAz: e.target.value })
                }
                placeholder={t("admin.complexDescriptionPlaceholderAz")}
              />
            )}
            {activeLanguage === "ru" && (
              <Input
                type="textarea"
                rows={4}
                value={formData.descriptionRu}
                onChange={(e) =>
                  setFormData({ ...formData, descriptionRu: e.target.value })
                }
                placeholder={t("admin.complexDescriptionPlaceholderRu")}
              />
            )}
            {activeLanguage === "en" && (
              <Input
                type="textarea"
                rows={4}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder={t("admin.complexDescriptionPlaceholderEn")}
              />
            )}
          </div>

          <Input
            label={t("admin.amenities")}
            type="text"
            value={formData.amenities}
            onChange={(e) =>
              setFormData({ ...formData, amenities: e.target.value })
            }
            placeholder={t("admin.amenitiesPlaceholder")}
            helperText={t("admin.commaSeparatedHelper")}
          />
          <Input
            label={t("admin.features")}
            type="text"
            value={formData.features}
            onChange={(e) =>
              setFormData({ ...formData, features: e.target.value })
            }
            placeholder={t("admin.featuresPlaceholder")}
            helperText={t("admin.commaSeparatedHelper")}
          />
        </div>
      ),
    },
    {
      id: "financing",
      title: t("admin.financingTitle"),
      subtitle: t("admin.financingSubtitle"),
      tone: "emerald",
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      ),
      content: (
        <div className="space-y-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <Checkbox
              checked={formData.financing.available}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  financing: {
                    ...formData.financing,
                    available: e.target.checked,
                  },
                })
              }
              label={t("admin.financingAvailable")}
              className="items-center"
            />
          </div>

          {formData.financing.available && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <Input
                label={t("admin.downPaymentPercent")}
                type="number"
                value={formData.financing.downPaymentPercent}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      downPaymentPercent: parseInt(e.target.value) || 0,
                    },
                  })
                }
                min="0"
                max="100"
                placeholder="30"
                helperText={t("admin.percentRangeHelper")}
              />
              <Input
                label={t("admin.durationMonths")}
                type="number"
                value={formData.financing.durationMonths}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      durationMonths: parseInt(e.target.value) || 0,
                    },
                  })
                }
                min="1"
                placeholder="48"
                helperText={t("admin.durationMonthsHelp")}
              />
              <Input
                label={t("admin.interestRate")}
                type="number"
                step="0.1"
                value={formData.financing.interestRate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      interestRate: parseFloat(e.target.value) || 0,
                    },
                  })
                }
                min="0"
                placeholder="0"
                helperText={t("admin.interestRateHelp")}
              />
              <Input
                label={t("common.description")}
                type="text"
                value={formData.financing.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      description: e.target.value,
                    },
                  })
                }
                placeholder={t("admin.financingDescriptionPlaceholder")}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      id: "plans",
      title: t("admin.plansTitle"),
      subtitle: t("admin.plansSubtitle"),
      tone: "cyan",
      collapsible: false,
      icon: (
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
          />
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
          {t("admin.addPlan")}
        </Button>
      ),
      content: (
        <div className="space-y-3">
          {formData.apartmentTypes.map((plan, index) => {
            const isExpanded = !collapsedPlans.has(index);
            return (
              <div
                key={index}
                className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50/50 hover:border-cyan-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => togglePlanExpanded(index)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-100/50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronUpIcon className="w-4 h-4 text-gray-500 shrink-0" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4 text-gray-500 shrink-0" />
                    )}
                    <Badge variant="info" size="sm">
                      Plan #{index + 1}
                    </Badge>
                    {plan.bedrooms > 0 && (
                      <span className="text-xs text-gray-500">
                        {plan.bedrooms} {t("admin.roomsCount")}
                        {((plan.sizeMin != null && plan.sizeMin > 0) ||
                          (plan.sizeMax != null && plan.sizeMax > 0)) && (
                          <>
                            {" "}
                            · {plan.sizeMin ?? 0}-{plan.sizeMax ?? 0} m²
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    icon={<DeleteIcon className="w-4 h-4" />}
                    iconOnly
                    tooltip={t("common.delete")}
                    ariaLabel={t("common.delete")}
                    className="shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePlan(index);
                    }}
                  />
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-gray-200 bg-white">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-3">
                      <Input
                        label={t("admin.roomsCount")}
                        type="number"
                        min="1"
                        value={plan.bedrooms}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            bedrooms: parseInt(e.target.value) || 1,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="1"
                        required
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.minAreaM2")}
                        type="number"
                        step="0.01"
                        min="0"
                        value={plan.sizeMin || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            sizeMin: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.maxAreaM2")}
                        type="number"
                        step="0.01"
                        min="0"
                        value={plan.sizeMax || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            sizeMax: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.bathrooms")}
                        type="number"
                        min="0"
                        value={plan.bathrooms || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            bathrooms: parseInt(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="1"
                        className="py-1.5 px-3 text-sm"
                      />
                    </div>
                    {/* Eyvan, Min qiymət, Max qiymət - one row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3">
                      <Input
                        label={t("admin.balcony")}
                        type="number"
                        min="0"
                        value={plan.balcony || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            balcony: parseInt(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                      <Input
                        label={t("admin.minPriceAzn")}
                        type="number"
                        step="1000"
                        min="0"
                        value={plan.priceMin || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            priceMin: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                      <Input
                        label={t("admin.maxPriceAzn")}
                        type="number"
                        step="1000"
                        min="0"
                        value={plan.priceMax || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            priceMax: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                    </div>

                    <div className="mt-2 pt-3 border-t border-gray-100">
                      <ImageUpload
                        label={t("admin.planImage")}
                        value={plan.imageUrl ? [plan.imageUrl] : []}
                        onChange={(urls) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            imageUrl: urls[0] || "",
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        multiple={false}
                        compact
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add plan button at bottom - always visible when at least one plan exists */}
          {formData.apartmentTypes.length > 0 && (
            <div className="pt-2 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<PlusIcon className="w-4 h-4" />}
                onClick={handleAddPlan}
                className="w-full"
              >
                {t("admin.addPlan")}
              </Button>
            </div>
          )}

          {formData.apartmentTypes.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
                  />
                </svg>
              </div>
              <p className="text-sm text-gray-500 font-medium">
                {t("admin.noPlansAdded")}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {t("admin.clickAddPlanButton")}
              </p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={<PlusIcon className="w-4 h-4" />}
                onClick={handleAddPlan}
                className="mt-3"
              >
                {t("admin.addPlan")}
              </Button>
            </div>
          )}
        </div>
      ),
    },
  ];

  /** Coerce value to number for API; omit if invalid/empty */
  const toNumber = (v: unknown): number | undefined => {
    if (v === "" || v === null || v === undefined) return undefined;
    const n = Number(v);
    return isNaN(n) ? undefined : n;
  };

  /** Parse totalFloors: supports "27", "27-30" (takes first), or number */
  const parseTotalFloors = (
    v: string | number | undefined,
  ): number | undefined => {
    if (v === "" || v === null || v === undefined) return undefined;
    if (typeof v === "number") return isNaN(v) ? undefined : v;
    const s = String(v).trim();
    if (!s) return undefined;
    const first = s.includes("-") ? s.split("-")[0].trim() : s;
    const n = Number(first);
    return isNaN(n) ? undefined : n;
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Upload files and import external URLs before submit
      const resolved = await prepareResidentialComplexImages({
        logoUrl: formData.logoUrl,
        coverImageUrl: formData.coverImageUrl,
        images: formData.images,
        apartmentTypes: formData.apartmentTypes,
      });

      const submitData: any = {
        ...formData,
        amenities: (formData.amenities || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        features: (formData.features || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        coverImageUrl:
          resolved.coverImageUrl ||
          (resolved.images?.length > 0 ? resolved.images[0] : ""),
        images: resolved.images,
        logoUrl: resolved.logoUrl,
        apartmentTypes: resolved.apartmentTypes.filter(
          (plan) => plan.bedrooms > 0,
        ),
        // API expects numbers; coerce from form (inputs may be strings)
        lat: toNumber(formData.lat) ?? 0,
        lng: toNumber(formData.lng) ?? 0,
        totalFloors: parseTotalFloors(formData.totalFloors),
        priceRangeMin: toNumber(formData.priceRangeMin) ?? 0,
        priceRangeMax: toNumber(formData.priceRangeMax) ?? 0,
      };

      await onSubmit(submitData);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={true} onClose={onClose} title={title} size="xl">
      <div className="space-y-1 mb-4">
        <p className="text-sm text-gray-600">
          {t("admin.fillAllRequiredInfo")}
        </p>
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
          {complex?.id && hasOwner && entityStatus === "draft" && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleSendToOwner}
              disabled={isSubmitting || sendingToOwner}
              isLoading={sendingToOwner}
            >
              {t("admin.sendToOwnerForReview")}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            icon={<SaveIcon className="w-4 h-4" />}
          >
            {t("admin.saveButton")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
