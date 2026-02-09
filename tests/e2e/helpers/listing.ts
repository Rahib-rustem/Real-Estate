import type { APIRequestContext, Page } from '@playwright/test';
import { apiGet } from './api';

type City = { id: string; name: string };
type District = { id: string; name: string };
type Township = { id: string; name: string };

export async function selectLocation(
  page: Page,
  request: APIRequestContext,
) {
  const cities = await apiGet<City[]>(request, '/locations/cities');
  if (!cities.length) {
    throw new Error('No cities available for listing creation.');
  }

  let selectedCity: City = cities[0];
  let districts: District[] = [];
  for (const city of cities) {
    const cityDistricts = await apiGet<District[]>(request, `/locations/cities/${city.id}/districts`);
    if (cityDistricts.length === 0) {
      selectedCity = city;
      districts = [];
      break;
    }
    if (!districts.length) {
      selectedCity = city;
      districts = cityDistricts;
    }
  }

  await page.getByLabel('Şəhər').selectOption(selectedCity.id);

  let townships: Township[] = [];
  if (districts.length > 0) {
    const selectedDistrict = districts[0];
    await page.getByLabel('Rayon').selectOption(selectedDistrict.id);
    townships = await apiGet<Township[]>(request, `/locations/districts/${selectedDistrict.id}/townships`);
    if (townships.length > 0) {
      await page.getByLabel('Qəsəbə').selectOption(townships[0].id);
    }
  }
}

export async function waitForListingCreated(
  request: APIRequestContext,
  token: string,
  sinceMs: number,
) {
  for (let i = 0; i < 30; i += 1) {
    const response = await apiGet<{ data: any[] }>(
      request,
      '/listings/my/listings?limit=20&page=1',
      token,
    );
    const listing = response.data.find((item) => {
      if (!item?.createdAt) return false;
      return new Date(item.createdAt).getTime() >= sinceMs;
    });
    if (listing) return listing;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new Error('Listing not found after creation.');
}
