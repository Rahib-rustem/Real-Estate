import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  Listing,
  Address,
  Customer,
  Media,
  Promotion,
  TransactionEntity,
  AppDataSource as DatabaseAppDataSource,
} from '@apartments/database';
import {
  ListingType,
  PropertyCategory,
  ListingStatus,
  MediaType,
  PromotionType,
  PromotionStatus,
  TransactionType,
  TransactionStatus,
} from '@apartments/shared';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const AppDataSource = DatabaseAppDataSource;

// Azerbaijani names for users
const AZERBAIJANI_NAMES = [
  'Namiq', 'Kamil', 'Tural', 'Akif', 'Rəşad', 'Elçin', 'Ruslan', 'Vüsal',
  'Orxan', 'Elnur', 'Ramin', 'Fuad', 'Rəşid', 'Samir', 'Nigar', 'Leyla',
  'Aygün', 'Gülnar', 'Sevinc', 'Nərgiz', 'Ülviyyə', 'Aysel', 'Günel', 'Lala',
  'Rəna', 'Aysu', 'Günay', 'Leyli', 'Nərmin', 'Səbinə', 'Tural', 'Rəşad'
];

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
      } catch (e) {
        // Continue to next path
      }
    }
    if (!puppeteer) {
      throw new Error('puppeteer not found. Please run: npm install puppeteer --save-dev');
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
      } catch (e) {
        // Continue to next path
      }
    }
    if (!cheerio) {
      throw new Error('cheerio not found. Please run: npm install cheerio --save-dev');
    }
  }
}

interface ScrapedListingWithImages {
  title: string;
  price: number;
  listingType: ListingType;
  propertyCategory: PropertyCategory;
  city: string;
  district?: string;
  street?: string;
  roomCount?: number;
  area?: number;
  floor?: number;
  totalFloors?: number;
  description?: string;
  imageUrl?: string;
  listingUrl?: string;
  imageUrls: Array<{ url: string; isPrimary?: boolean }>;
}

