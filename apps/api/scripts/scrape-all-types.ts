import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Address, Customer, Media, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingType, PropertyCategory, ListingStatus, MediaType } from '@apartments/shared';

// Use dynamic import for puppeteer and cheerio
let puppeteer: any;
let cheerio: any;

async function loadDependencies() {
  if (!puppeteer) {
    const paths = [
      'puppeteer',
      path.join(__dirname, '../../../node_modules/puppeteer'),
      path.join(process.cwd(), 'node_modules/puppeteer'),
    ];
    for (const p of paths) {
      try {
        puppeteer = require(p);
        break;
      } catch (e) {}
    }
    if (!puppeteer) {
      throw new Error('puppeteer not found');
    }
  }
  if (!cheerio) {
    const paths = [
      'cheerio',
      path.join(__dirname, '../../../node_modules/cheerio'),
      path.join(process.cwd(), 'node_modules/cheerio'),
    ];
    for (const p of paths) {
      try {
        cheerio = require(p);
        break;
      } catch (e) {}
    }
    if (!cheerio) {
      throw new Error('cheerio not found');
    }
  }
}

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

// Azerbaijani first names
const AZERBAIJANI_FIRST_NAMES = [
  'Namiq', 'Kamil', 'Tural', 'Akif', 'Rəşad', 'Elçin', 'Ruslan', 'Vüsal',
  'Orxan', 'Elnur', 'Ramin', 'Fuad', 'Rəşid', 'Samir', 'Eldar', 'Cavid',
  'Nigar', 'Leyla', 'Aygün', 'Gülnar', 'Sevinc', 'Nərgiz', 'Ülviyyə', 'Aysel',
  'Günel', 'Lala', 'Nərmin', 'Gülsüm', 'Aysu', 'Günay', 'Leyli', 'Nazlı'
];

// Azerbaijani last names
const AZERBAIJANI_LAST_NAMES = [
  'Məmmədov', 'Əliyev', 'Həsənov', 'Quliyev', 'Rəhimov', 'Musayev', 'Vəliyev',
  'Hüseynov', 'Məlikov', 'Nəbiyev', 'Səfərov', 'Cəfərov', 'Qasımov', 'İsmayılov',
  'Bayramov', 'Xəlilov', 'Rəsulov', 'Şirəliyev', 'Cabbarov', 'Fərzəliyev',
  'Məmmədli', 'Əliyev', 'Həsənli', 'Quliyev', 'Rəhimli', 'Musayev', 'Vəliyev'
];

interface ScrapedImage {
  url: string;
  isPrimary?: boolean;
}

interface ScrapedListingWithImages {
  title: string;
  price: number;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  commercialType?: 'office' | 'garage' | 'object'; // Required for COMMERCIAL category
  city: string;
  district?: string;
  roomCount?: number;
  area?: number;
  floor?: number;
  totalFloors?: number;
  description?: string;
  listingUrl: string;
  imageUrls: ScrapedImage[];
}

// Max images per listing (fallback when category unknown)
const MAX_IMAGES_PER_LISTING = 5;
// Minimum images per category (validation.constants PHOTO_REQUIREMENTS.min) – scrape only this many for speed
const MIN_IMAGES_BY_CATEGORY: Partial<Record<PropertyCategory, number>> = {
  [PropertyCategory.APARTMENTS]: 4,
  [PropertyCategory.HOUSES]: 4,
  [PropertyCategory.NEW_CONSTRUCTION]: 4,
  [PropertyCategory.COMMERCIAL]: 3,
  [PropertyCategory.LAND]: 1,
};
function getMinImagesForCategory(cat: PropertyCategory): number {
  return MIN_IMAGES_BY_CATEGORY[cat] ?? 4;
}
// Skip image scraping (listings get 0 images) – much faster
const SCRAPE_FAST = process.env.SCRAPE_FAST === '1';
// Parallel image workers (4 pages scraping listing images at once)
const IMAGE_WORKERS = 4;

// Bina.az listing list is fetched via GraphQL SearchItems (cursor pagination). Category URLs kept for fallback/image scraping.
// bina.az categoryId: 2=Yeni tikili, 3=Köhnə tikili, 4=Həyət evi, 6=Ofis, 7=Qaraj, 8=Torpaq, 9=Obyekt
interface ScrapeConfigItem {
  url: string;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  commercialType?: 'office' | 'garage' | 'object';
  name: string;
  target: number;
  maxAvailable: number;
  /** bina.az GraphQL categoryId (SearchItems filter) */
  binaCategoryId: string;
}
const SCRAPE_CONFIGS: ScrapeConfigItem[] = [
  { url: 'https://bina.az/baki/alqi-satqi/menziller/yeni-tikili', listingType: ListingType.SALE, propertyCategory: PropertyCategory.NEW_CONSTRUCTION, commercialType: undefined, name: 'Satıram - Yeni tikili', target: 300, maxAvailable: 37499, binaCategoryId: '2' },
  { url: 'https://bina.az/baki/alqi-satqi/menziller/kohne-tikili', listingType: ListingType.SALE, propertyCategory: PropertyCategory.APARTMENTS, commercialType: undefined, name: 'Satıram - Köhnə tikili', target: 250, maxAvailable: 13378, binaCategoryId: '3' },
  { url: 'https://bina.az/baki/alqi-satqi/heyet-evleri', listingType: ListingType.SALE, propertyCategory: PropertyCategory.HOUSES, commercialType: undefined, name: 'Satıram - Həyət evi/Bağ evi', target: 180, maxAvailable: 10245, binaCategoryId: '4' },
  { url: 'https://bina.az/baki/alqi-satqi/obyektler', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'object' as const, name: 'Satıram - Obyekt', target: 120, maxAvailable: 2563, binaCategoryId: '9' },
  { url: 'https://bina.az/baki/alqi-satqi/torpaq', listingType: ListingType.SALE, propertyCategory: PropertyCategory.LAND, commercialType: undefined, name: 'Satıram - Torpaq', target: 120, maxAvailable: 3454, binaCategoryId: '8' },
  { url: 'https://bina.az/baki/alqi-satqi/ofisler', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'office' as const, name: 'Satıram - Ofis', target: 30, maxAvailable: 142, binaCategoryId: '6' },
  { url: 'https://bina.az/baki/alqi-satqi/qarajlar', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const, name: 'Satıram - Qaraj', target: 20, maxAvailable: 93, binaCategoryId: '7' },
];

