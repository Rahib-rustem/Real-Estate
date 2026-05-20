import {
  Input,
} from "@/shared/components";
import { LanguageTabs, LanguageInputField } from "@/shared/components/LanguageTabs";
import type { ComplexModalSectionProps } from "../sectionProps";

export function LocationSection({
  t,
    formData,
    setFormData,
    activeLanguage,
    setActiveLanguage,
    hasContent,
}: ComplexModalSectionProps) {
  return (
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
  );
}
