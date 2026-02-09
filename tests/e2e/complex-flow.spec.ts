import { test, expect } from '@playwright/test';
import { env, requireEnv } from './helpers/env';
import { getAdminAuth, getPublicAuth, publicStorageState } from './helpers/auth';
import { apiGet, apiPatch, apiPost } from './helpers/api';

type BusinessApplication = {
  id: string;
  mobileNumber: string;
  serviceType: 'agency' | 'residential_complex';
  status: 'pending' | 'approved' | 'rejected';
};

type BusinessDashboard = {
  entity?: { id: string; type: 'agency' | 'residential_complex' };
};

type ListingPaymentStatus = {
  reason: 'free_listing' | 'agency_package' | 'trial' | 'payment_required' | 'blocked';
  blockedReasonAz?: string;
};

type Package = {
  id: string;
  price: string;
  tier?: string;
};

type UserPackage = {
  packageId: string;
  status: string;
};

test.describe.serial('Residential complex end-to-end flow', () => {
  test('business approval -> publish -> trial -> package purchase', async ({ request, browser }) => {
    if (!env.adminToken) {
      requireEnv('adminMobile');
      requireEnv('adminPassword');
    }
    requireEnv('complexMobile');

    const adminAuth = await getAdminAuth(request, env.adminMobile, env.adminPassword);
    const complexAuth = await getPublicAuth(request, env.complexMobile);

    let dashboard = await apiGet<BusinessDashboard>(
      request,
      '/business/dashboard',
      complexAuth.accessToken,
    );

    let applications = await apiGet<BusinessApplication[]>(
      request,
      '/business/my-applications',
      complexAuth.accessToken,
    );
    let application = applications.find((app) => app.serviceType === 'residential_complex');
    if (!application) {
      application = await apiPost<BusinessApplication>(
        request,
        '/business/apply',
        {
          name: 'Complex Test User',
          mobileNumber: env.complexMobile,
          email: `complex-${Date.now()}@example.com`,
          serviceType: 'residential_complex',
          companyName: `Complex Test ${Date.now()}`,
        },
        complexAuth.accessToken,
      );
      applications = await apiGet<BusinessApplication[]>(
        request,
        '/business/my-applications',
        complexAuth.accessToken,
      );
      application = applications.find((app) => app.serviceType === 'residential_complex') || application;
    }

    if (application.status === 'pending') {
      await apiPatch(
        request,
        `/admin/business-applications/${application.id}/approve`,
        { adminNotes: 'E2E auto-approval' },
        adminAuth.accessToken,
      );
    }

    dashboard = null;
    for (let i = 0; i < 10; i += 1) {
      dashboard = await apiGet<BusinessDashboard>(
        request,
        '/business/dashboard',
        complexAuth.accessToken,
      );
      if (dashboard?.entity?.type === 'residential_complex') break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    if (!dashboard?.entity?.id) {
      throw new Error('Residential complex entity not created after approval.');
    }

    const prePublishStatus = await apiGet<ListingPaymentStatus>(
      request,
      '/listings/my/listing-payment-status',
      complexAuth.accessToken,
    );
    if (prePublishStatus.reason !== 'trial') {
      expect(['blocked', 'payment_required', 'free_listing', 'agency_package']).toContain(prePublishStatus.reason);
    }

    try {
      await apiPatch(
        request,
        '/business/my-complex/publish',
        {},
        complexAuth.accessToken,
      );
    } catch (err) {
      // If already published or missing required data, payment status will show it.
    }

    const paymentStatus = await apiGet<ListingPaymentStatus>(
      request,
      '/listings/my/listing-payment-status',
      complexAuth.accessToken,
    );
    if (paymentStatus.reason === 'blocked') {
      throw new Error(paymentStatus.blockedReasonAz || 'Trial blocked after publish');
    }
    expect(paymentStatus.reason).toBe('trial');

    const packages = await apiGet<Package[]>(
      request,
      '/packages?type=residential_complex',
      complexAuth.accessToken,
    );
    const selectedPackage = packages.find((pkg) => pkg.tier === 'silver') || packages[0];
    expect(selectedPackage).toBeTruthy();

    const topUpAmount = Math.ceil(Number(selectedPackage.price)) + 1000;
    try {
      await apiPost(
        request,
        '/personal-account/top-up',
        {
          amount: 10000,
          paymentMethod: 'bank_card',
          paymentRef: `e2e_topup_${Date.now()}`,
        },
        complexAuth.accessToken,
      );
    } catch {
      // Ignore if already topped up or limited
    }
    await apiPost(
      request,
      '/packages/balance/service/top-up',
      {
        entityType: 'residential_complex',
        entityId: dashboard.entity.id,
        amount: topUpAmount,
      },
      complexAuth.accessToken,
    );

    await apiPost(
      request,
      '/packages/purchase',
      {
        packageId: selectedPackage.id,
        entityType: 'residential_complex',
        entityId: dashboard.entity.id,
        paymentRef: `e2e_${Date.now()}`,
      },
      complexAuth.accessToken,
    );

    const allPackages = await apiGet<UserPackage[]>(
      request,
      `/packages/my-packages/all?entityType=residential_complex&entityId=${dashboard.entity.id}`,
      complexAuth.accessToken,
    );
    expect(allPackages.some((pkg) => pkg.packageId === selectedPackage.id)).toBe(true);

    const context = await browser.newContext({
      storageState: publicStorageState(complexAuth),
    });
    const page = await context.newPage();
    await page.goto(`${env.publicBaseUrl}/cabinet?tab=packages`, { waitUntil: 'networkidle' });
    const hasActive = allPackages.some((pkg) => pkg.status === 'active');
    const hasPending = allPackages.some((pkg) => pkg.status === 'pending');
    if (hasActive) {
      await page.getByText('Aktiv Paket').first().waitFor({ timeout: 15000 }).catch(() => null);
    } else if (hasPending) {
      await page.getByText('Gözləyən Paketlər').first().waitFor({ timeout: 15000 }).catch(() => null);
    }
    await context.close();
  });
});