const BINA_GRAPHQL = {
  baseUrl: 'https://bina.az/graphql',
  operationName: 'SearchItems',
  persistedQueryHash: 'ef7889256e18f4831dc4096915c05b61ceb00d89478d6923238a8538ca17bfa8',
} as const;

/** One item from bina.az SearchItems GraphQL response (data.itemsConnection.edges[].node). */
interface BinaGraphQLItem {
  id: string;
  url: string;
  price: number;
  area?: number;
  floor?: number;
  totalFloors?: number;
  roomCount?: number;
  district?: string;
  imageUrls: ScrapedImage[];
}

/** bina.az sends 16 items per request (scroll = one batch of 16). */
const BINA_GRAPHQL_PAGE_SIZE = 16;

/** Parse one GraphQL response and append to items (same logic for Node and browser). */
function parseItemsConnectionResponse(
  data: any,
  limit: number,
  seenUrls: Set<string>,
  items: BinaGraphQLItem[],
  maxImagesPerItem: number = MAX_IMAGES_PER_LISTING
): { cursor: string | null; hasNext: boolean } {
  const conn = data?.data?.itemsConnection ?? data?.itemsConnection;
  if (!conn) return { cursor: null, hasNext: false };

  const edges = conn.edges ?? [];
  const pageInfo = conn.pageInfo ?? {};
  const first = BINA_GRAPHQL_PAGE_SIZE;

  for (const edge of edges) {
    const node = edge?.node;
    if (!node) continue;

    const id = String(node.id ?? '');
    if (!id || !/^\d+$/.test(id)) continue;

    const path = node.path ?? `/items/${id}`;
    const fullUrl = path.startsWith('http') ? path : `https://bina.az${path.startsWith('/') ? '' : '/'}${path}`;

    if (seenUrls.has(fullUrl)) continue;
    seenUrls.add(fullUrl);

    const priceTotal = node.price?.total;
    const price = typeof priceTotal === 'number' && priceTotal > 0 ? priceTotal : 0;
    if (price === 0) continue;

    const areaVal = node.area?.value;
    const area = typeof areaVal === 'number' ? areaVal : undefined;
    const floor = typeof node.floor === 'number' ? node.floor : undefined;
    const floors = node.floors;
    const totalFloors = typeof floors === 'number' ? floors : undefined;
    const rooms = node.rooms;
    const roomCount = typeof rooms === 'number' ? rooms : undefined;
    const district = node.location?.name ?? node.location?.fullName ?? undefined;

    const photos = node.photos ?? [];
    const imageUrls: ScrapedImage[] = [];
    for (let i = 0; i < Math.min(photos.length, maxImagesPerItem); i++) {
      const p = photos[i];
      const imgUrl = p?.large ?? p?.f460x345 ?? p?.thumbnail;
      if (imgUrl && typeof imgUrl === 'string') {
        imageUrls.push({ url: imgUrl, isPrimary: i === 0 });
      }
    }

    items.push({
      id,
      url: fullUrl,
      price,
      area,
      floor,
      totalFloors,
      roomCount,
      district,
      imageUrls,
    });

    if (items.length >= limit) break;
  }

  const cursor = pageInfo.endCursor ?? pageInfo.nextCursor ?? null;
  const hasNext = pageInfo.hasNextPage ?? (edges.length >= first);
  return { cursor, hasNext };
}

