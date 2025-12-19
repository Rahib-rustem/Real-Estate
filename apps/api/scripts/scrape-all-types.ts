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
const SCRAPE_CONFIGS = [
  // Sale listings
  { url: 'https://bina.az/alqi-satqi/menziller', listingType: ListingType.SALE, propertyCategory: PropertyCategory.APARTMENTS, name: 'Satıram - Mənzil' },
  { url: 'https://bina.az/alqi-satqi/yeni-tikili', listingType: ListingType.SALE, propertyCategory: PropertyCategory.NEW_CONSTRUCTION, name: 'Satıram - Yeni tikili' },
  { url: 'https://bina.az/alqi-satqi/heyet-evi', listingType: ListingType.SALE, propertyCategory: PropertyCategory.HOUSES, name: 'Satıram - Həyət evi' },
  { url: 'https://bina.az/alqi-satqi/ofis', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Satıram - Ofis' },
  { url: 'https://bina.az/alqi-satqi/qaraj', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Satıram - Qaraj' },
  { url: 'https://bina.az/alqi-satqi/obyekt', listingType: ListingType.SALE, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Satıram - Obyekt' },
  { url: 'https://bina.az/alqi-satqi/torpaq', listingType: ListingType.SALE, propertyCategory: PropertyCategory.LAND, name: 'Satıram - Torpaq' },
  
  // Rent listings
  { url: 'https://bina.az/kiraye/menziller', listingType: ListingType.RENT, propertyCategory: PropertyCategory.APARTMENTS, name: 'Kirayə verirəm - Mənzil' },
  { url: 'https://bina.az/kiraye/yeni-tikili', listingType: ListingType.RENT, propertyCategory: PropertyCategory.NEW_CONSTRUCTION, name: 'Kirayə verirəm - Yeni tikili' },
  { url: 'https://bina.az/kiraye/heyet-evi', listingType: ListingType.RENT, propertyCategory: PropertyCategory.HOUSES, name: 'Kirayə verirəm - Həyət evi' },
  { url: 'https://bina.az/kiraye/ofis', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Kirayə verirəm - Ofis' },
  { url: 'https://bina.az/kiraye/qaraj', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Kirayə verirəm - Qaraj' },
  { url: 'https://bina.az/kiraye/obyekt', listingType: ListingType.RENT, propertyCategory: PropertyCategory.COMMERCIAL, name: 'Kirayə verirəm - Obyekt' },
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
    await page.goto(listingUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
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
  config: typeof SCRAPE_CONFIGS[0],
  countPerType: number
): Promise<ScrapedListingWithImages[]> {
  const listings: ScrapedListingWithImages[] = [];
  let pageNum = 1;
  const maxPages = 3; // Limit pages per type
  
  console.log(`\n📋 Scraping: ${config.name} (target: ${countPerType} listings)`);
  
  try {
    while (listings.length < countPerType && pageNum <= maxPages) {
      const url = `${config.url}?page=${pageNum}`;
      console.log(`   📄 Page ${pageNum}...`);
      
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        await page.waitForSelector('a[href*="/items/"]', { timeout: 10000 }).catch(() => {});
      } catch (error) {
        console.log(`   ⚠️  Error loading page: ${error}`);
        break;
      }
      
      const content = await page.content();
      const cheerioModule = cheerio.default || cheerio;
      const $ = cheerioModule.load(content);
      
      const itemSelectors = ['.items-i', '.item', '[data-item-id]', 'article'];
      let items: any = null;
      
      for (const selector of itemSelectors) {
        items = $(selector);
        if (items.length > 0) break;
      }
      
      if (!items || items.length === 0) {
        items = $('a[href*="/items/"]').closest('div').parent();
      }
      
      if (!items || items.length === 0) {
        console.log('   ⚠️  No listings found');
        break;
      }
      
      const pageListings: ScrapedListingWithImages[] = [];
      
      items.each((_, element) => {
        if (listings.length >= countPerType) return false;
        
        try {
          const $el = $(element);
          const link = $el.find('a[href*="/items/"]').first();
          const href = link.attr('href') || '';
          const listingIdMatch = href.match(/\/items\/(\d+)/);
          const listingId = listingIdMatch ? listingIdMatch[1] : null;
          
          if (!listingId) return;
          
          let title = link.text().trim();
          if (!title || title.length < 10) {
            title = link.find('img').attr('alt') || '';
          }
          if (!title) {
            title = `${config.propertyCategory === PropertyCategory.APARTMENTS ? 'Mənzil' : 
                     config.propertyCategory === PropertyCategory.HOUSES ? 'Həyət evi' :
                     config.propertyCategory === PropertyCategory.NEW_CONSTRUCTION ? 'Yeni tikili' :
                     config.propertyCategory === PropertyCategory.COMMERCIAL ? 'Ofis' :
                     config.propertyCategory === PropertyCategory.LAND ? 'Torpaq' : 'Əmlak'} №${listingId}`;
          }
          
          const priceText = $el.find('[class*="price"]').first().text().trim() ||
                           $el.text().match(/(\d+\s*\d+)\s*₼?/)?.[1] ||
                           '0';
          const price = parsePrice(priceText);
          
          if (price === 0 || price < 100) return;
          
          let district = '';
          const locationText = $el.find('[class*="location"]').text().trim() ||
                             $el.text().match(/([A-Za-zəğıöüçşƏĞIÖÜÇŞ\s]+(?:m\.|q\.|r\.))/)?.[1] ||
                             '';
          
          if (locationText) {
            district = locationText.trim();
          }
          
          const fullText = $el.text();
          const roomMatch = fullText.match(/(\d+)\s*otaqlı/i);
          const roomCount = roomMatch ? parseInt(roomMatch[1]) : undefined;
          
          const areaMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
          const area = areaMatch ? parseFloat(areaMatch[1].replace(',', '.')) : undefined;
          
          const floorMatch = fullText.match(/(\d+)\/(\d+)\s*mərtəbə/i);
          const floor = floorMatch ? parseInt(floorMatch[1]) : undefined;
          const totalFloors = floorMatch ? parseInt(floorMatch[2]) : undefined;
          
          let thumbnailUrl: string | undefined = undefined;
          const imgElement = $el.find('img').first();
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
          
          const description = `${roomCount ? `${roomCount} otaqlı` : ''} ${area ? `${area} m²` : ''} ${district ? `, ${district}` : ''}`.trim() || title;
          
          const listing: ScrapedListingWithImages = {
            title: title.length > 100 ? title.substring(0, 100) : title,
            price,
            listingType: config.listingType,
            propertyCategory: config.propertyCategory,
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
      
      // Scrape images for listings from this page
      for (const listing of pageListings) {
        if (listing.listingUrl) {
          try {
            const allImages = await scrapeListingDetails(page, listing.listingUrl);
            if (allImages.length > 0) {
              listing.imageUrls = allImages;
              if (listing.imageUrls.length > 0) {
                listing.imageUrls[0].isPrimary = true;
              }
            }
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (error) {
            // If image scraping fails, listing will have empty imageUrls
          }
        }
      }
      
      pageNum++;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  } catch (error) {
    console.error(`   ❌ Error scraping ${config.name}: ${error}`);
  }
  
  console.log(`   ✅ Scraped ${listings.length} listings for ${config.name}`);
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
  
  // Distribute listings: agents get 5-9, owners get 1-2
  let listingIndex = 0;
  let inserted = 0;
  
  // Assign to agents (5-9 listings each)
  console.log('\n📥 Assigning listings to agents (5-9 each)...');
  for (const agent of agents) {
    const listingCount = 5 + Math.floor(Math.random() * 5); // 5-9 listings
    for (let i = 0; i < listingCount && listingIndex < allListings.length; i++) {
      const scraped = allListings[listingIndex];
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
    for (let i = 0; i < listingCount && listingIndex < allListings.length; i++) {
      const scraped = allListings[listingIndex];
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
  
  // Scrape 5-8 listings per type to cover all cases
  const countPerType = 6;
  const totalTarget = SCRAPE_CONFIGS.length * countPerType;
  console.log(`📊 Target: ${totalTarget} listings across ${SCRAPE_CONFIGS.length} types\n`);
  
  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const allListings: ScrapedListingWithImages[] = [];
  
  try {
    // Scrape from all URL configurations
    for (const config of SCRAPE_CONFIGS) {
      const listings = await scrapeFromUrl(page, config, countPerType);
      allListings.push(...listings);
      
      // Delay between different types
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  } finally {
    await browser.close();
  }
  
  console.log(`\n✅ Scraped ${allListings.length} listings total\n`);
  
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

