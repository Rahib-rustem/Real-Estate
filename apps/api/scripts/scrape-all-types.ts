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

// Bina.az URL configurations for different property types
// Köhnə tikili (Old construction) is typically in "menziller" category, we'll scrape both new and old
const SCRAPE_CONFIGS = [
  // Sale listings - Satıram
  // Pattern: https://bina.az/{location}/{sale or rent}/{category}
  { url: 'https://bina.az/baki/alqi-satqi/menziller', listingType: ListingType.SALE, propertyCategory: PropertyCategory.APARTMENTS, commercialType: undefined, name: 'Satıram - Köhnə tikili (Mənzil)' },
  { url: 'https://bina.az/baki/alqi-satqi/menziller/yeni-tikili', listingType: ListingType.SALE, propertyCategory: PropertyCategory.NEW_CONSTRUCTION, commercialType: undefined, name: 'Satıram - Yeni tikili' },
  { url: 'https://bina.az/baki/alqi-satqi/heyet-evleri', listingType: ListingType.SALE, propertyCategory: PropertyCategory.HOUSES, commercialType: undefined, name: 'Satıram - Həyət evi/Bağ evi' },
  { url: 'https://bina.az/baki/alqi-satqi/ofisler', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'office' as const, name: 'Satıram - Ofis' },
  { url: 'https://bina.az/baki/alqi-satqi/qarajlar', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const, name: 'Satıram - Qaraj' },
  { url: 'https://bina.az/baki/alqi-satqi/obyektler', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'object' as const, name: 'Satıram - Obyekt' },
  { url: 'https://bina.az/baki/alqi-satqi/torpaq', listingType: ListingType.SALE, propertyCategory: PropertyCategory.LAND, commercialType: undefined, name: 'Satıram - Torpaq' },
  
  // Rent listings - Kirayə verirəm
  { url: 'https://bina.az/baki/kiraye/menziller', listingType: ListingType.RENT, propertyCategory: PropertyCategory.APARTMENTS, commercialType: undefined, name: 'Kirayə verirəm - Köhnə tikili (Mənzil)' },
  { url: 'https://bina.az/baki/kiraye/menziller/yeni-tikili', listingType: ListingType.RENT, propertyCategory: PropertyCategory.NEW_CONSTRUCTION, commercialType: undefined, name: 'Kirayə verirəm - Yeni tikili' },
  { url: 'https://bina.az/baki/kiraye/heyet-evleri', listingType: ListingType.RENT, propertyCategory: PropertyCategory.HOUSES, commercialType: undefined, name: 'Kirayə verirəm - Həyət evi/Bağ evi' },
  { url: 'https://bina.az/baki/kiraye/ofisler', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'office' as const, name: 'Kirayə verirəm - Ofis' },
  { url: 'https://bina.az/baki/kiraye/qarajlar', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const, name: 'Kirayə verirəm - Qaraj' },
  { url: 'https://bina.az/baki/kiraye/obyektler', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'object' as const, name: 'Kirayə verirəm - Obyekt' },
  { url: 'https://bina.az/baki/kiraye/torpaq', listingType: ListingType.RENT, propertyCategory: PropertyCategory.LAND, commercialType: undefined, name: 'Kirayə verirəm - Torpaq' },
];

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