/** Fetch listings from bina.az GraphQL (Node fetch). May be blocked (400) – use browser fallback then. */
async function fetchListingsFromGraphQL(
  config: ScrapeConfigItem,
  wantedCount: number,
  seenUrls: Set<string>
): Promise<BinaGraphQLItem[]> {
  const countPerType = Math.min(config.target, config.maxAvailable);
  const limit = Math.min(wantedCount, countPerType);
  const first = BINA_GRAPHQL_PAGE_SIZE;
  const items: BinaGraphQLItem[] = [];
  let cursor: string | null = null;

  const filter = {
    cityId: '1',
    categoryId: config.binaCategoryId,
    leased: false,
  };

  while (items.length < limit) {
    const variables: Record<string, unknown> = {
      first,
      filter,
      sort: 'BUMPED_AT_DESC',
    };
    if (cursor) variables.cursor = cursor;

    const params = new URLSearchParams();
    params.set('operationName', BINA_GRAPHQL.operationName);
    params.set('variables', JSON.stringify(variables));
    params.set('extensions', JSON.stringify({
      persistedQuery: { version: 1, sha256Hash: BINA_GRAPHQL.persistedQueryHash },
    }));

    const url = `${BINA_GRAPHQL.baseUrl}?${params.toString()}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Origin: 'https://bina.az',
          Referer: 'https://bina.az/',
        },
      });
    } catch (e) {
      console.log(`   ⚠️  GraphQL fetch failed: ${e}`);
      break;
    }

    if (!res.ok) {
      console.log(`   ⚠️  GraphQL response ${res.status} (Node fetch – will try browser fallback if available)`);
      break;
    }

    let data: any;
    try {
      data = await res.json();
    } catch {
      break;
    }

    const { cursor: nextCursor, hasNext } = parseItemsConnectionResponse(data, limit, seenUrls, items, getMinImagesForCategory(config.propertyCategory));
    if (items.length >= limit) break;
    cursor = nextCursor;
    if (!hasNext || !cursor) break;
    await new Promise((r) => setTimeout(r, 400));
  }

  return items;
}

/** Fetch same GraphQL URL via Puppeteer (same origin, cookies) when Node fetch is blocked. */
async function fetchListingsFromGraphQLViaBrowser(
  page: any,
  config: ScrapeConfigItem,
  wantedCount: number,
  seenUrls: Set<string>
): Promise<BinaGraphQLItem[]> {
  const countPerType = Math.min(config.target, config.maxAvailable);
  const limit = Math.min(wantedCount, countPerType);
  const first = BINA_GRAPHQL_PAGE_SIZE;
  const items: BinaGraphQLItem[] = [];
  let cursor: string | null = null;

  const filter = {
    cityId: '1',
    categoryId: config.binaCategoryId,
    leased: false,
  };

  console.log(`   🌐 GraphQL via browser (in-page fetch from category page)...`);
  // Load category page first so browser has bina.az cookies/session
  try {
    await page.goto(config.url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await new Promise((r) => setTimeout(r, 2000));
  } catch (_) {}

  while (items.length < limit) {
    const variables: Record<string, unknown> = {
      first,
      filter,
      sort: 'BUMPED_AT_DESC',
    };
    if (cursor) variables.cursor = cursor;

    const params = new URLSearchParams();
    params.set('operationName', BINA_GRAPHQL.operationName);
    params.set('variables', JSON.stringify(variables));
    params.set('extensions', JSON.stringify({
      persistedQuery: { version: 1, sha256Hash: BINA_GRAPHQL.persistedQueryHash },
    }));

    const url = `${BINA_GRAPHQL.baseUrl}?${params.toString()}`;

    let data: any;
    try {
      // Same-origin fetch from the bina.az page (like scroll does) – don't navigate to GraphQL URL
      const jsonText = (await page.evaluate(
        new Function('url', 'return fetch(url).then(function(r){ return r.text(); }).catch(function(){ return ""; });') as (url: string) => Promise<string>,
        url
      )) as string;
      if (!jsonText || jsonText.trim().length === 0) break;
      if (jsonText.startsWith('Bad Request') || jsonText.startsWith('<')) break;
      data = JSON.parse(jsonText);
    } catch (e) {
      console.log(`   ⚠️  GraphQL via browser failed: ${e}`);
      break;
    }

    const { cursor: nextCursor, hasNext } = parseItemsConnectionResponse(data, limit, seenUrls, items, getMinImagesForCategory(config.propertyCategory));
    if (items.length >= limit) break;
    cursor = nextCursor;
    if (!hasNext || !cursor) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  return items;
}

function generateUniqueMobileNumber(existingNumbers: Set<string>): string {
  let mobile: string;
  do {
    const prefixes = ['99450', '99451', '99455', '99470', '99477', '99499'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number = Math.floor(1000000 + Math.random() * 9000000).toString();
    mobile = prefix + number;
  } while (existingNumbers.has(mobile));
  existingNumbers.add(mobile);
  return mobile;
}

async function scrapeListingDetails(page: any, listingUrl: string, maxImages: number = MAX_IMAGES_PER_LISTING): Promise<ScrapedImage[]> {
  const images: ScrapedImage[] = [];
  const timeoutMs = SCRAPE_FAST ? 5000 : 20000;
  const waitUntil: 'load' | 'domcontentloaded' | 'networkidle2' = 'load';

  try {
    try {
      await page.url();
    } catch (e) {
      throw new Error('Page is detached');
    }

    try {
      await page.goto(listingUrl, { waitUntil, timeout: timeoutMs });
    } catch (navErr: any) {
      if (navErr?.name === 'TimeoutError' || navErr?.message?.includes('timeout')) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        await page.goto(listingUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs }).catch(() => null);
      } else {
        throw navErr;
      }
    }
    await new Promise(resolve => setTimeout(resolve, SCRAPE_FAST ? 300 : 800));

    const content = await page.content();
    const cheerioModule = cheerio.default || cheerio;
    const $ = cheerioModule.load(content);
    
    const imageSelectors = [
      '.gallery img', '.photos img', '.images img',
      '[class*="gallery"] img', '[class*="photo"] img', '[class*="image"] img',
      '.slider img', '.carousel img', 'picture img', 'img[src*="bina.az"]',
    ];
    
    const foundImages = new Set<string>();
    
    for (const selector of imageSelectors) {
      $(selector).each((_, element) => {
        const $img = $(element);
        let imageUrl = 
          $img.attr('src') ||
          $img.attr('data-src') ||
          $img.attr('data-lazy-src') ||
          $img.attr('data-original') ||
          $img.attr('data-url') ||
          undefined;
        
        if (imageUrl) {
          if (!imageUrl.startsWith('http')) {
            if (imageUrl.startsWith('//')) {
              imageUrl = 'https:' + imageUrl;
            } else if (imageUrl.startsWith('/')) {
              imageUrl = 'https://bina.az' + imageUrl;
            } else {
              imageUrl = 'https://bina.az/' + imageUrl;
            }
          }
          imageUrl = imageUrl.split('?')[0];
          
          if (imageUrl.match(/\.(jpg|jpeg|png|gif|webp)/i) || imageUrl.includes('bina.az')) {
            if (!foundImages.has(imageUrl)) {
              foundImages.add(imageUrl);
              images.push({
                url: imageUrl,
                isPrimary: images.length === 0,
              });
            }
          }
        }
      });
    }
    
    if (images.length === 0) {
      $('img').each((_, element) => {
        const $img = $(element);
        let imageUrl = 
          $img.attr('src') ||
          $img.attr('data-src') ||
          $img.attr('data-lazy-src') ||
          $img.attr('data-original') ||
          undefined;
        
        if (imageUrl && imageUrl.includes('bina.az')) {
          if (!imageUrl.startsWith('http')) {
            if (imageUrl.startsWith('//')) {
              imageUrl = 'https:' + imageUrl;
            } else if (imageUrl.startsWith('/')) {
              imageUrl = 'https://bina.az' + imageUrl;
            }
          }
          imageUrl = imageUrl.split('?')[0];
          
          if (!foundImages.has(imageUrl)) {
            foundImages.add(imageUrl);
            images.push({
              url: imageUrl,
              isPrimary: images.length === 0,
            });
          }
        }
      });
    }
  } catch (error) {
    console.log(`   ⚠️  Error scraping listing details: ${error}`);
  }
  
  return images.slice(0, maxImages);
}

function parsePrice(priceText: string): number {
  const cleaned = priceText.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const price = parseFloat(cleaned);
  return isNaN(price) ? 0 : price;
}

async function scrapeFromUrl(
  page: any,
  browser: any,
  config: ScrapeConfigItem,
  seenUrls: Set<string>,
  /** When set (e.g. 100), cap listings for this category so total run stays at or below target. */
  maxForRun?: number
): Promise<ScrapedListingWithImages[]> {
  const countPerType = Math.min(
    config.target,
    config.maxAvailable,
    maxForRun ?? Infinity
  );
  const listings: ScrapedListingWithImages[] = [];
  let currentPage = page;

  console.log(`\n📋 Scraping: ${config.name} (target: ${countPerType}, max available: ${config.maxAvailable})`);
  console.log(`   🌐 Phase 1: bina.az GraphQL (SearchItems). Phase 2: Images via Puppeteer. Fallback: scroll if GraphQL fails.`);

  const getValidPage = async (): Promise<any> => {
    try {
      await currentPage.url();
      return currentPage;
    } catch (e) {
      console.log(`   🔄 Page detached, recreating...`);
      if (currentPage && !currentPage.isClosed()) {
        await currentPage.close().catch(() => {});
      }
      currentPage = await browser.newPage();
      await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      return currentPage;
    }
  };

  try {
    // Phase 1: Fetch listings from bina.az GraphQL (itemsConnection) – includes images from API
    let graphqlItems = await fetchListingsFromGraphQL(config, countPerType, seenUrls);
    // If Node fetch was blocked (400) or returned nothing, try same request via browser (same origin)
    if (graphqlItems.length === 0) {
      try {
        const p = await getValidPage();
        graphqlItems = await fetchListingsFromGraphQLViaBrowser(p, config, countPerType, seenUrls);
      } catch (_) {}
    }
    if (graphqlItems.length > 0) {
      let categoryName = 'Əmlak';
      if (config.propertyCategory === PropertyCategory.APARTMENTS) categoryName = 'Mənzil';
      else if (config.propertyCategory === PropertyCategory.HOUSES) categoryName = 'Həyət evi';
      else if (config.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) categoryName = 'Yeni tikili';
      else if (config.propertyCategory === PropertyCategory.COMMERCIAL) {
        categoryName = config.commercialType === 'office' ? 'Ofis' : config.commercialType === 'garage' ? 'Qaraj' : 'Obyekt';
      } else if (config.propertyCategory === PropertyCategory.LAND) categoryName = 'Torpaq';

      for (const item of graphqlItems) {
        const title = `${categoryName} №${item.id}`;
        const desc = [item.roomCount ? `${item.roomCount} otaqlı` : '', item.area ? `${item.area} m²` : '', item.district ? `, ${item.district}` : ''].filter(Boolean).join(' ') || title;
        listings.push({
          title,
          price: item.price,
          listingType: config.listingType,
          propertyCategory: config.propertyCategory,
          commercialType: config.commercialType,
          city: 'Bakı',
          district: item.district,
          roomCount: item.roomCount,
          area: item.area,
          floor: item.floor,
          totalFloors: item.totalFloors,
          description: desc,
          listingUrl: item.url,
          imageUrls: item.imageUrls ?? [],
        });
        console.log(`   ✅ ${title}... - ${item.price}₼${item.imageUrls?.length ? ` (${item.imageUrls.length} img)` : ''}`);
      }
      console.log(`   📌 GraphQL: ${listings.length} listings for ${config.name} (images from API, no page scrape)`);
    }

    // If GraphQL gave us enough, we're done – API already returned images
    if (listings.length >= countPerType) {
      console.log(`   ✅ Scraped ${listings.length} listings for ${config.name}`);
      return listings;
    }

    // Fallback: scroll-based scraping (same as before) when GraphQL returned few or no items
    console.log(`   📄 Fallback: scroll-based scraping (GraphQL gave ${listings.length}, need ${countPerType})...`);
    let consecutiveErrors = 0;
    let scrollCount = 0;
    const maxScrolls = 250;
    const scrollsWithoutNew = 12;
    let scrollsNoNew = 0;
    const scrollWaitMs = SCRAPE_FAST ? 2000 : 2800;

    try {
      await currentPage.url();
    } catch (e) {
      if (currentPage && !currentPage.isClosed()) await currentPage.close().catch(() => {});
      currentPage = await browser.newPage();
      await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    }
    await currentPage.goto(config.url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    await currentPage.waitForSelector('a[href*="/items/"]', { timeout: 15000 }).catch(() => {});

    while (listings.length < countPerType && scrollCount < maxScrolls && scrollsNoNew < scrollsWithoutNew) {
      if (consecutiveErrors >= 15) {
        console.log(`   ⚠️  Too many consecutive errors, stopping this category`);
        break;
      }

      let content: string;
      try {
        content = await currentPage.content();
      } catch (contentError: any) {
        const errorMsg = contentError?.message || String(contentError);
        if (errorMsg.includes('detached') || errorMsg.includes('Frame')) {
          currentPage = await getValidPage();
          await currentPage.goto(config.url, { waitUntil: 'networkidle2', timeout: 30000 });
          await new Promise(resolve => setTimeout(resolve, 2000));
          content = await currentPage.content();
        } else {
          throw contentError;
        }
      }
      
      const cheerioModule = cheerio.default || cheerio;
      const $ = cheerioModule.load(content);
      
      // Try multiple selectors to find listings
      const itemSelectors = [
        '.items-i', 
        '.item', 
        '[data-item-id]', 
        'article',
        'a[href*="/items/"]',
        '.product-item',
        '[class*="item"]',
        '[class*="product"]'
      ];
      let items: any = null;
      
      for (const selector of itemSelectors) {
        items = $(selector);
        if (items.length > 0) {
          console.log(`   📌 Found ${items.length} items using selector: ${selector}`);
          break;
        }
      }
      
      // If still no items, try finding by link and getting parent containers
      if (!items || items.length === 0) {
        const links = $('a[href*="/items/"]');
        if (links.length > 0) {
          items = links.map((_, el) => $(el).closest('div').parent().get(0) || el).filter((_, el) => el);
          console.log(`   📌 Found ${items.length} items via links`);
        }
      }
      
      if (!items || items.length === 0) {
        console.log(`   ⚠️  No listings found after scroll ${scrollCount + 1}, scrolling again...`);
        scrollsNoNew++;
        scrollCount++;
        try {
          await currentPage.evaluate('window.scrollTo(0, document.body.scrollHeight)');
          await new Promise(resolve => setTimeout(resolve, scrollWaitMs));
        } catch (e) {}
        continue;
      }
      
      const pageListings: ScrapedListingWithImages[] = [];
      
      items.each((_, element) => {
        if (listings.length >= countPerType) return false;
        
        try {
          const $el = $(element);
          
          // Determine if element is the link itself or contains a link
          let link: any;
          let $container: any;
          
          if ($el.is('a[href*="/items/"]')) {
            // Element is the link itself
            link = $el;
            // Try to find a good container, but if not found, use the link itself
            const closestContainer = $el.closest('.items-i, .item, article, [class*="item"], [class*="product"]');
            $container = closestContainer.length > 0 ? closestContainer : $el.parent().length > 0 ? $el.parent() : $el;
          } else {
            // Element contains a link
            link = $el.find('a[href*="/items/"]').first();
            if (link.length === 0) {
              link = $el.closest('a[href*="/items/"]');
            }
            // Use the element as container
            $container = $el;
          }
          
          if (link.length === 0) return;
          
          const href = link.attr('href') || '';
          const listingIdMatch = href.match(/\/items\/(\d+)/);
          const listingId = listingIdMatch ? listingIdMatch[1] : null;
          
          if (!listingId) {
            console.log(`   ⚠️  No listing ID found for href: ${href.substring(0, 50)}`);
            return;
          }
          
          // Skip if we already have this listing
          if (listings.some(l => l.listingUrl && l.listingUrl.includes(listingId))) return;
          
          // Extract title - try multiple methods
          let title = link.text().trim() || 
                     link.find('img').attr('alt') || 
                     $container.find('[class*="title"]').text().trim() ||
                     $container.find('h1, h2, h3, h4').first().text().trim() ||
                     '';
          
          // Clean title
          title = title.replace(/\s+/g, ' ').trim();
          
          if (!title || title.length < 5) {
            // Generate title based on category and commercialType
            let categoryName = 'Əmlak';
            if (config.propertyCategory === PropertyCategory.APARTMENTS) {
              categoryName = 'Mənzil';
            } else if (config.propertyCategory === PropertyCategory.HOUSES) {
              categoryName = 'Həyət evi';
            } else if (config.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
              categoryName = 'Yeni tikili';
            } else if (config.propertyCategory === PropertyCategory.COMMERCIAL) {
              // Use commercialType to determine the correct name
              if (config.commercialType === 'office') {
                categoryName = 'Ofis';
              } else if (config.commercialType === 'garage') {
                categoryName = 'Qaraj';
              } else if (config.commercialType === 'object') {
                categoryName = 'Obyekt';
              } else {
                categoryName = 'Ofis'; // Default fallback
              }
            } else if (config.propertyCategory === PropertyCategory.LAND) {
              categoryName = 'Torpaq';
            }
            title = `${categoryName} №${listingId}`;
          }
          
          // Extract price - try multiple methods
          const priceSelectors = [
            '[class*="price"]',
            '[class*="qiymet"]',
            '[class*="cost"]',
            '.price',
            '.qiymet'
          ];
          
          let priceText = '';
          for (const selector of priceSelectors) {
            priceText = $container.find(selector).first().text().trim();
            if (priceText) break;
          }
          
          // If no price found with selectors, try regex on container text
          if (!priceText) {
            const priceMatch = $container.text().match(/(\d{1,3}(?:\s*\d{3})*)\s*₼/);
            if (priceMatch) {
              priceText = priceMatch[1].replace(/\s+/g, '');
            }
          }
          
          // If still no price, try link text
          if (!priceText) {
            const linkPriceMatch = link.text().match(/(\d{1,3}(?:\s*\d{3})*)\s*₼/);
            if (linkPriceMatch) {
              priceText = linkPriceMatch[1].replace(/\s+/g, '');
            }
          }
          
          const price = parsePrice(priceText || '0');
          
          // Only skip if price is 0 (not found) - be more lenient with price validation
          if (price === 0) {
            // Debug: log first few failures to understand the issue
            if (listings.length < 3) {
              console.log(`   🔍 Debug - Listing ${listingId}: priceText="${priceText}", container text length=${$container.text().length}`);
            }
            return;
          }
          
          // Extract location/district
          let district = '';
          const locationSelectors = [
            '[class*="location"]',
            '[class*="yer"]',
            '[class*="address"]',
            '.location',
            '.yer'
          ];
          
          for (const selector of locationSelectors) {
            const locText = $container.find(selector).first().text().trim();
            if (locText) {
              district = locText;
              break;
            }
          }
          
          // If no location found, try regex
          if (!district) {
            const locationMatch = $container.text().match(/([A-Za-zəğıöüçşƏĞIÖÜÇŞ\s]+(?:m\.|q\.|r\.|məhəllə|rayon))/i);
            if (locationMatch) {
              district = locationMatch[1].trim();
            }
          }
          
          // Extract property details from container text
          const fullText = $container.text();
          
          // Room count
          const roomMatch = fullText.match(/(\d+)\s*otaqlı/i) || fullText.match(/(\d+)\s*otaq/i);
          const roomCount = roomMatch ? parseInt(roomMatch[1]) : undefined;
          
          // Area
          const areaMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i) || fullText.match(/(\d+(?:[.,]\d+)?)\s*m\s*²/i);
          const area = areaMatch ? parseFloat(areaMatch[1].replace(',', '.')) : undefined;
          
          // Floor
          const floorMatch = fullText.match(/(\d+)\/(\d+)\s*mərtəbə/i) || fullText.match(/(\d+)\s*\/\s*(\d+)/);
          const floor = floorMatch ? parseInt(floorMatch[1]) : undefined;
          const totalFloors = floorMatch ? parseInt(floorMatch[2]) : undefined;
          
          // Extract thumbnail image
          let thumbnailUrl: string | undefined = undefined;
          const imgElement = $container.find('img').first();
          if (imgElement.length > 0) {
            thumbnailUrl = imgElement.attr('src') ||
                          imgElement.attr('data-src') ||
                          imgElement.attr('data-lazy-src') ||
                          imgElement.attr('data-original') ||
                          undefined;
          }
          
          if (thumbnailUrl) {
            if (!thumbnailUrl.startsWith('http')) {
              if (thumbnailUrl.startsWith('//')) {
                thumbnailUrl = 'https:' + thumbnailUrl;
              } else if (thumbnailUrl.startsWith('/')) {
                thumbnailUrl = 'https://bina.az' + thumbnailUrl;
              } else {
                thumbnailUrl = 'https://bina.az/' + thumbnailUrl;
              }
            }
            thumbnailUrl = thumbnailUrl.split('?')[0];
          }
          
          const fullListingUrl = href.startsWith('http') ? href : `https://bina.az${href}`;
          
          // Check for duplicate URL - skip if already seen
          if (seenUrls.has(fullListingUrl)) {
            console.log(`   ⏭️  Skipping duplicate: ${fullListingUrl.substring(0, 60)}...`);
            return;
          }
          
          // Mark URL as seen
          seenUrls.add(fullListingUrl);
          
          const description = `${roomCount ? `${roomCount} otaqlı` : ''} ${area ? `${area} m²` : ''} ${district ? `, ${district}` : ''}`.trim() || title;
          
          const listing: ScrapedListingWithImages = {
            title: title.length > 100 ? title.substring(0, 100) : title,
            price,
            listingType: config.listingType,
            propertyCategory: config.propertyCategory,
            commercialType: config.commercialType, // Set commercialType from config
            city: 'Bakı',
            district: district || undefined,
            roomCount,
            area,
            floor,
            totalFloors,
            description,
            listingUrl: fullListingUrl,
            imageUrls: [],
          };
          
          listings.push(listing);
          pageListings.push(listing);
          
          console.log(`   ✅ ${title.substring(0, 40)}... - ${price}₼`);
        } catch (error) {
          console.error(`   ❌ Error parsing listing: ${error}`);
        }
      });
      
      // Scrape images for listings: skip if SCRAPE_FAST; else parallel workers
      if (SCRAPE_FAST) {
        console.log(`   ⏩  SCRAPE_FAST=1: skipping images for ${pageListings.length} listings`);
      } else {
        console.log(`   🖼️  Scraping images for ${pageListings.length} listings (${IMAGE_WORKERS} workers)...`);
        const withUrls = pageListings.filter((l) => l.listingUrl);
        if (withUrls.length > 0) {
          const workers = Math.min(IMAGE_WORKERS, withUrls.length);
          const chunks: ScrapedListingWithImages[][] = [];
          for (let w = 0; w < workers; w++) {
            chunks.push(withUrls.filter((_, i) => i % workers === w));
          }
          const workerPages = await Promise.all(
            Array.from({ length: workers }, async () => {
              const p = await browser.newPage();
              await p.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
              return p;
            })
          );
          await Promise.all(
            chunks.map(async (chunk, wi) => {
              let pageForWorker = workerPages[wi];
              for (let i = 0; i < chunk.length; i++) {
                const listing = chunk[i];
                try {
                  const allImages = await scrapeListingDetails(pageForWorker, listing.listingUrl!, getMinImagesForCategory(listing.propertyCategory));
                  if (allImages.length > 0) {
                    listing.imageUrls = allImages;
                    if (listing.imageUrls.length > 0) listing.imageUrls[0].isPrimary = true;
                  }
                  if (i < chunk.length - 1) await new Promise((r) => setTimeout(r, 150));
                } catch (e: any) {
                  if (e?.message?.includes('detached')) {
                    try {
                      await pageForWorker.close().catch(() => {});
                      pageForWorker = await browser.newPage();
                      await pageForWorker.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
                      workerPages[wi] = pageForWorker;
                    } catch (_) {}
                  }
                }
              }
            })
          );
          for (const p of workerPages) await p.close().catch(() => {});
        }
      }
      
      console.log(`   ✅ Scroll ${scrollCount + 1}: Found ${pageListings.length} new (Total: ${listings.length}/${countPerType})`);

      if (pageListings.length === 0) {
        scrollsNoNew++;
      } else {
        scrollsNoNew = 0;
      }

      scrollCount++;
      if (listings.length >= countPerType) break;

      try {
        for (let step = 0; step < 5; step++) {
          await currentPage.evaluate('window.scrollBy(0, 700)');
          await new Promise(resolve => setTimeout(resolve, SCRAPE_FAST ? 500 : 600));
        }
        await currentPage.evaluate('window.scrollTo(0, document.body.scrollHeight)');
        await new Promise(resolve => setTimeout(resolve, scrollWaitMs));
      } catch (scrollErr) {
        console.log(`   ⚠️  Scroll failed, stopping: ${scrollErr}`);
        break;
      }
    }

    // Phase 2: Pagination fallback if we got few or no items (bina.az may support ?page= for some views)
    if (listings.length < Math.min(countPerType, 50)) {
      console.log(`   📄 Phase 2: Trying pagination (?page=N) for more listings...`);
      const separator = config.url.includes('?') ? '&' : '?';
      for (let pageNum = 1; pageNum <= 40 && listings.length < countPerType; pageNum++) {
        const pageUrl = `${config.url}${separator}page=${pageNum}`;
        try {
          await currentPage.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 30000 });
          await new Promise(resolve => setTimeout(resolve, 3000));
          const paginatedContent = await currentPage.content();
          const $p = (cheerio.default || cheerio).load(paginatedContent);
          const linkEls = $p('a[href*="/items/"]');
          if (linkEls.length === 0) break;
          let added = 0;
          linkEls.each((_: number, el: any) => {
            if (listings.length >= countPerType) return false;
            const $a = $p(el);
            const href = $a.attr('href') || '';
            const fullUrl = href.startsWith('http') ? href : `https://bina.az${href.startsWith('/') ? '' : '/'}${href}`;
            const idMatch = href.match(/\/items\/(\d+)/);
            if (!idMatch || seenUrls.has(fullUrl)) return;
            seenUrls.add(fullUrl);
            const container = $a.closest('.items-i, .item, article').length ? $a.closest('.items-i, .item, article') : $a.parent();
            const title = ($a.text() || container.text() || '').replace(/\s+/g, ' ').trim().substring(0, 100) || `Elan №${idMatch[1]}`;
            const priceText = container.find('[class*="price"], [class*="qiymet"]').first().text().trim() || container.text().match(/(\d{1,3}(?:\s*\d{3})*)\s*₼/)?.[1]?.replace(/\s/g, '');
            const price = parsePrice(priceText || '0');
            if (price === 0) return;
            const district = container.find('[class*="location"], [class*="yer"]').first().text().trim() || '';
            const roomMatch = container.text().match(/(\d+)\s*otaqlı/i);
            const areaMatch = container.text().match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
            const desc = `${roomMatch ? `${roomMatch[1]} otaqlı` : ''} ${areaMatch ? `${areaMatch[1]} m²` : ''} ${district ? `, ${district}` : ''}`.trim() || title;
            listings.push({
              title: title.length > 5 ? title : `Elan №${idMatch[1]}`,
              price,
              listingType: config.listingType,
              propertyCategory: config.propertyCategory,
              commercialType: config.commercialType,
              city: 'Bakı',
              district: district || undefined,
              roomCount: roomMatch ? parseInt(roomMatch[1]) : undefined,
              area: areaMatch ? parseFloat(areaMatch[1].replace(',', '.')) : undefined,
              description: desc,
              listingUrl: fullUrl,
              imageUrls: [],
            });
            added++;
          });
          if (added === 0) break;
          console.log(`   📄 Page ${pageNum}: +${added} (Total: ${listings.length}/${countPerType})`);
        } catch (e) {
          break;
        }
      }
    }
  } catch (error) {
    console.error(`   ❌ Error scraping ${config.name}: ${error}`);
  }

  if (listings.length < countPerType) {
    console.log(`   ⚠️  Only scraped ${listings.length}/${countPerType} listings for ${config.name}`);
  } else {
    console.log(`   ✅ Scraped ${listings.length} listings for ${config.name}`);
  }
  return listings;
}

