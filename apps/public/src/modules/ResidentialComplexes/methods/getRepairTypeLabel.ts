type Translate = (key: string) => string;
import type { ListingResponse } from "@/lib/apartments-shared";
import type { PlanItem } from "../models/plan.types";

/** Pure label helper — used by detail UI (not inside a hook). */
export function getRepairTypeLabel(
  t: Translate,
  finishType: string | undefined,
  listing?: ListingResponse,
  planItem?: PlanItem,
): string {
  if (planItem?.isFromApartmentType) {
    if (finishType === "qara_suvaq") return t("complexDetail.finishBlackPlaster");
    if (finishType === "fully_finished") return t("complexDetail.finishFullyFinished");
    if (finishType === "raw") return t("complexDetail.finishRaw");
    return t("complexDetail.finishWhitePlaster");
  }

  const renovationStatus = listing?.propertyDetails?.renovationStatus;
  if (renovationStatus === "renovated") return t("complexDetail.renovated");
  if (renovationStatus === "not_renovated") {
    if (finishType === "qara_suvaq") return t("complexDetail.finishBlackPlaster");
    return t("complexDetail.finishWhitePlaster");
  }

  if (finishType === "rough" || finishType === "qara_suvaq") {
    return t("complexDetail.finishBlackPlaster");
  }
  if (finishType === "fully_finished") return t("complexDetail.finishFullyFinished");
  return t("complexDetail.finishWhitePlaster");
}
