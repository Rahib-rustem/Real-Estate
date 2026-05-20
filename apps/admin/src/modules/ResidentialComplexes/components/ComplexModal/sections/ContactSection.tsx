import {
  Input,
} from "@/shared/components";
import type { ComplexModalSectionProps } from "../sectionProps";

export function ContactSection({
  t,
    formData,
    setFormData,
}: ComplexModalSectionProps) {
  return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t("admin.contactPhone")}
            type="text"
            value={formData.contactPhone}
            onChange={(e) =>
              setFormData({ ...formData, contactPhone: e.target.value })
            }
            placeholder={t("admin.contactPhonePlaceholder")}
          />
          <Input
            label={t("common.email")}
            type="email"
            value={formData.contactEmail}
            onChange={(e) =>
              setFormData({ ...formData, contactEmail: e.target.value })
            }
            placeholder={t("admin.contactEmailPlaceholder")}
          />
          <Input
            label={t("admin.workingHours")}
            type="text"
            value={formData.workingHours}
            onChange={(e) =>
              setFormData({ ...formData, workingHours: e.target.value })
            }
            placeholder={t("admin.workingHoursPlaceholder")}
          />
          <Input
            label={t("admin.mainOfficeAddress")}
            type="text"
            value={formData.mainOfficeAddress}
            onChange={(e) =>
              setFormData({ ...formData, mainOfficeAddress: e.target.value })
            }
            placeholder={t("admin.mainOfficeAddressPlaceholder")}
          />
          <div className="md:col-span-2">
            <Input
              label={t("admin.salesOfficeAddress")}
              type="text"
              value={formData.salesOfficeAddress}
              onChange={(e) =>
                setFormData({ ...formData, salesOfficeAddress: e.target.value })
              }
              placeholder={t("admin.salesOfficeAddressPlaceholder")}
            />
          </div>
        </div>
  );
}