async function createUsers(): Promise<{ owners: Customer[]; agents: Customer[] }> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const customerRepo = AppDataSource.getRepository(Customer);
  
  const owners: Customer[] = [];
  const agents: Customer[] = [];
  const existingNumbers = new Set<string>();
  
  const existingCustomers = await customerRepo.find({ select: ['mobileNumber'] });
  existingCustomers.forEach(c => existingNumbers.add(c.mobileNumber));
  
  // Create 10 owner users (Mülkiyyətçi) - 1-2 listings each
  console.log('\n👥 Creating 10 Owner users (Mülkiyyətçi)...');
  for (let i = 0; i < 10; i++) {
    const firstName = AZERBAIJANI_FIRST_NAMES[Math.floor(Math.random() * AZERBAIJANI_FIRST_NAMES.length)];
    const lastName = AZERBAIJANI_LAST_NAMES[Math.floor(Math.random() * AZERBAIJANI_LAST_NAMES.length)];
    const mobileNumber = generateUniqueMobileNumber(existingNumbers);
    
    const customer = customerRepo.create({
      mobileNumber,
      isVerified: true,
      userType: 'owner',
      profileData: { firstName, lastName },
    });
    
    const savedCustomer = await customerRepo.save(customer);
    owners.push(savedCustomer);
    console.log(`   ✅ Owner: ${firstName} ${lastName} (${mobileNumber})`);
  }
  
  // Create 15 agent users (Vasitəçi) - 5-9 listings each
  console.log('\n👥 Creating 15 Agent users (Vasitəçi)...');
  for (let i = 0; i < 15; i++) {
    const firstName = AZERBAIJANI_FIRST_NAMES[Math.floor(Math.random() * AZERBAIJANI_FIRST_NAMES.length)];
    const lastName = AZERBAIJANI_LAST_NAMES[Math.floor(Math.random() * AZERBAIJANI_LAST_NAMES.length)];
    const mobileNumber = generateUniqueMobileNumber(existingNumbers);
    
    const customer = customerRepo.create({
      mobileNumber,
      isVerified: true,
      userType: 'agent',
      profileData: { firstName, lastName },
    });
    
    const savedCustomer = await customerRepo.save(customer);
    agents.push(savedCustomer);
    console.log(`   ✅ Agent: ${firstName} ${lastName} (${mobileNumber})`);
  }
  
  console.log(`\n✅ Created ${owners.length} owners and ${agents.length} agents\n`);
  return { owners, agents };
}

