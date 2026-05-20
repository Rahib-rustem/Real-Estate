import { Input } from "@/shared/components";
import type { ComplexModalSectionProps } from "../sectionProps";

export function BuildingSection({
  t,
  formData,
  setFormData,
}: ComplexModalSectionProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <Input
        label={t("admin.totalBuildings")}
        type="number"
        min="0"
        value={formData.totalBuildings}
        onChange={(e) =>
          setFormData({
            ...formData,
            totalBuildings: parseInt(e.target.value) || 0,
          })
        }
        placeholder="0"
      />
      <Input
        label={t("admin.totalApartments")}
        type="number"
        min="0"
        value={formData.totalApartments}
        onChange={(e) =>
          setFormData({
            ...formData,
            totalApartments: parseInt(e.target.value) || 0,
          })
        }
        placeholder="0"
      />
      <Input
        label={t("admin.totalFloors")}
        type="text"
        value={formData.totalFloors}
        onChange={(e) =>
          setFormData({ ...formData, totalFloors: e.target.value })
        }
        placeholder="27-30"
        helperText={t("admin.rangeHelper", { example: "27-30" })}
      />
      <Input
        label={t("admin.elevatorsPerBlock")}
        type="number"
        min="0"
        value={formData.elevatorsPerBlock}
        onChange={(e) =>
          setFormData({
            ...formData,
            elevatorsPerBlock: parseInt(e.target.value) || 0,
          })
        }
        placeholder="0"
      />
      <Input
        label={t("admin.apartmentsPerFloor")}
        type="text"
        value={formData.apartmentsPerFloor}
        onChange={(e) =>
          setFormData({ ...formData, apartmentsPerFloor: e.target.value })
        }
        placeholder="4-6"
        helperText={t("admin.rangeHelper", { example: "4-6" })}
      />
      <Input
        label={t("admin.completionYear")}
        type="number"
        min="2000"
        max="2100"
        value={formData.completionYear}
        onChange={(e) =>
          setFormData({
            ...formData,
            completionYear:
              parseInt(e.target.value) || new Date().getFullYear(),
          })
        }
        placeholder={new Date().getFullYear().toString()}
      />
    </div>
  );
}
