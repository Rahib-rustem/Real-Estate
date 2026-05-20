import type { Dispatch, SetStateAction } from "react";
import type { Language } from "@/shared/components/LanguageTabs";
import type { ResidentialComplex } from "@/api/residentialApi";
import type { ComplexFormData } from "../../models/complex-form.types";
import type { ComplexFormLangField } from "../../methods/hasComplexFormLangContent";

export interface ComplexModalSectionProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  formData: ComplexFormData;
  setFormData: Dispatch<SetStateAction<ComplexFormData>>;
  activeLanguage: Language;
  setActiveLanguage: (lang: Language) => void;
  hasContent: (lang: Language, field: ComplexFormLangField) => boolean;
  complex?: ResidentialComplex;
  collapsedPlans: Set<number>;
  togglePlanExpanded: (index: number) => void;
  onDeletePlan: (index: number) => void;
  handleAddPlan: () => void;
  selectedApplicationId: string;
  setSelectedApplicationId: (id: string) => void;
  unlinkedApplications: Array<{
    id: string;
    companyName: string;
    name: string;
    mobileNumber: string;
  }>;
  handleLinkApplication: () => Promise<void>;
  linkingApplication: boolean;
}