function parsePrice(priceText: string): number {
  const cleaned = priceText.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const price = parseFloat(cleaned);
  return isNaN(price) ? 0 : price;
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

// Scrape listing details for images
async function scrapeListingDetails(page: any, listingUrl: string): Promise<Array<{ url: string; isPrimary?: boolean }>> {
  const images: Array<{ url: string; isPrimary?: boolean }> = [];
  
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
      $(selector).each((_: number, element: any) => {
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
      $('img').each((_: number, element: any) => {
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

// Scrape listings from bina.az
async function scrapeListings(count: number = 120): Promise<ScrapedListingWithImages[]> {
  await loadDependencies();
  console.log(`🌐 Scraping ${count} listings from bina.az...\n`);
  
  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const listings: ScrapedListingWithImages[] = [];
  let pageNum = 1;
  const maxPages = 30;
  
  try {
    while (listings.length < count && pageNum <= maxPages) {
      const pageListings: ScrapedListingWithImages[] = [];
      const url = `https://bina.az/alqi-satqi/menziller?page=${pageNum}`;
      console.log(`📄 Scraping page ${pageNum}...`);
      
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        await page.waitForSelector('a[href*="/items/"]', { timeout: 10000 }).catch(() => {
          console.log('⚠️  Listings not found, trying alternative approach...');
        });
      } catch (error) {
        console.error(`❌ Error loading page ${pageNum}:`, error);
        pageNum++;
        continue;
      }
      
      const content = await page.content();
      const cheerioModule = cheerio.default || cheerio;
      const $ = cheerioModule.load(content);
      
      const itemSelectors = ['.items-i', '.item', '[data-item-id]', 'article'];
      
      let items: any = null;
      for (const selector of itemSelectors) {
        items = $(selector);
        if (items.length > 0) {
          console.log(`   Found ${items.length} listings using selector: ${selector}`);
          break;
        }
      }
      
      if (!items || items.length === 0) {
        items = $('a[href*="/items/"]').closest('div').parent();
      }
      
      if (!items || items.length === 0) {
        console.log('⚠️  No listings found on page');
        pageNum++;
        continue;
      }
      
      const itemsArray: any[] = [];
      items.each((_: number, element: any) => {
        if (itemsArray.length >= (count - listings.length)) return false;
        itemsArray.push(element);
      });
      
      for (const element of itemsArray) {
        if (listings.length >= count) break;
      
        try {
          const $el = $(element);
          
          const link = $el.find('a[href*="/items/"]').first();
          const href = link.attr('href') || '';
          const listingIdMatch = href.match(/\/items\/(\d+)/);
          const listingId = listingIdMatch ? listingIdMatch[1] : null;
          
          if (!listingId) continue;
          
          let title = link.text().trim();
          if (!title || title.length < 10) {
            title = link.find('img').attr('alt') || '';
          }
          if (!title) {
            title = `Mənzil №${listingId}`;
          }
          
          const priceText = $el.find('[class*="price"]').first().text().trim() ||
                           $el.text().match(/(\d+\s*\d+)\s*₼?/)?.[1] ||
                           '0';
          const price = parsePrice(priceText);
          
          if (price === 0 || price < 1000) continue;
          
          let district = '';
          let city = 'Bakı';
          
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
            listingType: ListingType.SALE,
            propertyCategory: PropertyCategory.APARTMENTS,
            city,
            district: district || undefined,
            roomCount,
            area,
            floor,
            totalFloors,
            description,
            imageUrl: thumbnailUrl,
            listingUrl: fullListingUrl,
            imageUrls: [],
          };
          
          listings.push(listing);
          pageListings.push(listing);
          
          console.log(`✅ Scraped: ${title.substring(0, 50)}... - ${price}₼`);
        } catch (error) {
          console.error('❌ Error parsing listing:', error);
        }
      }
      
      // Scrape images for listings on this page
      console.log(`   📸 Scraping images for ${pageListings.length} listings...`);
      
      for (const listing of pageListings) {
        if (listing.listingUrl) {
          try {
            const allImages = await scrapeListingDetails(page, listing.listingUrl);
            if (allImages.length > 0) {
              listing.imageUrls = allImages;
              if (listing.imageUrls.length > 0) {
                listing.imageUrls[0].isPrimary = true;
              }
            } else if (listing.imageUrl) {
              listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
            }
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (error) {
            if (listing.imageUrl) {
              listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
            }
          }
        } else if (listing.imageUrl) {
          listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
        }
      }
      
      if (listings.length < count) {
        pageNum++;
        await new Promise(resolve => setTimeout(resolve, 2000));
      } else {
        break;
      }
    }
  } catch (error) {
    console.error('❌ Error scraping:', error);
  } finally {
    await browser.close();
  }
  
  console.log(`\n✅ Scraped ${listings.length} listings with images\n`);
  return listings;
}

// Create unverified users (NEW tier users)
// NEW users can create max 3 active listings, so we need enough users for 100+ listings
async function createUnverifiedUsers(count: number = 40): Promise<Customer[]> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const customerRepo = AppDataSource.getRepository(Customer);
  
  const existingNumbers = new Set<string>();
  const existingCustomers = await customerRepo.find({ select: ['mobileNumber'] });
  existingCustomers.forEach(c => existingNumbers.add(c.mobileNumber));
  
  const users: Customer[] = [];
  
  for (let i = 0; i < count; i++) {
    const firstName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const lastName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const mobileNumber = generateUniqueMobileNumber(existingNumbers);
    
    // Mix of owner and agent types
    const userType = i % 2 === 0 ? 'owner' : 'agent';
    
    const customer = customerRepo.create({
      mobileNumber,
      isVerified: false, // NOT VERIFIED - will be NEW tier
      userType: userType,
      profileData: {
        firstName,
        lastName,
      },
    });
    
    const savedCustomer = await customerRepo.save(customer);
    const userTypeLabel = userType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)';
    console.log(`✅ Created UNVERIFIED ${userTypeLabel}: ${firstName} ${lastName} (${mobileNumber})`);
    users.push(savedCustomer);
  }
  
  return users;
}

interface CreatedListing {
  listingId: string;
  title: string;
  userId: string;
  propertyCategory: PropertyCategory;
  listingType: ListingType;
  ownerType: 'owner' | 'agent';
}

// Create PENDING listings from scraped data
async function createPendingListings(
  users: Customer[],
  scrapedListings: ScrapedListingWithImages[],
  targetCount: number = 100
): Promise<CreatedListing[]> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  
  const listingRepo = AppDataSource.getRepository(Listing);
  const addressRepo = AppDataSource.getRepository(Address);
  const mediaRepo = AppDataSource.getRepository(Media);
  
  // Define all property categories and types we need
  const propertyCategories: PropertyCategory[] = [
    PropertyCategory.APARTMENTS,
    PropertyCategory.HOUSES,
    PropertyCategory.NEW_CONSTRUCTION,
    PropertyCategory.COMMERCIAL,
    PropertyCategory.LAND,
  ];
  
  const listingTypes: ListingType[] = [ListingType.SALE, ListingType.RENT];
  const ownerTypes: ('owner' | 'agent')[] = ['owner', 'agent'];
  
  const districts = ['Nəsimi', 'Yasamal', 'Nərimanov', 'Səbail', 'Binəqədi', 'Suraxanı', 'Xətai', 'Sabunçu'];
  
  console.log(`\n📋 Creating ${targetCount} PENDING listings...\n`);
  console.log(`   Users: ${users.length} (each can create max 3 active listings)`);
  console.log(`   Scraped listings: ${scrapedListings.length}\n`);
  
  const createdListings: CreatedListing[] = [];
  const userListingCounts = new Map<string, number>(); // Track listings per user
  
  // Initialize user counts
  users.forEach(user => userListingCounts.set(user.id, 0));
  
  for (let i = 0; i < targetCount && i < scrapedListings.length * 2; i++) {
    try {
      // Find a user who hasn't reached their limit (max 3 active listings for NEW tier)
      let user: Customer | undefined;
      for (const u of users) {
        const count = userListingCounts.get(u.id) || 0;
        if (count < 3) { // NEW tier limit: 3 active listings
          user = u;
          break;
        }
      }
      
      // If all users reached limit, cycle through them anyway (for testing)
      if (!user) {
        user = users[i % users.length];
      }
      
      const baseListing = scrapedListings[i % scrapedListings.length];
      
      // Distribute across categories
      const propertyCategory = propertyCategories[i % propertyCategories.length];
      const listingType = listingTypes[i % listingTypes.length];
      const ownerType = ownerTypes[i % ownerTypes.length];
      
      // Modify title based on category
      let title = baseListing.title;
      title = title.split(' - ')[0].trim();
      
      if (propertyCategory === PropertyCategory.HOUSES) {
        title = title.replace(/mənzil/i, 'ev').replace(/otaqlı/i, 'otaqlı ev');
      } else if (propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
        title = title.replace(/mənzil/i, 'yeni tikili');
      } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
        const commercialTypes = ['Ofis', 'Qaraj', 'Obyekt'];
        const commercialType = commercialTypes[i % commercialTypes.length];
        title = `${commercialType}${baseListing.area ? `, ${baseListing.area} m²` : ''}${baseListing.district ? `, ${baseListing.district}` : ''}`;
      } else if (propertyCategory === PropertyCategory.LAND) {
        const landArea = Math.floor(Math.random() * 10) + 3;
        title = `Torpaq sahəsi, ${landArea} sot${baseListing.district ? `, ${baseListing.district}` : ''}`;
      }
      
      const uniqueId = `${Date.now()}-${i}-${Math.random().toString(36).substring(7)}`;
      title = `${title} - ${uniqueId}`;
      
      // Adjust price
      let price = baseListing.price;
      if (listingType === ListingType.RENT) {
        price = Math.floor(baseListing.price * 0.006);
        if (price < 100) price = 300 + Math.floor(Math.random() * 700);
      }
      
      if (propertyCategory === PropertyCategory.LAND) {
        price = listingType === ListingType.SALE
          ? Math.floor(Math.random() * 50000) + 10000
          : Math.floor(Math.random() * 500) + 200;
      } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
        price = listingType === ListingType.SALE
          ? Math.floor(Math.random() * 200000) + 50000
          : Math.floor(Math.random() * 2000) + 500;
      }
      
      // Create address
      const district = districts[i % districts.length];
      const address = addressRepo.create({
        city: baseListing.city || 'Bakı',
        district: district,
        street: `${district} küçəsi`,
      });
      const savedAddress = await addressRepo.save(address);
      
      // Create property details
      const propertyDetails: any = {
        contactName: `${user.profileData?.firstName || ''} ${user.profileData?.lastName || ''}`.trim(),
        contactPhone: user.mobileNumber,
      };
      
      if (propertyCategory !== PropertyCategory.LAND && propertyCategory !== PropertyCategory.COMMERCIAL) {
        if (baseListing.roomCount) propertyDetails.roomCount = baseListing.roomCount;
      }
      if (propertyCategory !== PropertyCategory.LAND) {
        if (baseListing.area) propertyDetails.area = baseListing.area;
      }
      if (propertyCategory === PropertyCategory.LAND) {
        const landArea = Math.floor(Math.random() * 10) + 3;
        propertyDetails.landAreaSot = landArea;
      }
      if (propertyCategory === PropertyCategory.APARTMENTS || propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
        if (baseListing.floor) propertyDetails.floor = baseListing.floor;
        if (baseListing.totalFloors) propertyDetails.totalFloors = baseListing.totalFloors;
      }
      
      if (propertyCategory === PropertyCategory.COMMERCIAL) {
        const commercialTypes = ['office', 'garage', 'object'];
        propertyDetails.commercialType = commercialTypes[i % commercialTypes.length];
      }
      
      if (propertyCategory === PropertyCategory.APARTMENTS) {
        propertyDetails.buildingType = i % 2 === 0 ? 'new' : 'old'; // Yeni tikili / Köhnə tikili
      }
      
      if (listingType === ListingType.RENT && propertyCategory !== PropertyCategory.LAND) {
        propertyDetails.rentalType = Math.random() > 0.5 ? 'long_term' : 'daily';
      }
      
      const description = `${title.split(' - ')[0]}. ${listingType === ListingType.SALE ? 'Satıram' : 'Kirayə verirəm'}. ${district} rayonunda yerləşir.`;
      
      // Create listing with PENDING status
      const listing = listingRepo.create({
        ownerId: user.id,
        title: title,
        description: description,
        price: price,
        listingType: listingType,
        propertyCategory: propertyCategory,
        ownerType: ownerType,
        addressId: savedAddress.id,
        propertyDetails: propertyDetails,
        status: ListingStatus.PENDING, // PENDING - will be in moderation queue
      });
      
      const savedListing = await listingRepo.save(listing);
      
      // Add images
      let imageCount = 0;
      if (baseListing.imageUrls && baseListing.imageUrls.length > 0) {
        for (const imageData of baseListing.imageUrls.slice(0, 5)) { // Max 5 images
          try {
            const media = mediaRepo.create({
              listingId: savedListing.id,
              type: MediaType.IMAGE,
              url: imageData.url,
              isPrimary: imageData.isPrimary || false,
            });
            await mediaRepo.save(media);
            imageCount++;
          } catch (mediaError) {
            // Skip invalid images
          }
        }
      } else if (baseListing.imageUrl) {
        try {
          const media = mediaRepo.create({
            listingId: savedListing.id,
            type: MediaType.IMAGE,
            url: baseListing.imageUrl,
            isPrimary: true,
          });
          await mediaRepo.save(media);
          imageCount = 1;
        } catch (mediaError) {
          // Skip
        }
      }
      
      // Update user listing count
      const currentCount = userListingCounts.get(user.id) || 0;
      userListingCounts.set(user.id, currentCount + 1);
      
      createdListings.push({
        listingId: savedListing.id,
        title: savedListing.title,
        userId: user.id,
        propertyCategory: propertyCategory,
        listingType: listingType,
        ownerType: ownerType,
      });
      
      if ((i + 1) % 10 === 0) {
        console.log(`   ✅ Created ${i + 1}/${targetCount} listings...`);
      }
    } catch (error) {
      console.error(`❌ Error creating listing ${i + 1}:`, error);
    }
  }
  
  console.log(`\n✅ Successfully created ${createdListings.length} PENDING listings\n`);
  return createdListings;
}

