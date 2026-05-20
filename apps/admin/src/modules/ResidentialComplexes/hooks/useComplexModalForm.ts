import { useCallback, useEffect, useState } from "react";
import type {
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
} from "@/api/residentialApi";
import type { Language } from "@/shared/components/LanguageTabs";
import { prepareResidentialComplexImages } from "@/shared/utils/prepareEntityImages";
import { buildComplexSubmitPayload } from "../mappers/buildComplexSubmitPayload";
import {
  hasComplexFormLangContent,
  type ComplexFormLangField,
} from "../methods/hasComplexFormLangContent";
import type { ComplexModalProps } from "../models/index";
import { getInitialComplexFormData } from "../models/complex-form.types";

export function useComplexModalForm({
  complex,
  onSubmit,
}: Pick<ComplexModalProps, "complex" | "onSubmit">) {
  const [formData, setFormData] = useState(() => getInitialComplexFormData(complex));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeLanguage, setActiveLanguage] = useState<Language>("az");
  const [collapsedPlans, setCollapsedPlans] = useState<Set<number>>(new Set());

  useEffect(() => {
    const count = formData.apartmentTypes.length;
    if (count > 0) {
      setCollapsedPlans(new Set(Array.from({ length: count }, (_, i) => i)));
    } else {
      setCollapsedPlans(new Set());
    }
  }, [complex?.id]);

  const hasContent = useCallback(
    (lang: Language, field: ComplexFormLangField) =>
      hasComplexFormLangContent(formData, lang, field),
    [formData],
  );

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const resolved = await prepareResidentialComplexImages({
        logoUrl: formData.logoUrl,
        coverImageUrl: formData.coverImageUrl,
        images: formData.images,
        apartmentTypes: formData.apartmentTypes,
      });

      const submitData = buildComplexSubmitPayload(formData, resolved);
      await onSubmit(
        submitData as CreateResidentialComplexDto | UpdateResidentialComplexDto,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    formData,
    setFormData,
    isSubmitting,
    activeLanguage,
    setActiveLanguage,
    hasContent,
    collapsedPlans,
    togglePlanExpanded,
    onDeletePlan,
    handleAddPlan,
    handleSubmit,
  };
}
