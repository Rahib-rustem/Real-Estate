import {
  Input,
  Checkbox,
} from "@/shared/components";
import type { ComplexModalSectionProps } from "../sectionProps";

export function FinancingSection({
  t,
    formData,
    setFormData,
}: ComplexModalSectionProps) {
  return (
        <div className="space-y-5">
          <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <Checkbox
              checked={formData.financing.available}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  financing: {
                    ...formData.financing,
                    available: e.target.checked,
                  },
                })
              }
              label={t("admin.financingAvailable")}
              className="items-center"
            />
          </div>

          {formData.financing.available && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <Input
                label={t("admin.downPaymentPercent")}
                type="number"
                value={formData.financing.downPaymentPercent}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      downPaymentPercent: parseInt(e.target.value) || 0,
                    },
                  })
                }
                min="0"
                max="100"
                placeholder="30"
                helperText={t("admin.percentRangeHelper")}
              />
              <Input
                label={t("admin.durationMonths")}
                type="number"
                value={formData.financing.durationMonths}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      durationMonths: parseInt(e.target.value) || 0,
                    },
                  })
                }
                min="1"
                placeholder="48"
                helperText={t("admin.durationMonthsHelp")}
              />
              <Input
                label={t("admin.interestRate")}
                type="number"
                step="0.1"
                value={formData.financing.interestRate}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      interestRate: parseFloat(e.target.value) || 0,
                    },
                  })
                }
                min="0"
                placeholder="0"
                helperText={t("admin.interestRateHelp")}
              />
              <Input
                label={t("common.description")}
                type="text"
                value={formData.financing.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    financing: {
                      ...formData.financing,
                      description: e.target.value,
                    },
                  })
                }
                placeholder={t("admin.financingDescriptionPlaceholder")}
              />
            </div>
          )}
        </div>
  );
}