// Create promotion transaction
async function createPromotionTransaction(
  userId: string,
  listingId: string,
  promotionType: PromotionType,
  amount: number
): Promise<TransactionEntity> {
  const transactionRepo = AppDataSource.getRepository(TransactionEntity);
  
  const transaction = transactionRepo.create({
    userId,
    listingId,
    type: TransactionType.PROMOTION_PURCHASE,
    amount: amount,
    currency: 'AZN',
    status: TransactionStatus.COMPLETED,
    paymentProvider: 'test',
    paymentIntentId: `test_payment_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    completedAt: new Date(),
  });
  
  return await transactionRepo.save(transaction);
}

// Create promotion
async function createPromotion(
  listingId: string,
  promotionType: PromotionType,
  transactionId: string,
  durationDays: number = 7
): Promise<Promotion> {
  const promotionRepo = AppDataSource.getRepository(Promotion);
  
  const startAt = new Date();
  const endAt = new Date();
  endAt.setDate(endAt.getDate() + durationDays);
  
  const promotion = promotionRepo.create({
    listingId,
    type: promotionType,
    startAt,
    endAt,
    status: PromotionStatus.ACTIVE,
    paymentRef: transactionId,
    meta: {
      budget: 0,
      impressions: 0,
      clicks: 0,
    },
  });
  
  return await promotionRepo.save(promotion);
}

async function main() {
  try {
    console.log('🚀 Starting script to create 100+ PENDING listings with promotions...\n');
    console.log('📋 Requirements:');
    console.log('   - Scrape listings from bina.az');
    console.log('   - Create unverified (NEW tier) users');
    console.log('   - Create PENDING listings (in moderation queue)');
    console.log('   - Cover all categories and types');
    console.log('   - Add promotions to some listings');
    console.log('   - Show transaction flow\n');
    
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    
    // Step 1: Scrape listings from bina.az
    console.log('='.repeat(80));
    console.log('STEP 1: Scraping listings from bina.az');
    console.log('='.repeat(80));
    const scrapedListings = await scrapeListings(120);
    
    if (scrapedListings.length === 0) {
      console.log('❌ No listings scraped. Exiting.');
      process.exit(1);
    }
    
    // Step 2: Create unverified users
    console.log('\n' + '='.repeat(80));
    console.log('STEP 2: Creating unverified users (NEW tier)');
    console.log('='.repeat(80));
    console.log('   Note: NEW tier users can create max 3 active listings');
    console.log('   Creating 40 users to support 100+ listings\n');
    const users = await createUnverifiedUsers(40);
    console.log(`✅ Created ${users.length} unverified users\n`);
    
    // Step 3: Create PENDING listings
    console.log('='.repeat(80));
    console.log('STEP 3: Creating PENDING listings');
    console.log('='.repeat(80));
    const createdListings = await createPendingListings(users, scrapedListings, 100);
    
    console.log(`\n✅ Created ${createdListings.length} PENDING listings`);
    console.log('   All listings are in PENDING status and will appear in admin moderation queue\n');
    
    // Step 4: Add promotions to some listings
    console.log('='.repeat(80));
    console.log('STEP 4: Adding promotions to selected listings');
    console.log('='.repeat(80));
    
    const promotionPrices: Record<PromotionType, number> = {
      [PromotionType.HIGHLIGHT]: 3,
      [PromotionType.FEATURED]: 5,
      [PromotionType.TOP_PLACEMENT]: 10,
    };
    
    // Select listings for promotion (every 10th listing)
    const listingsToPromote = createdListings.filter((_, index) => index % 10 === 0).slice(0, 10);
    
    const promotionResults: Array<{
      listingId: string;
      title: string;
      promotionType: PromotionType;
      transactionId: string;
      promotionId: string;
      amount: number;
    }> = [];
    
    for (let i = 0; i < listingsToPromote.length; i++) {
      const listing = listingsToPromote[i];
      const promotionTypes: PromotionType[] = [
        PromotionType.HIGHLIGHT,
        PromotionType.FEATURED,
        PromotionType.TOP_PLACEMENT,
      ];
      const promotionType = promotionTypes[i % promotionTypes.length];
      const amount = promotionPrices[promotionType];
      
      console.log(`\n   📝 Processing listing ${i + 1}/${listingsToPromote.length}:`);
      console.log(`      Listing ID: ${listing.listingId}`);
      console.log(`      Title: ${listing.title.substring(0, 60)}...`);
      console.log(`      Promotion Type: ${promotionType}`);
      
      // Step 4a: Create transaction
      console.log(`   💰 Step 4a: Creating transaction...`);
      const transaction = await createPromotionTransaction(
        listing.userId,
        listing.listingId,
        promotionType,
        amount
      );
      console.log(`      ✅ Transaction created:`);
      console.log(`         Transaction ID: ${transaction.id}`);
      console.log(`         Amount: ${transaction.amount} ${transaction.currency}`);
      console.log(`         Status: ${transaction.status}`);
      console.log(`         Payment Intent ID: ${transaction.paymentIntentId}`);
      
      // Step 4b: Create promotion
      console.log(`   🎯 Step 4b: Creating promotion...`);
      const promotion = await createPromotion(
        listing.listingId,
        promotionType,
        transaction.id,
        7
      );
      console.log(`      ✅ Promotion created:`);
      console.log(`         Promotion ID: ${promotion.id}`);
      console.log(`         Type: ${promotion.type}`);
      console.log(`         Status: ${promotion.status}`);
      console.log(`         Start: ${promotion.startAt.toISOString()}`);
      console.log(`         End: ${promotion.endAt.toISOString()}`);
      console.log(`         Payment Ref: ${promotion.paymentRef}`);
      
      promotionResults.push({
        listingId: listing.listingId,
        title: listing.title,
        promotionType: promotionType,
        transactionId: transaction.id,
        promotionId: promotion.id,
        amount: amount,
      });
    }
    
    // Final summary
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 FINAL SUMMARY');
    console.log('='.repeat(80));
    
    console.log(`\n✅ Users Created: ${users.length}`);
    console.log(`   - All users are UNVERIFIED (NEW tier)`);
    console.log(`   - Each user can create max 3 active listings`);
    console.log(`   - Mix of owners (Mülkiyyətçi) and agents (Vasitəçi)`);
    
    console.log(`\n✅ Listings Created: ${createdListings.length}`);
    console.log(`   - All listings are PENDING status`);
    console.log(`   - All listings are in admin moderation queue`);
    console.log(`   - Categories covered:`);
    const categoryCounts = new Map<PropertyCategory, number>();
    createdListings.forEach(l => {
      categoryCounts.set(l.propertyCategory, (categoryCounts.get(l.propertyCategory) || 0) + 1);
    });
    categoryCounts.forEach((count, category) => {
      console.log(`      - ${category}: ${count} listings`);
    });
    
    console.log(`\n   - Listing Types:`);
    const typeCounts = new Map<ListingType, number>();
    createdListings.forEach(l => {
      typeCounts.set(l.listingType, (typeCounts.get(l.listingType) || 0) + 1);
    });
    typeCounts.forEach((count, type) => {
      console.log(`      - ${type === ListingType.SALE ? 'Satıram' : 'Kirayə verirəm'}: ${count} listings`);
    });
    
    console.log(`\n   - Owner Types:`);
    const ownerTypeCounts = new Map<'owner' | 'agent', number>();
    createdListings.forEach(l => {
      ownerTypeCounts.set(l.ownerType, (ownerTypeCounts.get(l.ownerType) || 0) + 1);
    });
    ownerTypeCounts.forEach((count, type) => {
      console.log(`      - ${type === 'owner' ? 'Mülkiyyətçi' : 'Vasitəçi'}: ${count} listings`);
    });
    
    console.log(`\n✅ Promotions Created: ${promotionResults.length}`);
    console.log(`   - Transactions: ${promotionResults.length}`);
    console.log(`   - All transactions are COMPLETED status`);
    
    console.log(`\n💰 TRANSACTION FLOW SUMMARY:`);
    promotionResults.forEach((result, index) => {
      console.log(`\n   ${index + 1}. ${result.promotionType.toUpperCase()} Promotion:`);
      console.log(`      Listing: ${result.title.substring(0, 50)}...`);
      console.log(`      Listing ID: ${result.listingId}`);
      console.log(`      Transaction ID: ${result.transactionId}`);
      console.log(`      Promotion ID: ${result.promotionId}`);
      console.log(`      Amount: ${result.amount} AZN`);
      console.log(`      Flow: User → Transaction (COMPLETED) → Promotion (ACTIVE) → Listing Promoted`);
    });
    
    console.log(`\n\n📋 NEXT STEPS:`);
    console.log(`   1. Go to Admin Panel → Moderation Queue`);
    console.log(`   2. You should see ${createdListings.length} PENDING listings`);
    console.log(`   3. Approve some listings to make them PUBLISHED`);
    console.log(`   4. Promoted listings will appear in VIP/Premium sections`);
    console.log(`   5. Check transactions in admin panel`);
    
    console.log(`\n✅ Done! All listings created successfully.\n`);
    
    await AppDataSource.destroy();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

main();
