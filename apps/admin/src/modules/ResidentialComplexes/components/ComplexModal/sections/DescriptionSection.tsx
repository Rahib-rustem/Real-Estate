import {
  Input,
} from "@/shared/components";
import { LanguageTabs } from "@/shared/components/LanguageTabs";
import type { ComplexModalSectionProps } from "../sectionProps";

export function DescriptionSection({
  t,
    formData,
    setFormData,
    activeLanguage,
    setActiveLanguage,
    hasContent,
}: ComplexModalSectionProps) {
  return (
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
  );
}
