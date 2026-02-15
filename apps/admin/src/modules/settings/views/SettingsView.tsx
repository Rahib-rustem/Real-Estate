import { useEffect, useState } from 'react';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { useToast } from '../../../shared/contexts/ToastContext';
import { getAdminSettings, updateAdminSettings, type AdminSettingsPayload } from '../../../lib/api';
import { prepareSettingsBrandingImages } from '../../../shared/utils/prepareEntityImages';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Tabs, Input, Select, Checkbox, Button, ImageUpload, Alert, Skeleton } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/utils/apiError';

type SettingsTab = 'general' | 'branding' | 'notifications' | 'security' | 'business';

export function SettingsView() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [general, setGeneral] = useState<AdminSettingsPayload['general']>({
    siteName: t('admin.siteNameDefault'),
    defaultLanguage: 'az',
    timezone: 'Asia/Baku',
    currency: 'AZN',
    supportEmail: '',
    supportPhone: '',
    officeAddress: '',
    maintenanceMode: false,
    allowRegistrations: true,
  });
  const [branding, setBranding] = useState<Omit<AdminSettingsPayload['branding'], 'logo' | 'favicon' | 'loginBackground'> & { logo: (string | File)[]; favicon: (string | File)[]; loginBackground: (string | File)[] }>({
    logo: [],
    favicon: [],
    loginBackground: [],
    brandPrimary: '#1d4ed8',
    brandAccent: '#f97316',
  });
  const [notifications, setNotifications] = useState<AdminSettingsPayload['notifications']>({
    emailEnabled: true,
    smsEnabled: false,
    pushEnabled: true,
    senderName: '',
    replyTo: '',
  });
  const [security, setSecurity] = useState<AdminSettingsPayload['security']>({
    enforce2fa: false,
    sessionTimeout: '30',
    passwordMinLength: '8',
    allowedIps: '',
  });
  const [business, setBusiness] = useState<AdminSettingsPayload['business']>({
    trialEnabled: true,
    trialDurationDays: 10,
    trialAgencyListingQuota: 15,
    trialComplexListingQuota: 20,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const storageKey = 'adminSettings';

  useEffect(() => {
    let isMounted = true;
    const loadSettings = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getAdminSettings();
        if (!isMounted) return;
        localStorage.setItem(storageKey, JSON.stringify(data));
        setGeneral((prev) => ({ ...prev, ...data.general }));
        if (data.business) {
          setBusiness((prev) => ({ ...prev, ...data.business }));
        }
        setBranding((prev) => ({ ...prev, ...data.branding }));
        setNotifications((prev) => ({ ...prev, ...data.notifications }));
        setSecurity((prev) => ({ ...prev, ...data.security }));
      } catch (err: any) {
        if (!isMounted) return;
        if (err?.response?.status === 404) {
          const cached = localStorage.getItem(storageKey);
          if (cached) {
            try {
              const parsed = JSON.parse(cached) as AdminSettingsPayload;
              setGeneral((prev) => ({ ...prev, ...parsed.general }));
              if (parsed.business) {
                setBusiness((prev) => ({ ...prev, ...parsed.business }));
              }
              setBranding((prev) => ({ ...prev, ...parsed.branding }));
              setNotifications((prev) => ({ ...prev, ...parsed.notifications }));
              setSecurity((prev) => ({ ...prev, ...parsed.security }));
            } catch {
              localStorage.removeItem(storageKey);
            }
          }
          setWarning(t('admin.settingsApiUnavailable'));
        } else {
          const message = getApiErrorMessage(err, t('errors.generic'));
          if (message) {
            setError(message);
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadSettings();
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tabs = [
    { id: 'general', label: t('admin.generalSettings') },
    { id: 'business', label: 'Biznes' },
    { id: 'branding', label: t('admin.branding') },
    { id: 'notifications', label: t('admin.notificationsSettings') },
    { id: 'security', label: t('admin.securitySettings') },
  ];

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setWarning(null);
      const resolvedBranding = await prepareSettingsBrandingImages(branding);
      const payload: AdminSettingsPayload = {
        general,
        business,
        branding: resolvedBranding,
        notifications,
        security,
      };
      try {
        await updateAdminSettings(payload);
        localStorage.setItem(storageKey, JSON.stringify(payload));
        showToast(t('success.saved'), 'success');
      } catch (err: any) {
        if (err?.response?.status === 404) {
          localStorage.setItem(storageKey, JSON.stringify(payload));
          setWarning(t('admin.settingsSavedLocally'));
          showToast(t('admin.settingsSavedLocally'), 'warning');
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      const message = getApiErrorMessage(err, t('errors.generic'));
      if (message) {
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.settings')}
        description={t('admin.settingsDescription')}
        action={{
          label: t('common.save'),
          onClick: handleSave,
        }}
      />

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as SettingsTab)}
      />

      {warning && <Alert variant="warning">{warning}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((item) => (
            <Card key={item}>
              <CardHeader>
                <CardTitle>
                  <Skeleton variant="text" width="40%" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton variant="text" width="100%" height={20} />
                <Skeleton variant="text" width="100%" height={20} />
                <Skeleton variant="text" width="100%" height={20} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.systemSettings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label={t('admin.siteName')}
                value={general.siteName}
                onChange={(e) => setGeneral({ ...general, siteName: e.target.value })}
              />
              <Select
                label={t('admin.defaultLanguage')}
                value={general.defaultLanguage}
                onChange={(e) => setGeneral({ ...general, defaultLanguage: e.target.value })}
                options={[
                  { value: 'az', label: t('language.az') },
                  { value: 'en', label: t('language.en') },
                  { value: 'ru', label: t('language.ru') },
                ]}
              />
              <Select
                label={t('admin.timezone')}
                value={general.timezone}
                onChange={(e) => setGeneral({ ...general, timezone: e.target.value })}
                options={[
                  { value: 'Asia/Baku', label: t('admin.timezoneBaku') },
                  { value: 'UTC', label: t('admin.timezoneUtc') },
                  { value: 'Europe/Moscow', label: t('admin.timezoneMoscow') },
                ]}
              />
              <Select
                label={t('admin.currency')}
                value={general.currency}
                onChange={(e) => setGeneral({ ...general, currency: e.target.value })}
                options={[
                  { value: 'AZN', label: t('admin.currencyAzn') },
                  { value: 'USD', label: t('admin.currencyUsd') },
                  { value: 'EUR', label: t('admin.currencyEur') },
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.contactInfo')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label={t('admin.supportEmail')}
                type="email"
                value={general.supportEmail}
                onChange={(e) => setGeneral({ ...general, supportEmail: e.target.value })}
                placeholder={t('common.emailPlaceholder')}
              />
              <Input
                label={t('admin.supportPhone')}
                type="text"
                value={general.supportPhone}
                onChange={(e) => setGeneral({ ...general, supportPhone: e.target.value })}
                placeholder={t('common.phonePlaceholder')}
              />
              <Input
                label={t('admin.officeAddress')}
                type="textarea"
                value={general.officeAddress}
                onChange={(e) => setGeneral({ ...general, officeAddress: e.target.value })}
                rows={3}
                placeholder={t('common.addressPlaceholder')}
              />
              <Checkbox
                checked={general.maintenanceMode}
                onChange={(e) => setGeneral({ ...general, maintenanceMode: e.target.checked })}
                label={t('admin.maintenanceMode')}
              />
              <Checkbox
                checked={general.allowRegistrations}
                onChange={(e) => setGeneral({ ...general, allowRegistrations: e.target.checked })}
                label={t('admin.allowRegistrations')}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && activeTab === 'business' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Trial Ayarları</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Checkbox
                label="Trial aktivdir"
                checked={business.trialEnabled}
                onChange={(e) => setBusiness({ ...business, trialEnabled: e.target.checked })}
              />
              <Input
                label="Trial müddəti (gün)"
                type="number"
                value={business.trialDurationDays}
                onChange={(e) =>
                  setBusiness({ ...business, trialDurationDays: parseInt(e.target.value) || 0 })
                }
              />
              <Input
                label="Agentlik trial elan limiti"
                type="number"
                value={business.trialAgencyListingQuota}
                onChange={(e) =>
                  setBusiness({ ...business, trialAgencyListingQuota: parseInt(e.target.value) || 0 })
                }
              />
              <Input
                label="Kompleks trial elan limiti"
                type="number"
                value={business.trialComplexListingQuota}
                onChange={(e) =>
                  setBusiness({ ...business, trialComplexListingQuota: parseInt(e.target.value) || 0 })
                }
              />
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && activeTab === 'branding' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.branding')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ImageUpload
                label={t('admin.logoImage')}
                value={branding.logo}
                onChange={(value) => setBranding({ ...branding, logo: value })}
                multiple={false}
                maxImages={1}
              />
              <ImageUpload
                label={t('admin.favicon')}
                value={branding.favicon}
                onChange={(value) => setBranding({ ...branding, favicon: value })}
                multiple={false}
                maxImages={1}
              />
              <ImageUpload
                label={t('admin.loginBackground')}
                value={branding.loginBackground}
                onChange={(value) => setBranding({ ...branding, loginBackground: value })}
                multiple={false}
                maxImages={1}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.brandColors')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label={t('admin.brandPrimary')}
                value={branding.brandPrimary}
                onChange={(e) => setBranding({ ...branding, brandPrimary: e.target.value })}
                placeholder="#1d4ed8"
              />
              <Input
                label={t('admin.brandAccent')}
                value={branding.brandAccent}
                onChange={(e) => setBranding({ ...branding, brandAccent: e.target.value })}
                placeholder="#f97316"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && activeTab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.notificationsSettings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Checkbox
                checked={notifications.emailEnabled}
                onChange={(e) => setNotifications({ ...notifications, emailEnabled: e.target.checked })}
                label={t('admin.enableEmail')}
              />
              <Checkbox
                checked={notifications.smsEnabled}
                onChange={(e) => setNotifications({ ...notifications, smsEnabled: e.target.checked })}
                label={t('admin.enableSms')}
              />
              <Checkbox
                checked={notifications.pushEnabled}
                onChange={(e) => setNotifications({ ...notifications, pushEnabled: e.target.checked })}
                label={t('admin.enablePush')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.emailSettings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label={t('admin.senderName')}
                value={notifications.senderName}
                onChange={(e) => setNotifications({ ...notifications, senderName: e.target.value })}
              />
              <Input
                label={t('admin.replyTo')}
                type="email"
                value={notifications.replyTo}
                onChange={(e) => setNotifications({ ...notifications, replyTo: e.target.value })}
                placeholder={t('common.emailPlaceholder')}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.securitySettings')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Checkbox
                checked={security.enforce2fa}
                onChange={(e) => setSecurity({ ...security, enforce2fa: e.target.checked })}
                label={t('admin.require2fa')}
              />
              <Select
                label={t('admin.sessionTimeout')}
                value={security.sessionTimeout}
                onChange={(e) => setSecurity({ ...security, sessionTimeout: e.target.value })}
                options={[
                  { value: '15', label: t('admin.minutes', { count: 15 }) },
                  { value: '30', label: t('admin.minutes', { count: 30 }) },
                  { value: '60', label: t('admin.minutes', { count: 60 }) },
                  { value: '120', label: t('admin.minutes', { count: 120 }) },
                ]}
              />
              <Input
                label={t('admin.passwordMinLength')}
                type="number"
                value={security.passwordMinLength}
                onChange={(e) => setSecurity({ ...security, passwordMinLength: e.target.value })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('admin.accessControl')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label={t('admin.allowedIps')}
                type="textarea"
                value={security.allowedIps}
                onChange={(e) => setSecurity({ ...security, allowedIps: e.target.value })}
                rows={4}
                placeholder={t('admin.allowedIpsPlaceholder')}
                helperText={t('admin.allowedIpsHelp')}
              />
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex justify-end">
        <Button variant="primary" onClick={handleSave} isLoading={saving}>
          {t('common.save')}
        </Button>
      </div>
    </div>
  );
}
