import { useState } from "react";
import {
  useGetUnlinkedApplicationsQuery,
  useLinkApplicationToEntityMutation,
} from "@/api/businessApplicationsApi";
import { useToast } from "@/shared/contexts/ToastContext";
import { useI18n } from "@/shared/contexts/I18nContext";

export function useComplexModalLinking(complexId?: string) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [selectedApplicationId, setSelectedApplicationId] = useState("");

  const { data: unlinkedApps = [], refetch: refetchUnlinked } =
    useGetUnlinkedApplicationsQuery(undefined, { skip: !complexId });

  const unlinkedApplications = unlinkedApps.filter(
    (app) => app.serviceType === "residential_complex",
  );

  const [linkApplicationToEntity, { isLoading: linkingApplication }] =
    useLinkApplicationToEntityMutation();

  async function handleLinkApplication() {
    if (!complexId || !selectedApplicationId) return;

    try {
      await linkApplicationToEntity({
        applicationId: selectedApplicationId,
        entityId: complexId,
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

  return {
    selectedApplicationId,
    setSelectedApplicationId,
    unlinkedApplications,
    handleLinkApplication,
    linkingApplication,
  };
}
