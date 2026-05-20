import {
  Button,
  Select,
} from "@/shared/components";
import type { ComplexModalSectionProps } from "../sectionProps";

export function LinkingSection({
  t,
    selectedApplicationId,
    setSelectedApplicationId,
    unlinkedApplications,
    handleLinkApplication,
    linkingApplication,
}: ComplexModalSectionProps) {
  return (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  {t("admin.businessApplicationDescription")}
                </p>

                {unlinkedApplications.length > 0 ? (
                  <div className="space-y-3">
                    <Select
                      label={t("admin.applicationToLink")}
                      value={selectedApplicationId}
                      onChange={(e) => setSelectedApplicationId(e.target.value)}
                      options={[
                        { value: "", label: t("admin.selectApplication") },
                        ...unlinkedApplications.map((app) => ({
                          value: app.id,
                          label: `${app.companyName} - ${app.name} (${app.mobileNumber})`,
                        })),
                      ]}
                    />
                    {selectedApplicationId && (
                      <Button
                        variant="primary"
                        onClick={handleLinkApplication}
                        disabled={linkingApplication}
                        isLoading={linkingApplication}
                      >
                        {t("admin.linkApplication")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-lg text-center">
                    <p className="text-sm text-gray-500">
                      {t("admin.noResidentialApplications")}
                    </p>
                  </div>
                )}
              </div>
  );
}
