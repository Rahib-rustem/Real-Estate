import { test, expect, type APIRequestContext } from '@playwright/test';
import { env, requireEnv } from './helpers/env';
import { getAdminAuth, getPublicAuth, publicStorageState } from './helpers/auth';
import { apiGet, apiPatch, apiPost } from './helpers/api';

type BusinessDashboard = {
  entity?: { id: string; type: 'agency' | 'residential_complex' };
};

type Listing = {
  id: string;
  status: string;
  createdAt: string;
};

type Promotion = {
  id: string;
  type: string;
};

test.describe.serial('Listing create + promotion flow', () => {
  test('create garage listing and promote', async ({ request, browser }) => {
    if (!env.adminToken) {
      requireEnv('adminMobile');
      requireEnv('adminPassword');
    }
    requireEnv('agencyMobile');

    const adminAuth = await getAdminAuth(request, env.adminMobile, env.adminPassword);
    const agencyAuth = await getPublicAuth(request, env.agencyMobile);

    let dashboard = await apiGet<BusinessDashboard>(
      request,
      '/business/dashboard',
      agencyAuth.accessToken,
    );
    if (!dashboard?.entity?.id) {
      // Try creating and approving via API to keep flow moving
      const applications = await apiGet<any[]>(
        request,
        '/business/my-applications',
        agencyAuth.accessToken,
      );
      let application = applications.find((app) => app.serviceType === 'agency');
      if (!application) {
        application = await apiPost<any>(
          request,
          '/business/apply',
          {
            name: 'Agency Test User',
            mobileNumber: env.agencyMobile,
            email: `agency-${Date.now()}@example.com`,
            serviceType: 'agency',
            companyName: `Agency Test ${Date.now()}`,
          },
          agencyAuth.accessToken,
        );
      }
      await apiPatch(
        request,
        `/admin/business-applications/${application.id}/approve`,
        { adminNotes: 'E2E auto-approval' },
        adminAuth.accessToken,
      );
      for (let i = 0; i < 10; i += 1) {
        dashboard = await apiGet<BusinessDashboard>(
          request,
          '/business/dashboard',
          agencyAuth.accessToken,
        );
        if (dashboard?.entity?.type === 'agency') break;
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      if (!dashboard?.entity?.id) {
        throw new Error('Agency entity is required for promotion tests.');
      }
    }

    // Ensure brand page is published (required for trial listing creation)
    try {
      await apiPost(
        request,
        '/business/my-agency/publish',
        {},
        agencyAuth.accessToken,
      );
    } catch {
      // Ignore if already published
    }

    // Top up balances for listing payments + promotions
    const serviceTopUpAmount = 5000;
    try {
      await apiPost(
        request,
        '/personal-account/top-up',
        {
          amount: 10000,
          paymentMethod: 'bank_card',
          paymentRef: `e2e_topup_${Date.now()}`,
        },
        agencyAuth.accessToken,
      );
    } catch {
      // Ignore if already topped up or limited
    }
    await apiPost(
      request,
      '/packages/balance/service/top-up',
      {
        entityType: 'agency',
        entityId: dashboard.entity.id,
        amount: serviceTopUpAmount,
      },
      agencyAuth.accessToken,
    );

    const listingId =
      env.existingListingId ||
      (await createGarageListing(request, agencyAuth.accessToken));

    const context = await browser.newContext({
      storageState: publicStorageState(agencyAuth),
    });
    const page = await context.newPage();

    let listing = (await apiGet<Listing>(
      request,
      `/listings/${listingId}`,
      agencyAuth.accessToken,
    )) as Listing;

    if (listing.status === 'pending') {
      await apiPost(
        request,
        `/admin/listings/${listing.id}/approve`,
        { comment: 'E2E auto-approval' },
        adminAuth.accessToken,
      );
    }

    listing = await apiGet<Listing>(
      request,
      `/listings/${listing.id}`,
      agencyAuth.accessToken,
    );

    if (listing.status === 'payment_pending') {
      await apiPost(
        request,
        `/listings/${listing.id}/pay`,
        {},
        agencyAuth.accessToken,
      );
    }

    listing = await waitForListingStatus(
      request,
      agencyAuth.accessToken,
      listing.id,
      ['published'],
    );

    await page.goto(`${env.publicBaseUrl}/cabinet?tab=listings`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Hazırda saytda/ }).click();

    const promoteButton = page.getByRole('button', { name: /Promosiya et/ }).first();
    await expect(promoteButton).toBeVisible();
    await promoteButton.click();

    await expect(page.getByText('Elanı Promosiya Et')).toBeVisible();
    await page.getByRole('button', { name: 'Vurğulanmış Elan' }).click();
    await page.getByLabel('Ödəniş üsulu').selectOption({ label: /Xidmət balansı/ });
    await page.getByRole('button', { name: 'Promosiya et' }).click();
    await expect(page.getByText('Promosiya uğurla aktivləşdirildi!')).toBeVisible();

    const promotions = await apiGet<Promotion[]>(
      request,
      `/listings/${listing.id}/promotions`,
      agencyAuth.accessToken,
    );
    expect(promotions.length).toBeGreaterThan(0);

    await context.close();
  });
});

async function createGarageListing(request: APIRequestContext, token: string) {
  const now = Date.now();
  const createdListing = await apiPost<Listing>(
    request,
    '/listings',
    {
      title: `E2E Garage Listing ${now}`,
      description: 'E2E garage listing for promotion flow',
      price: 100000 + (now % 10000),
      listingType: 'sale',
      propertyCategory: 'commercial',
      commercialType: 'garage',
      ownerType: 'agent',
      address: {
        city: 'Bakı',
        district: 'Yasamal',
        street: 'E2E Test Street',
        lat: 40.41,
        lng: 49.86,
      },
    },
    token,
  );
  if (!createdListing?.id) {
    throw new Error('Failed to create listing via API.');
  }
  return createdListing.id;
}

async function waitForListingStatus(
  request: APIRequestContext,
  token: string,
  listingId: string,
  statuses: string[],
) {
  for (let i = 0; i < 15; i += 1) {
    const listing = await apiGet<Listing>(
      request,
      `/listings/${listingId}`,
      token,
    );
    if (statuses.includes(listing.status)) {
      return listing;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Listing ${listingId} did not reach status ${statuses.join(', ')}.`);
}
