import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Address, Customer, Media, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingType, PropertyCategory, ListingStatus, MediaType } from '@apartments/shared';

// We'll use the scraping functions from scrape-bina-az.ts
// Import the scraping logic by executing it or copying necessary functions
// For simplicity, we'll scrape a few listings and then modify them

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const AppDataSource = DatabaseAppDataSource;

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

// Azerbaijani names for users
const AZERBAIJANI_NAMES = [
  'Namiq', 'Kamil', 'Tural', 'Akif', 'Rəşad', 'Elçin', 'Ruslan', 'Vüsal',
  'Orxan', 'Elnur', 'Ramin', 'Fuad', 'Rəşid', 'Samir', 'Nigar', 'Leyla',
  'Aygün', 'Gülnar', 'Sevinc', 'Nərgiz', 'Ülviyyə', 'Aysel', 'Günel', 'Lala'
];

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

// Scrape all images from a listing's detail page
async function scrapeListingDetails(page: any, listingUrl: string): Promise<Array<{ url: string; isPrimary?: boolean }>> {
  const images: Array<{ url: string; isPrimary?: boolean }> = [];
  
  try {
    console.log(`   📸 Visiting listing page: ${listingUrl}`);
    await page.goto(listingUrl, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const content = await page.content();
    const cheerioModule = cheerio.default || cheerio;
    const $ = cheerioModule.load(content);
    
    // Try multiple selectors for images
    const imageSelectors = [
      '.gallery img',
      '.photos img',
      '.images img',
      '[class*="gallery"] img',
      '[class*="photo"] img',
      '[class*="image"] img',
      '.slider img',
      '.carousel img',
      'picture img',
      'img[src*="bina.az"]',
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
          // Convert relative URLs to absolute
          if (!imageUrl.startsWith('http')) {
            if (imageUrl.startsWith('//')) {
              imageUrl = 'https:' + imageUrl;
            } else if (imageUrl.startsWith('/')) {
              imageUrl = 'https://bina.az' + imageUrl;
            } else {
              imageUrl = 'https://bina.az/' + imageUrl;
            }
          }
          
          // Remove query parameters
          imageUrl = imageUrl.split('?')[0];
          
          // Validate it's an image URL
          if (imageUrl.match(/\.(jpg|jpeg|png|gif|webp)/i) || imageUrl.includes('bina.az')) {
            if (!foundImages.has(imageUrl)) {
              foundImages.add(imageUrl);
              images.push({
                url: imageUrl,
                isPrimary: images.length === 0, // First image is primary
              });
            }
          }
        }
      });
    }
    
    // If no images found with selectors, try to find all img tags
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
    
    console.log(`   ✅ Found ${images.length} images for listing`);
  } catch (error) {
    console.log(`   ⚠️  Error scraping listing details: ${error}`);
  }
  
  return images;
}

