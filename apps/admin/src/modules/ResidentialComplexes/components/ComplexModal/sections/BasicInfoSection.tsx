import {
  Input,
  Select,
} from "@/shared/components";
import { ImageUpload } from "@/shared/components/ImageUpload";
import { LanguageTabs, LanguageInputField } from "@/shared/components/LanguageTabs";
import type { ComplexModalSectionProps } from "../sectionProps";

export function BasicInfoSection({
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
  );
}
