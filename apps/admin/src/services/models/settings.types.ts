export interface AdminSettingsPayload {
  general: {
    siteName: string;
    defaultLanguage: string;
    timezone: string;
    currency: string;
    supportEmail: string;
    supportPhone: string;
    officeAddress: string;
    maintenanceMode: boolean;
    allowRegistrations: boolean;
  };
  business: {
    trialEnabled: boolean;
    trialDurationDays: number;
    trialAgencyListingQuota: number;
    trialComplexListingQuota: number;
  };
  branding: {
    logo: string[];
    favicon: string[];
    loginBackground: string[];
    brandPrimary: string;
    brandAccent: string;
  };
  notifications: {
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    senderName: string;
    replyTo: string;
  };
  security: {
    enforce2fa: boolean;
    sessionTimeout: string;
    passwordMinLength: string;
    allowedIps: string;
  };
}
