import { Button, PlusIcon, type AccordionItem } from "@/shared/components";
import type { ComplexModalSectionProps } from "./sectionProps";
import { BasicInfoSection } from "./sections/BasicInfoSection";
import { BuildingSection } from "./sections/BuildingSection";
import { ContactSection } from "./sections/ContactSection";
import { DescriptionSection } from "./sections/DescriptionSection";
import { FinancingSection } from "./sections/FinancingSection";
import { LinkingSection } from "./sections/LinkingSection";
import { LocationSection } from "./sections/LocationSection";
import { PlansSection } from "./sections/PlansSection";
import { PricingSection } from "./sections/PricingSection";

export function buildComplexModalAccordion(
  props: ComplexModalSectionProps,
): AccordionItem[] {
  const { t, complex, handleAddPlan } = props;

  const items: AccordionItem[] = [
    {
      id: "basic",
      title: t("admin.basicInfoTitle"),
      subtitle: t("admin.basicInfoSubtitle"),
      tone: "indigo",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      content: <BasicInfoSection {...props} />,
    },
    {
      id: "location",
      title: t("admin.locationTitle"),
      subtitle: t("admin.locationSubtitle"),
      tone: "green",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      content: <LocationSection {...props} />,
    },
    {
      id: "building",
      title: t("admin.buildingParamsTitle"),
      subtitle: t("admin.buildingParamsSubtitle"),
      tone: "purple",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
      content: <BuildingSection {...props} />,
    },
    {
      id: "pricing",
      title: t("admin.pricingTitle"),
      subtitle: t("admin.pricingSubtitle"),
      tone: "yellow",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      content: <PricingSection {...props} />,
    },
    {
      id: "contact",
      title: t("admin.contactTitle"),
      subtitle: t("admin.contactSubtitle"),
      tone: "indigo",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      content: <ContactSection {...props} />,
    },
    {
      id: "description",
      title: t("admin.descriptionTitle"),
      subtitle: t("admin.descriptionSubtitle"),
      tone: "pink",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      content: <DescriptionSection {...props} />,
    },
    {
      id: "financing",
      title: t("admin.financingTitle"),
      subtitle: t("admin.financingSubtitle"),
      tone: "emerald",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
      content: <FinancingSection {...props} />,
    },
    {
      id: "plans",
      title: t("admin.plansTitle"),
      subtitle: t("admin.plansSubtitle"),
      tone: "cyan",
      collapsible: false,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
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
      content: <PlansSection {...props} />,
    },
  ];

  if (complex?.id) {
    items.splice(1, 0, {
      id: "linking",
      title: t("admin.businessApplicationTitle"),
      subtitle: t("admin.businessApplicationSubtitle"),
      tone: "orange",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
      content: <LinkingSection {...props} />,
    });
  }

  return items;
}