async function insertListings(
  allListings: ScrapedListingWithImages[],
  owners: Customer[],
  agents: Customer[]
) {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  
  const listingRepo = AppDataSource.getRepository(Listing);
  const addressRepo = AppDataSource.getRepository(Address);
  const mediaRepo = AppDataSource.getRepository(Media);
  
  // Check for existing listings by URL (stored in propertyDetails or description)
  // We'll use a combination of title + price + address to detect duplicates
  console.log('\n🔍 Checking for duplicate listings in database...');
  const existingListings = await listingRepo.find({
    select: ['id', 'title', 'price', 'addressId'],
    relations: ['address'],
  });
  
  // Create a set of existing listing signatures (title + price + city)
  const existingSignatures = new Set<string>();
  existingListings.forEach(listing => {
    const signature = `${listing.title.toLowerCase().trim()}_${listing.price}_${listing.address?.city || ''}`;
    existingSignatures.add(signature);
  });
  
  // Filter out duplicates before inserting
  const uniqueListings = allListings.filter(scraped => {
    const signature = `${scraped.title.toLowerCase().trim()}_${scraped.price}_${scraped.city}`;
    if (existingSignatures.has(signature)) {
      console.log(`   ⏭️  Skipping duplicate in DB: ${scraped.title.substring(0, 40)}...`);
      return false;
    }
    existingSignatures.add(signature); // Mark as seen
    return true;
  });
  
  console.log(`   ✅ Filtered ${allListings.length - uniqueListings.length} duplicates, ${uniqueListings.length} unique listings to insert\n`);
  
  // Distribute ALL listings: owners first (1-2 each), then agents get the rest so every scraped listing is inserted
  let listingIndex = 0;
  let inserted = 0;
  
  // 1) Owners first (1-2 each)
  console.log('\n📥 Assigning listings to owners (1-2 each)...');
  for (const owner of owners) {
    const listingCount = Math.min(1 + Math.floor(Math.random() * 2), uniqueListings.length - listingIndex);
    for (let i = 0; i < listingCount && listingIndex < uniqueListings.length; i++) {
      const scraped = uniqueListings[listingIndex];
      listingIndex++;
      
      try {
        const address = addressRepo.create({
          city: scraped.city || 'Bakı',
          district: scraped.district,
          street: scraped.district || 'Küçə',
        });
        const savedAddress = await addressRepo.save(address);
        
        const propertyDetails: any = {};
        if (scraped.roomCount) propertyDetails.roomCount = scraped.roomCount;
        if (scraped.area) propertyDetails.area = scraped.area;
        if (scraped.floor) propertyDetails.floor = scraped.floor;
        if (scraped.totalFloors) propertyDetails.totalFloors = scraped.totalFloors;
        // Set commercialType for COMMERCIAL category listings (Ofis, Qaraj, Obyekt)
        if (scraped.propertyCategory === PropertyCategory.COMMERCIAL && scraped.commercialType) {
          propertyDetails.commercialType = scraped.commercialType;
        }
        propertyDetails.contactName = `${owner.profileData?.firstName || ''} ${owner.profileData?.lastName || ''}`.trim();
        propertyDetails.contactPhone = owner.mobileNumber;
        
        const listing = listingRepo.create({
          ownerId: owner.id,
          title: scraped.title,
          description: scraped.description || scraped.title,
          price: scraped.price,
          listingType: scraped.listingType,
          propertyCategory: scraped.propertyCategory,
          ownerType: 'owner',
          addressId: savedAddress.id,
          propertyDetails,
          status: ListingStatus.PENDING,
        });
        
        const savedListing = await listingRepo.save(listing);
        
        let imageCount = 0;
        const imagesToAddOwner = (scraped.imageUrls || []).slice(0, getMinImagesForCategory(scraped.propertyCategory));
        if (imagesToAddOwner.length > 0) {
          for (const imageData of imagesToAddOwner) {
            try {
              const media = mediaRepo.create({
                listingId: savedListing.id,
                type: MediaType.IMAGE,
                url: imageData.url,
                isPrimary: imageData.isPrimary || false,
              });
              await mediaRepo.save(media);
              imageCount++;
            } catch (e) {}
          }
        }
        
        inserted++;
        console.log(`   ✅ [Owner] ${scraped.title.substring(0, 40)}... (${imageCount} images) - ${owner.profileData?.firstName} ${owner.profileData?.lastName}`);
      } catch (error) {
        console.error(`   ❌ Error inserting: ${error}`);
      }
    }
  }
  
  // 2) Agents get ALL remaining listings (so every scraped listing is inserted)
  const remainingForAgents = uniqueListings.length - listingIndex;
  const perAgent = remainingForAgents <= 0 ? 0 : Math.max(1, Math.ceil(remainingForAgents / agents.length));
  console.log('\n📥 Assigning listings to agents (' + perAgent + ' each for remaining ' + remainingForAgents + ' listings)...');
  for (const agent of agents) {
    const listingCount = Math.min(perAgent, uniqueListings.length - listingIndex);
    for (let i = 0; i < listingCount && listingIndex < uniqueListings.length; i++) {
      const scraped = uniqueListings[listingIndex];
      listingIndex++;
      try {
        const address = addressRepo.create({
          city: scraped.city || 'Bakı',
          district: scraped.district,
          street: scraped.district || 'Küçə',
        });
        const savedAddress = await addressRepo.save(address);
        const propertyDetails: any = {};
        if (scraped.roomCount) propertyDetails.roomCount = scraped.roomCount;
        if (scraped.area) propertyDetails.area = scraped.area;
        if (scraped.floor) propertyDetails.floor = scraped.floor;
        if (scraped.totalFloors) propertyDetails.totalFloors = scraped.totalFloors;
        if (scraped.propertyCategory === PropertyCategory.COMMERCIAL && scraped.commercialType) {
          propertyDetails.commercialType = scraped.commercialType;
        }
        propertyDetails.contactName = `${agent.profileData?.firstName || ''} ${agent.profileData?.lastName || ''}`.trim();
        propertyDetails.contactPhone = agent.mobileNumber;
        const listing = listingRepo.create({
          ownerId: agent.id,
          title: scraped.title,
          description: scraped.description || scraped.title,
          price: scraped.price,
          listingType: scraped.listingType,
          propertyCategory: scraped.propertyCategory,
          ownerType: 'agent',
          addressId: savedAddress.id,
          propertyDetails,
          status: ListingStatus.PENDING,
        });
        const savedListing = await listingRepo.save(listing);
        let imageCount = 0;
        const imagesToAdd = (scraped.imageUrls || []).slice(0, getMinImagesForCategory(scraped.propertyCategory));
        if (imagesToAdd.length > 0) {
          for (const imageData of imagesToAdd) {
            try {
              const media = mediaRepo.create({
                listingId: savedListing.id,
                type: MediaType.IMAGE,
                url: imageData.url,
                isPrimary: imageData.isPrimary || false,
              });
              await mediaRepo.save(media);
              imageCount++;
            } catch (e) {}
          }
        }
        inserted++;
        console.log(`   ✅ [Agent] ${scraped.title.substring(0, 40)}... (${imageCount} images) - ${agent.profileData?.firstName} ${agent.profileData?.lastName}`);
      } catch (error) {
        console.error(`   ❌ Error inserting: ${error}`);
      }
    }
  }
  
  console.log(`\n✅ Inserted ${inserted} listings total`);
}

