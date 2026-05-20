import { useSetEntityStatusMutation } from "@/api/businessApplicationsApi";
import { useToast } from "@/shared/contexts/ToastContext";
import { useI18n } from "@/shared/contexts/I18nContext";
import {
  Accordion,
  Button,
  Modal,
  SaveIcon,
} from "@/shared/components";
import type { ComplexModalProps } from "../../models/index";
import { buildComplexModalAccordion } from "./buildComplexModalAccordion";
import { useComplexModalForm } from "../../hooks/useComplexModalForm";
import { useComplexModalLinking } from "../../hooks/useComplexModalLinking";

export function ComplexModal({
  complex,
  onClose,
  onSubmit,
  title,
}: ComplexModalProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const entityStatus = (complex as { entityStatus?: string })?.entityStatus || "active";
  const hasOwner = !!(complex as { ownerId?: string })?.ownerId;

  const form = useComplexModalForm({ complex, onSubmit });
  const linking = useComplexModalLinking(complex?.id);

  const [setEntityStatus, { isLoading: sendingToOwner }] =
    useSetEntityStatusMutation();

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

  const {
    formData,
    setFormData,
    activeLanguage,
    setActiveLanguage,
    hasContent,
    collapsedPlans,
    togglePlanExpanded,
    onDeletePlan,
    handleAddPlan,
  } = form;

  const sectionProps = {
    t,
    complex,
    formData,
    setFormData,
    activeLanguage,
    setActiveLanguage,
    hasContent,
    collapsedPlans,
    togglePlanExpanded,
    onDeletePlan,
    handleAddPlan,
    ...linking,
  };

  const accordionItems = buildComplexModalAccordion(sectionProps);

  return (
    <Modal isOpen={true} onClose={onClose} title={title} size="xl">
      <div className="space-y-1 mb-4">
        <p className="text-sm text-gray-600">
          {t("admin.fillAllRequiredInfo")}
        </p>
      </div>
      <form onSubmit={form.handleSubmit} className="flex flex-col">
        <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
          <Accordion
            items={accordionItems}
            defaultExpandedIds={accordionItems.map((item) => item.id)}
          />
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200 mt-6">
          {complex?.id && hasOwner && entityStatus === "draft" && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleSendToOwner}
              disabled={form.isSubmitting || sendingToOwner}
              isLoading={sendingToOwner}
            >
              {t("admin.sendToOwnerForReview")}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={form.isSubmitting}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={form.isSubmitting}
            isLoading={form.isSubmitting}
            icon={<SaveIcon className="w-4 h-4" />}
          >
            {t("admin.saveButton")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
