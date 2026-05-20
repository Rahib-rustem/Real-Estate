import type { Language } from "@/shared/components/LanguageTabs";
import type { ComplexFormData } from "../models/complex-form.types";

export type ComplexFormLangField =
  | "name"
  | "description"
  | "developerDescription"
  | "locationDescription";

export function hasComplexFormLangContent(
  formData: ComplexFormData,
  lang: Language,
  field: ComplexFormLangField,
): boolean {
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
}