async function main() {
  await loadDependencies();
  console.log('🚀 Starting comprehensive test data scraper...\n');

  const targetTotal = process.env.SCRAPE_TARGET ? parseInt(process.env.SCRAPE_TARGET, 10) : 0;
  const capTotal = targetTotal > 0 ? targetTotal : null;

  const fullTarget = SCRAPE_CONFIGS.reduce((sum, c) => sum + Math.min(c.target, c.maxAvailable), 0);
  if (capTotal != null) {
    console.log(`📊 Target: ${capTotal} listings (SCRAPE_TARGET=${capTotal}; will stop when reached)\n`);
  } else {
    console.log(`📊 Target: at least 1000 listings (${fullTarget} across ${SCRAPE_CONFIGS.length} categories)\n`);
  }
  console.log(`📋 bina.az listing list: GraphQL SearchItems (itemsConnection, 16 per request, cursor); images from API`);
  console.log(`📋 Images: min per category (Apartments/Houses/New 4, Commercial 3, Land 1); ${IMAGE_WORKERS} parallel workers`);
  if (SCRAPE_FAST) console.log(`📋 SCRAPE_FAST=1: skipping image scraping (listings with 0 images)\n`);
  else console.log(`📋 Priority: more from Yeni/Köhnə/Həyət/Obyekt/Torpaq, less from Ofis/Qaraj\n`);

  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

  const allListings: ScrapedListingWithImages[] = [];
  const seenUrls = new Set<string>();

  try {
    for (let i = 0; i < SCRAPE_CONFIGS.length; i++) {
      if (capTotal != null && allListings.length >= capTotal) {
        console.log(`\n📊 Reached target ${capTotal} listings, stopping.\n`);
        break;
      }

      const config = SCRAPE_CONFIGS[i];
      const remaining = capTotal != null ? capTotal - allListings.length : undefined;
      console.log(`\n📊 Progress: ${i + 1}/${SCRAPE_CONFIGS.length} categories`);
      console.log(`📊 Total scraped so far: ${allListings.length} listings${remaining != null ? ` (need ${remaining} more)` : ''}\n`);

      try {
        const listings = await scrapeFromUrl(page, browser, config, seenUrls, remaining);
        allListings.push(...listings);
        console.log(`\n✅ Category ${i + 1} complete: ${listings.length} listings (Total: ${allListings.length})\n`);
      } catch (categoryError) {
        console.error(`\n❌ Error scraping category ${i + 1} (${config.name}): ${categoryError}`);
        console.log(`   Continuing with next category...\n`);
      }

      if (capTotal != null && allListings.length >= capTotal) break;
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  } finally {
    await browser.close();
  }
  
  console.log(`\n✅ Scraping complete! Total: ${allListings.length} listings scraped\n`);
  
  if (allListings.length > 0) {
    // Create users
    const { owners, agents } = await createUsers();
    
    // Insert listings
    await insertListings(allListings, owners, agents);
    
    console.log('\n✅ Done! All test data created.');
    console.log(`📊 Summary:`);
    console.log(`   - ${owners.length} Owner users (Mülkiyyətçi)`);
    console.log(`   - ${agents.length} Agent users (Vasitəçi)`);
    console.log(`   - ${allListings.length} Listings (all PENDING)`);
    console.log(`   - All property types covered`);
    console.log(`   - All listing types covered (Sale/Rent)`);
  } else {
    console.log('❌ No listings scraped');
  }
  
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
  
  process.exit(0);
}

main();