// Scrape listings from bina.az with all images
async function scrapeFewListings(count: number = 50): Promise<ScrapedListingWithImages[]> {
  await loadDependencies();
  console.log(`🌐 Scraping ${count} listings from bina.az to use as base data...\n`);
  
  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const listings: ScrapedListingWithImages[] = [];
  
  let pageNum = 1;
  const maxPages = 10; // Limit to 10 pages to get enough listings
  
  try {
    while (listings.length < count && pageNum <= maxPages) {
      // Track listings added on this page
      const pageListings: ScrapedListingWithImages[] = [];
      const url = `https://bina.az/alqi-satqi/menziller?page=${pageNum}`;
      console.log(`📄 Scraping page ${pageNum}...`);
      
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Wait for listings to appear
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
      
      // Try multiple selectors to find listing items (same as original script)
      const itemSelectors = [
        '.items-i',
        '.item',
        '[data-item-id]',
        'article',
      ];
      
      let items: any = null;
      for (const selector of itemSelectors) {
        items = $(selector);
        if (items.length > 0) {
          console.log(`   Found ${items.length} listings using selector: ${selector}`);
          break;
        }
      }
      
      // Fallback: try to get all links that look like listing links
      if (!items || items.length === 0) {
        console.log('   Trying fallback selector...');
        items = $('a[href*="/items/"]').closest('div').parent();
        if (items.length > 0) {
          console.log(`   Found ${items.length} listings using fallback selector`);
        }
      }
      
      if (!items || items.length === 0) {
        console.log('⚠️  No listings found on page');
        pageNum++;
        continue;
      }
      
      // Convert to array and process
      const itemsArray: any[] = [];
      items.each((_: number, element: any) => {
        if (itemsArray.length >= (count - listings.length)) return false;
        itemsArray.push(element);
      });
      
      // Process items
      for (const element of itemsArray) {
        if (listings.length >= count) break;
      
      try {
        const $el = $(element);
        
        // Extract listing ID from link
        const link = $el.find('a[href*="/items/"]').first();
        const href = link.attr('href') || '';
        const listingIdMatch = href.match(/\/items\/(\d+)/);
        const listingId = listingIdMatch ? listingIdMatch[1] : null;
        
        if (!listingId) {
          continue; // Skip if no valid listing ID
        }
        
        // Extract title from link text or alt text
        let title = link.text().trim();
        if (!title || title.length < 10) {
          title = link.find('img').attr('alt') || '';
        }
        if (!title) {
          title = `Mənzil №${listingId}`;
        }
        
        // Extract price - look for price elements
        const priceText = $el.find('[class*="price"]').first().text().trim() ||
                         $el.text().match(/(\d+\s*\d+)\s*₼?/)?.[1] ||
                         '0';
        const price = parsePrice(priceText);
        
        if (price === 0 || price < 1000) {
          continue; // Skip invalid prices
        }
        
        // Extract location - look for location/district info
        let district = '';
        let city = 'Bakı';
        
        // Try to find location text
        const locationText = $el.find('[class*="location"]').text().trim() ||
                           $el.text().match(/([A-Za-zəğıöüçşƏĞIÖÜÇŞ\s]+(?:m\.|q\.|r\.))/)?.[1] ||
                           '';
        
        if (locationText) {
          district = locationText.trim();
        }
        
        // Extract details from text or structured elements
        const fullText = $el.text();
        
        // Parse room count
        const roomMatch = fullText.match(/(\d+)\s*otaqlı/i);
        const roomCount = roomMatch ? parseInt(roomMatch[1]) : undefined;
        
        // Parse area
        const areaMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
        const area = areaMatch ? parseFloat(areaMatch[1].replace(',', '.')) : undefined;
        
        // Parse floor (format: "1/8 mərtəbə")
        const floorMatch = fullText.match(/(\d+)\/(\d+)\s*mərtəbə/i);
        const floor = floorMatch ? parseInt(floorMatch[1]) : undefined;
        const totalFloors = floorMatch ? parseInt(floorMatch[2]) : undefined;
        
        // Extract thumbnail image for preview (we'll get all images from detail page)
        let thumbnailUrl: string | undefined = undefined;
        
        // Try different image selectors and attributes
        const imgElement = $el.find('img').first();
        if (imgElement.length > 0) {
          thumbnailUrl = imgElement.attr('src') ||
                    imgElement.attr('data-src') ||
                    imgElement.attr('data-lazy-src') ||
                    imgElement.attr('data-original') ||
                    imgElement.attr('data-url') ||
                    undefined;
        }
        
        // If not found, try looking in nested elements
        if (!thumbnailUrl) {
          thumbnailUrl = $el.find('[class*="image"] img').first().attr('src') ||
                     $el.find('[class*="photo"] img').first().attr('src') ||
                     $el.find('picture img').first().attr('src') ||
                     $el.find('picture source').first().attr('srcset')?.split(' ')[0] ||
                     undefined;
        }
        
        // Convert relative URLs to absolute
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
        
        // Build full listing URL
        const fullListingUrl = href.startsWith('http') ? href : `https://bina.az${href}`;
        
        // Create description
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
          imageUrls: [], // Will be populated from detail page
        };
        
        listings.push(listing);
        pageListings.push(listing);
        
        console.log(`✅ Scraped: ${title.substring(0, 50)}... - ${price}₼ - ${district || city}`);
      } catch (error) {
        console.error('❌ Error parsing listing:', error);
      }
    }
    
    // Now scrape all images for each listing from their detail pages
    console.log(`   📸 Scraping all images for ${pageListings.length} listings from detail pages...`);
    
    for (const listing of pageListings) {
      if (listing.listingUrl) {
        try {
          const allImages = await scrapeListingDetails(page, listing.listingUrl);
          if (allImages.length > 0) {
            listing.imageUrls = allImages;
            // Set first image as primary
            if (listing.imageUrls.length > 0) {
              listing.imageUrls[0].isPrimary = true;
            }
          } else if (listing.imageUrl) {
            // Fallback to thumbnail if no images found on detail page
            listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
          }
          // Small delay between requests
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
          console.log(`   ⚠️  Error scraping images for listing: ${error}`);
          // Fallback to thumbnail if available
          if (listing.imageUrl) {
            listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
          }
        }
      } else if (listing.imageUrl) {
        // No listing URL but have thumbnail
        listing.imageUrls = [{ url: listing.imageUrl, isPrimary: true }];
      }
    }
    
    // Move to next page if we need more listings
    if (listings.length < count) {
      pageNum++;
      // Wait between pages
      await new Promise(resolve => setTimeout(resolve, 2000));
    } else {
      break; // We have enough listings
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

// Create unverified users (mix of owner and agent types)
async function createUnverifiedUsers(count: number = 2): Promise<Customer[]> {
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
    
    // Alternate between owner and agent user types
    const userType = i % 2 === 0 ? 'owner' : 'agent';
    
    const customer = customerRepo.create({
      mobileNumber,
      isVerified: false, // User is NOT approved
      userType: userType,
      profileData: {
        firstName,
        lastName,
      },
    });
    
    const savedCustomer = await customerRepo.save(customer);
    const userTypeLabel = userType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)';
    console.log(`✅ Created unverified ${userTypeLabel} user: ${firstName} ${lastName} (${mobileNumber})`);
    users.push(savedCustomer);
  }
  
  return users;
}

// Create unique pending listings from scraped data, covering all property categories
async function createUniquePendingListings(
  users: Customer[],
  scrapedListings: ScrapedListingWithImages[],
  count: number = 50
): Promise<void> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  
  const listingRepo = AppDataSource.getRepository(Listing);
  const addressRepo = AppDataSource.getRepository(Address);
  const mediaRepo = AppDataSource.getRepository(Media);
  
  // Define all property categories we need to cover
  const propertyCategories: PropertyCategory[] = [
    PropertyCategory.APARTMENTS,
    PropertyCategory.HOUSES,
    PropertyCategory.NEW_CONSTRUCTION,
    PropertyCategory.COMMERCIAL,
    PropertyCategory.LAND,
  ];
  
  // Mix of listing types
  const listingTypes: ListingType[] = [ListingType.SALE, ListingType.RENT];
  
  // Mix of owner types (owner and agent/Vasitəçi)
  const ownerTypes: ('owner' | 'agent')[] = ['owner', 'agent'];
  
  console.log(`\n📋 Creating ${count} unique pending listings across ${users.length} users...\n`);
  users.forEach(user => {
    const userTypeLabel = user.userType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)';
    console.log(`   User: ${user.profileData?.firstName} ${user.profileData?.lastName} - ${userTypeLabel}, isVerified: ${user.isVerified} (NOT VERIFIED)`);
  });
  console.log();
  
  const createdTitles = new Set<string>();
  let inserted = 0;
  
  // Create all scraped listings, distributing across property categories and users
  for (let i = 0; i < count && i < scrapedListings.length; i++) {
    try {
      const baseListing = scrapedListings[i];
      
      // Select user (distribute listings across users)
      const user = users[i % users.length];
      
      // Select property category (cycle through all categories to ensure variety)
      const propertyCategory = propertyCategories[i % propertyCategories.length];
      
      // Select listing type (alternate between SALE and RENT)
      const listingType = listingTypes[i % listingTypes.length];
      
      // Select owner type (alternate between owner and agent/Vasitəçi)
      // If user is agent type, prefer agent listings; if owner type, prefer owner listings
      const ownerType = user.userType === 'agent' 
        ? (i % 3 === 0 ? 'owner' : 'agent') // Agent users: mostly agent listings, some owner
        : (i % 3 === 0 ? 'agent' : 'owner'); // Owner users: mostly owner listings, some agent
      
      // Make title unique by modifying it
      let title = baseListing.title;
      // Remove any existing unique identifiers
      title = title.split(' - ')[0].trim();
      
      // Modify title based on property category
      if (propertyCategory === PropertyCategory.HOUSES) {
        title = title.replace(/mənzil/i, 'ev').replace(/otaqlı/i, 'otaqlı ev');
      } else if (propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
        title = title.replace(/mənzil/i, 'yeni tikili');
      } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
        title = `Kommersiya obyekti${baseListing.area ? `, ${baseListing.area} m²` : ''}${baseListing.district ? `, ${baseListing.district}` : ''}`;
      } else if (propertyCategory === PropertyCategory.LAND) {
        const landArea = Math.floor(Math.random() * 5) + 3;
        title = `Torpaq sahəsi, ${landArea} sot${baseListing.district ? `, ${baseListing.district}` : ''}`;
      }
      
      // Add unique identifier to ensure uniqueness
      const uniqueId = `${Date.now()}-${i}-${Math.random().toString(36).substring(7)}`;
      title = `${title} - ${uniqueId}`;
      
      if (createdTitles.has(title)) {
        console.log(`⚠️  Skipping duplicate title: ${title}`);
        continue;
      }
      
      createdTitles.add(title);
      
      // Adjust price based on listing type and category
      let price = baseListing.price;
      if (listingType === ListingType.RENT) {
        // Convert sale price to rent (roughly 0.5-1% of sale price per month)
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
      const address = addressRepo.create({
        city: baseListing.city || 'Bakı',
        district: baseListing.district,
        street: baseListing.district || 'Küçə',
      });
      const savedAddress = await addressRepo.save(address);
      
      // Create property details
      const propertyDetails: any = {
        contactName: `${user.profileData?.firstName || ''} ${user.profileData?.lastName || ''}`.trim(),
        contactPhone: user.mobileNumber,
      };
      
      const userTypeLabel = user.userType === 'agent' ? 'Vasitəçi' : 'Mülkiyyətçi';
      
      if (propertyCategory !== PropertyCategory.LAND && propertyCategory !== PropertyCategory.COMMERCIAL) {
        if (baseListing.roomCount) propertyDetails.roomCount = baseListing.roomCount;
      }
      if (propertyCategory !== PropertyCategory.LAND) {
        if (baseListing.area) propertyDetails.area = baseListing.area;
      }
      if (propertyCategory === PropertyCategory.LAND) {
        const landArea = Math.floor(Math.random() * 5) + 3;
        propertyDetails.landAreaSot = landArea;
      }
      if (propertyCategory === PropertyCategory.APARTMENTS || propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
        if (baseListing.floor) propertyDetails.floor = baseListing.floor;
        if (baseListing.totalFloors) propertyDetails.totalFloors = baseListing.totalFloors;
      }
      
      // Add category-specific details
      if (propertyCategory === PropertyCategory.COMMERCIAL) {
        propertyDetails.commercialType = ['office', 'garage', 'object'][Math.floor(Math.random() * 3)];
      }
      if (listingType === ListingType.RENT && propertyCategory !== PropertyCategory.LAND) {
        propertyDetails.rentalType = Math.random() > 0.5 ? 'long_term' : 'daily';
      }
      
      // Create description
      const description = `${title.split(' - ')[0]}. ${listingType === ListingType.SALE ? 'Satış üçün' : 'Kirayə üçün'}. ${baseListing.district || baseListing.city} rayonunda yerləşir.`;
      
      // Create listing with PENDING status
      const listing = listingRepo.create({
        ownerId: user.id,
        title: title,
        description: description,
        price: price,
        listingType: listingType,
        propertyCategory: propertyCategory,
        ownerType: ownerType, // Mix of 'owner' and 'agent' (Vasitəçi)
        addressId: savedAddress.id,
        propertyDetails: propertyDetails,
        status: ListingStatus.PENDING, // All listings are PENDING
      });
      
      const savedListing = await listingRepo.save(listing);
      
      // Add ALL images from scraped listing
      let imageCount = 0;
      if (baseListing.imageUrls && baseListing.imageUrls.length > 0) {
        for (const imageData of baseListing.imageUrls) {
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
            console.log(`   ⚠️  Failed to save image: ${imageData.url.substring(0, 50)}...`);
          }
        }
      } else if (baseListing.imageUrl) {
        // Fallback to single image if imageUrls not available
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
          console.log(`   ⚠️  Failed to save image: ${baseListing.imageUrl}`);
        }
      }
      
      console.log(`✅ Created listing ${i + 1}/${count}: ${title.substring(0, 60)}...`);
      console.log(`   User: ${userTypeLabel}, ListingOwnerType: ${ownerType === 'agent' ? 'Vasitəçi' : 'Mülkiyyətçi'}, Type: ${listingType}, Category: ${propertyCategory}, Price: ${price}₼, Status: PENDING, Images: ${imageCount}`);
      
      inserted++;
    } catch (error) {
      console.error(`❌ Error creating listing ${i + 1}:`, error);
    }
  }
  
  console.log(`\n✅ Successfully created ${inserted} pending listings across ${users.length} users`);
  users.forEach(user => {
    const userTypeLabel = user.userType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)';
    console.log(`   ${user.profileData?.firstName} ${user.profileData?.lastName} (${userTypeLabel}) - Verification: ${user.isVerified ? 'VERIFIED' : 'NOT VERIFIED'}`);
  });
}

async function main() {
  try {
    console.log('🚀 Starting script to create unverified user with pending listings...\n');
    
    // Scrape at least 50 listings from bina.az
    const listingCount = 50;
    const scrapedListings = await scrapeFewListings(listingCount);
    
    if (scrapedListings.length === 0) {
      console.log('❌ No listings scraped. Exiting.');
      process.exit(1);
    }
    
    // Create multiple unverified users (mix of owner and agent types)
    const users = await createUnverifiedUsers(2); // Create 2 users: one owner, one agent
    
    // Create all scraped listings as pending, covering all property categories
    await createUniquePendingListings(users, scrapedListings, scrapedListings.length);
    
    console.log('\n✅ Done!');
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