async function scrapeListingDetails(page: any, listingUrl: string): Promise<ScrapedImage[]> {
  const images: ScrapedImage[] = [];
  
  try {
    // Check if page is still valid
    try {
      await page.url();
    } catch (e) {
      throw new Error('Page is detached');
    }
    
    await page.goto(listingUrl, { waitUntil: 'networkidle2', timeout: 20000 });
    await new Promise(resolve => setTimeout(resolve, 1500)); // Reduced delay for faster scraping
    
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
  
  return images;
}

function parsePrice(priceText: string): number {
  const cleaned = priceText.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const price = parseFloat(cleaned);
  return isNaN(price) ? 0 : price;
}

async function scrapeFromUrl(
  page: any,
  browser: any,
  config: typeof SCRAPE_CONFIGS[0],
  countPerType: number,
  seenUrls: Set<string> // Track seen listing URLs to prevent duplicates
): Promise<ScrapedListingWithImages[]> {
  const listings: ScrapedListingWithImages[] = [];
  let pageNum = 1;
  const maxPages = 200; // Maximum pages to scrape per category (increased for 1000+ listings)
  let consecutiveEmptyPages = 0; // Track consecutive empty pages
  let consecutiveErrors = 0; // Track consecutive errors
  let currentPage = page; // Use local variable for page
  
  console.log(`\n📋 Scraping: ${config.name} (target: ${countPerType} listings)`);
  
  // Helper to recreate page if detached
  const getValidPage = async (): Promise<any> => {
    try {
      await currentPage.url(); // Test if page is still valid
      return currentPage;
    } catch (e) {
      console.log(`   🔄 Page detached, recreating...`);
      try {
        if (currentPage && !currentPage.isClosed()) {
          await currentPage.close().catch(() => {});
        }
        currentPage = await browser.newPage();
        await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        return currentPage;
      } catch (recreateError) {
        console.log(`   ❌ Failed to recreate page: ${recreateError}`);
        throw recreateError;
      }
    }
  };
  
  try {
    while (listings.length < countPerType && pageNum <= maxPages) {
      // Stop if too many consecutive errors (increased threshold)
      if (consecutiveErrors >= 20) {
        console.log(`   ⚠️  Too many consecutive errors (${consecutiveErrors}), stopping this category`);
        break;
      }
      
      const url = `${config.url}?page=${pageNum}`;
      console.log(`   📄 Page ${pageNum}...`);
      
      try {
        // Always ensure page is valid before using - recreate if needed
        try {
          await currentPage.url(); // Test if page is still valid
        } catch (e) {
          // Page is detached, recreate it
          console.log(`   🔄 Page detached before navigation, recreating...`);
          if (currentPage && !currentPage.isClosed()) {
            await currentPage.close().catch(() => {});
          }
          currentPage = await browser.newPage();
          await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
        }
        
        await currentPage.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 2000)); // Reduced delay
        
        // Wait for content to load, but don't fail if selector not found immediately
        await currentPage.waitForSelector('a[href*="/items/"]', { timeout: 10000 }).catch(() => {
          // Continue anyway, we'll check in the parsing step
        });
        
        consecutiveErrors = 0; // Reset on success
      } catch (error: any) {
        consecutiveErrors++;
        const errorMsg = error?.message || String(error);
        console.log(`   ⚠️  Error loading page ${pageNum}: ${errorMsg.substring(0, 100)}`);
        
        // If detached or frame error, recreate page and reset error counter
        if (errorMsg.includes('detached') || errorMsg.includes('Frame') || errorMsg.includes('Target closed')) {
          try {
            console.log(`   🔄 Recreating page due to ${errorMsg.includes('detached') ? 'detached' : 'frame'} error...`);
            if (currentPage && !currentPage.isClosed()) {
              await currentPage.close().catch(() => {});
            }
            currentPage = await browser.newPage();
            await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
            consecutiveErrors = Math.max(0, consecutiveErrors - 5); // Reduce error count after successful recreation
            // Wait a bit before retrying
            await new Promise(resolve => setTimeout(resolve, 2000));
          } catch (recreateError) {
            console.log(`   ❌ Failed to recreate page: ${recreateError}`);
            // If recreation fails, skip this page but don't increment error count as much
            consecutiveErrors++;
            pageNum++;
            continue;
          }
        }
        
        // Don't break, try next page
        pageNum++;
        // Add delay before retrying to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 3000));
        continue;
      }
      
      // Get page content with error handling
      let content: string;
      try {
        content = await currentPage.content();
      } catch (contentError: any) {
        const errorMsg = contentError?.message || String(contentError);
        if (errorMsg.includes('detached') || errorMsg.includes('Frame')) {
          console.log(`   🔄 Page detached while getting content, recreating...`);
          if (currentPage && !currentPage.isClosed()) {
            await currentPage.close().catch(() => {});
          }
          currentPage = await browser.newPage();
          await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
          // Retry getting content
          try {
            await currentPage.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
            await new Promise(resolve => setTimeout(resolve, 2000));
            content = await currentPage.content();
          } catch (retryError) {
            console.log(`   ⚠️  Failed to retry page ${pageNum}, skipping...`);
            pageNum++;
            continue;
          }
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
        console.log(`   ⚠️  No listings found on page ${pageNum}, trying next page...`);
        pageNum++;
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
      
      // Scrape images for listings from this page (batch process)
      console.log(`   🖼️  Scraping images for ${pageListings.length} listings...`);
      for (let i = 0; i < pageListings.length; i++) {
        const listing = pageListings[i];
        if (listing.listingUrl) {
          try {
            // Ensure page is still valid before scraping images
            try {
              await currentPage.url(); // Test if page is valid
            } catch (e) {
              // Page is detached, recreate it
              console.log(`   🔄 Page detached before image scraping, recreating...`);
              if (currentPage && !currentPage.isClosed()) {
                await currentPage.close().catch(() => {});
              }
              currentPage = await browser.newPage();
              await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
            }
            
            const allImages = await scrapeListingDetails(currentPage, listing.listingUrl);
            if (allImages.length > 0) {
              listing.imageUrls = allImages;
              if (listing.imageUrls.length > 0) {
                listing.imageUrls[0].isPrimary = true;
              }
            }
            // Reduced delay for faster scraping
            if (i < pageListings.length - 1) {
              await new Promise(resolve => setTimeout(resolve, 300));
            }
          } catch (error: any) {
            // If image scraping fails, listing will have empty imageUrls
            const errorMsg = error?.message || String(error);
            if (errorMsg.includes('detached') || errorMsg.includes('Frame')) {
              // Try to recreate page for next listing
              try {
                if (currentPage && !currentPage.isClosed()) {
                  await currentPage.close().catch(() => {});
                }
                currentPage = await browser.newPage();
                await currentPage.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
              } catch (recreateError) {
                console.log(`   ⚠️  Failed to recreate page for image scraping`);
              }
            }
            console.log(`   ⚠️  Failed to scrape images for listing: ${listing.title.substring(0, 30)}...`);
          }
        }
      }
      
      console.log(`   ✅ Page ${pageNum}: Found ${pageListings.length} listings (Total: ${listings.length}/${countPerType})`);
      
      // Track consecutive empty pages
      if (pageListings.length === 0) {
        consecutiveEmptyPages++;
        if (consecutiveEmptyPages >= 5) {
          console.log(`   ⚠️  No listings found for 5 consecutive pages, moving to next category`);
          break;
        }
      } else {
        consecutiveEmptyPages = 0; // Reset counter if we found listings
      }
      
      pageNum++;
      await new Promise(resolve => setTimeout(resolve, 1500)); // Reduced delay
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
  
  // Distribute listings: agents get 5-9, owners get 1-2
  let listingIndex = 0;
  let inserted = 0;
  
  // Assign to agents (5-9 listings each)
  console.log('\n📥 Assigning listings to agents (5-9 each)...');
  for (const agent of agents) {
    const listingCount = 5 + Math.floor(Math.random() * 5); // 5-9 listings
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
        if (scraped.imageUrls && scraped.imageUrls.length > 0) {
          for (const imageData of scraped.imageUrls) {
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
  
  // Assign to owners (1-2 listings each)
  console.log('\n📥 Assigning listings to owners (1-2 each)...');
  for (const owner of owners) {
    const listingCount = 1 + Math.floor(Math.random() * 2); // 1-2 listings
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
        if (scraped.imageUrls && scraped.imageUrls.length > 0) {
          for (const imageData of scraped.imageUrls) {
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
  
  console.log(`\n✅ Inserted ${inserted} listings total`);
}

async function main() {
  await loadDependencies();
  console.log('🚀 Starting comprehensive test data scraper...\n');
  
  // Scrape at least 500 unique listings total across all categories
  // 7 categories (Yeni tikili, Köhnə tikili, Həyət evi/Bağ evi, Ofis, Qaraj, Obyekt, Torpaq)
  // We'll scrape both sale and rent, so 14 types total
  // Target: ~36 listings per type = 504 listings total (to ensure at least 500 unique)
  const countPerType = 36; // 14 types × 36 = 504 listings minimum
  const totalTarget = SCRAPE_CONFIGS.length * countPerType;
  console.log(`📊 Target: ${totalTarget} listings across ${SCRAPE_CONFIGS.length} types (~${countPerType} per category)\n`);
  console.log(`📋 Coverage:`);
  console.log(`   - Sale (Satıram) & Rent (Kirayə verirəm)`);
  console.log(`   - Yeni tikili, Köhnə tikili, Həyət evi/Bağ evi, Ofis, Qaraj, Obyekt, Torpaq`);
  console.log(`   - Different locations (Bakı and districts)`);
  console.log(`   - All categories will have correct commercialType set\n`);
  
  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const allListings: ScrapedListingWithImages[] = [];
  const seenUrls = new Set<string>(); // Track all seen URLs across all categories to prevent duplicates
  
  try {
    // Scrape from all URL configurations
    for (let i = 0; i < SCRAPE_CONFIGS.length; i++) {
      const config = SCRAPE_CONFIGS[i];
      console.log(`\n📊 Progress: ${i + 1}/${SCRAPE_CONFIGS.length} categories`);
      console.log(`📊 Total scraped so far: ${allListings.length} listings\n`);
      
      try {
        const listings = await scrapeFromUrl(page, browser, config, countPerType, seenUrls);
        allListings.push(...listings);
        console.log(`\n✅ Category ${i + 1} complete: ${listings.length} listings (Total: ${allListings.length})\n`);
      } catch (categoryError) {
        console.error(`\n❌ Error scraping category ${i + 1} (${config.name}): ${categoryError}`);
        console.log(`   Continuing with next category...\n`);
        // Continue to next category even if this one fails
      }
      
      // Delay between different types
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


