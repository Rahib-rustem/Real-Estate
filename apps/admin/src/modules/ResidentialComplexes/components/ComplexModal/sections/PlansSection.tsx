import {
  Button,
  Input,
  Badge,
  PlusIcon,
  DeleteIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "@/shared/components";
import { ImageUpload } from "@/shared/components/ImageUpload";
import type { ComplexModalSectionProps } from "../sectionProps";

export function PlansSection({
  t,
    formData,
    setFormData,
    collapsedPlans,
    togglePlanExpanded,
    onDeletePlan,
    handleAddPlan,
}: ComplexModalSectionProps) {
  return (
        <div className="space-y-3">
          {formData.apartmentTypes.map((plan, index) => {
            const isExpanded = !collapsedPlans.has(index);
            return (
              <div
                key={index}
                className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50/50 hover:border-cyan-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => togglePlanExpanded(index)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-gray-100/50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronUpIcon className="w-4 h-4 text-gray-500 shrink-0" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4 text-gray-500 shrink-0" />
                    )}
                    <Badge variant="info" size="sm">
                      Plan #{index + 1}
                    </Badge>
                    {plan.bedrooms > 0 && (
                      <span className="text-xs text-gray-500">
                        {plan.bedrooms} {t("admin.roomsCount")}
                        {((plan.sizeMin != null && plan.sizeMin > 0) ||
                          (plan.sizeMax != null && plan.sizeMax > 0)) && (
                          <>
                            {" "}
                            · {plan.sizeMin ?? 0}-{plan.sizeMax ?? 0} m²
                          </>
                        )}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    icon={<DeleteIcon className="w-4 h-4" />}
                    iconOnly
                    tooltip={t("common.delete")}
                    ariaLabel={t("common.delete")}
                    className="shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePlan(index);
                    }}
                  />
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-gray-200 bg-white">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-3">
                      <Input
                        label={t("admin.roomsCount")}
                        type="number"
                        min="1"
                        value={plan.bedrooms}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            bedrooms: parseInt(e.target.value) || 1,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="1"
                        required
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.minAreaM2")}
                        type="number"
                        step="0.01"
                        min="0"
                        value={plan.sizeMin || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            sizeMin: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.maxAreaM2")}
                        type="number"
                        step="0.01"
                        min="0"
                        value={plan.sizeMax || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            sizeMax: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm"
                      />
                      <Input
                        label={t("admin.bathrooms")}
                        type="number"
                        min="0"
                        value={plan.bathrooms || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            bathrooms: parseInt(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="1"
                        className="py-1.5 px-3 text-sm"
                      />
                    </div>
                    {/* Eyvan, Min qiymət, Max qiymət - one row */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3">
                      <Input
                        label={t("admin.balcony")}
                        type="number"
                        min="0"
                        value={plan.balcony || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            balcony: parseInt(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                      <Input
                        label={t("admin.minPriceAzn")}
                        type="number"
                        step="1000"
                        min="0"
                        value={plan.priceMin || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            priceMin: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                      <Input
                        label={t("admin.maxPriceAzn")}
                        type="number"
                        step="1000"
                        min="0"
                        value={plan.priceMax || ""}
                        onChange={(e) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            priceMax: parseFloat(e.target.value) || 0,
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        placeholder="0"
                        className="py-1.5 px-3 text-sm min-w-0"
                      />
                    </div>

                    <div className="mt-2 pt-3 border-t border-gray-100">
                      <ImageUpload
                        label={t("admin.planImage")}
                        value={plan.imageUrl ? [plan.imageUrl] : []}
                        onChange={(urls) => {
                          const newPlans = [...formData.apartmentTypes];
                          newPlans[index] = {
                            ...plan,
                            imageUrl: urls[0] || "",
                          };
                          setFormData({
                            ...formData,
                            apartmentTypes: newPlans,
                          });
                        }}
                        multiple={false}
                        compact
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Add plan button at bottom - always visible when at least one plan exists */}
          {formData.apartmentTypes.length > 0 && (
            <div className="pt-2 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<PlusIcon className="w-4 h-4" />}
                onClick={handleAddPlan}
                className="w-full"
              >
                {t("admin.addPlan")}
              </Button>
            </div>
          )}

          {formData.apartmentTypes.length === 0 && (
            <div className="text-center py-8">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg
                  className="w-6 h-6 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"
                  />
                </svg>
              </div>
              <p className="text-sm text-gray-500 font-medium">
                {t("admin.noPlansAdded")}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {t("admin.clickAddPlanButton")}
              </p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={<PlusIcon className="w-4 h-4" />}
                onClick={handleAddPlan}
                className="mt-3"
              >
                {t("admin.addPlan")}
              </Button>
            </div>
          )}
        </div>
  );
}
