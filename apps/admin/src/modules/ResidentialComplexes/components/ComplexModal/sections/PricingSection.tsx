import {
  Input,
} from "@/shared/components";
import type { ComplexModalSectionProps } from "../sectionProps";

export function PricingSection({
  t,
    formData,
    setFormData,
}: ComplexModalSectionProps) {
  return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label={t("admin.priceMin")}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMin}
            onChange={(e) =>
              setFormData({
                ...formData,
                priceRangeMin: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="50000"
            helperText={t("admin.priceMinHelp")}
          />
          <Input
            label={t("admin.priceMax")}
            type="number"
            min="0"
            step="1000"
            value={formData.priceRangeMax}
            onChange={(e) =>
              setFormData({
                ...formData,
                priceRangeMax: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="200000"
            helperText={t("admin.priceMaxHelp")}
          />
        </div>
  );
}
