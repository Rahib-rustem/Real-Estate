import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Address, Customer, Media, Agency, AgencyMember, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingType, PropertyCategory, ListingStatus, MediaType } from '@apartments/shared';

// Use dynamic import for puppeteer and cheerio
// These will be loaded at runtime to avoid module resolution issues
let puppeteer: any;
let cheerio: any;

async function loadDependencies() {
  if (!puppeteer) {
    // Try multiple resolution paths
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

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Use the AppDataSource from the database package
const AppDataSource = DatabaseAppDataSource;

interface ScrapedListing {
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
  listingUrl?: string; // Full URL to listing detail page
}

interface ScrapedImage {
  url: string;
  isPrimary?: boolean;
}

interface ScrapedListingWithImages extends ScrapedListing {
  imageUrls: ScrapedImage[];
}

// Map bina.az property types to our PropertyCategory
function mapPropertyCategory(binaCategory: string): PropertyCategory {
  const lower = binaCategory.toLowerCase();
  if (lower.includes('mənzil') || lower.includes('apartment')) {
    return PropertyCategory.APARTMENTS;
  }
  if (lower.includes('yeni tikili') || lower.includes('new construction')) {
    return PropertyCategory.NEW_CONSTRUCTION;
  }
  if (lower.includes('həyət') || lower.includes('ev') || lower.includes('house')) {
    return PropertyCategory.HOUSES;
  }
  if (lower.includes('ofis') || lower.includes('office')) {
    return PropertyCategory.COMMERCIAL;
  }
  if (lower.includes('qaraj') || lower.includes('garage')) {
    return PropertyCategory.COMMERCIAL;
  }
  if (lower.includes('torpaq') || lower.includes('land')) {
    return PropertyCategory.LAND;
  }
  return PropertyCategory.APARTMENTS; // Default
}

// Parse price from text
function parsePrice(priceText: string): number {
  // Remove all non-digit characters except decimal point
  const cleaned = priceText.replace(/[^\d.,]/g, '').replace(/,/g, '');
  const price = parseFloat(cleaned);
  return isNaN(price) ? 0 : price;
}

// Parse room count
function parseRoomCount(text: string): number | undefined {
  const match = text.match(/(\d+)\s*otaq/i);
  return match ? parseInt(match[1]) : undefined;
}

// Parse area
function parseArea(text: string): number | undefined {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
  return match ? parseFloat(match[1].replace(',', '.')) : undefined;
}

// Parse floor
function parseFloor(text: string): { floor?: number; totalFloors?: number } {
  const floorMatch = text.match(/(\d+)\s*mərtəbə/i);
  const totalMatch = text.match(/(\d+)\s*mərtəbəli/i);
  return {
    floor: floorMatch ? parseInt(floorMatch[1]) : undefined,
    totalFloors: totalMatch ? parseInt(totalMatch[1]) : undefined,
  };
}

interface ScrapedImage {
  url: string;
  isPrimary?: boolean;
}

interface ScrapedListingWithImages extends ScrapedListing {
  imageUrls: ScrapedImage[];
}

async function scrapeListingDetails(page: any, listingUrl: string): Promise<ScrapedImage[]> {
  const images: ScrapedImage[] = [];
  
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
    
    console.log(`   ✅ Found ${images.length} images for listing`);
  } catch (error) {
    console.log(`   ⚠️  Error scraping listing details: ${error}`);
  }
  
  return images;
}

async function scrapeBinaAz(count: number = 100): Promise<ScrapedListingWithImages[]> {
  await loadDependencies();
  console.log(`🌐 Starting to scrape ${count} listings from bina.az...`);
  
  const puppeteerModule = puppeteer.default || puppeteer;
  const browser = await puppeteerModule.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const listings: ScrapedListingWithImages[] = [];
  let pageNum = 1;
  
  try {
    while (listings.length < count) {
      const url = `https://bina.az/alqi-satqi/menziller?page=${pageNum}`;
      console.log(`📄 Scraping page ${pageNum}...`);
      
      try {
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        // Wait for content to load (replacement for deprecated waitForTimeout)
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Wait for listings to appear
        await page.waitForSelector('a[href*="/items/"]', { timeout: 10000 }).catch(() => {
          console.log('⚠️  Listings not found, trying alternative approach...');
        });
      } catch (error) {
        console.error(`❌ Error loading page ${pageNum}:`, error);
        break;
      }
      
            const content = await page.content();
            const cheerioModule = cheerio.default || cheerio;
            const $ = cheerioModule.load(content);
      
      // Try multiple selectors to find listing items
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
        console.log('⚠️  No more listings found on page');
        break;
      }
      
      // Convert to array and process asynchronously
      const itemsArray: any[] = [];
      items.each((_, element) => {
        if (itemsArray.length >= count) return false;
        itemsArray.push(element);
      });
      
      // Track listings added on this page
      const pageListings: ScrapedListingWithImages[] = [];
      
      // Process items asynchronously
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
          
          // Determine listing type - we're on sale page, so it's SALE
          const listingType = ListingType.SALE;
          
          // Property category - we're on apartments page
          const propertyCategory = PropertyCategory.APARTMENTS;
          
          // Create description
          const description = `${roomCount ? `${roomCount} otaqlı` : ''} ${area ? `${area} m²` : ''} ${district ? `, ${district}` : ''}`.trim() || title;
          
          const listing: ScrapedListingWithImages = {
            title: title.length > 100 ? title.substring(0, 100) : title,
            price,
            listingType,
            propertyCategory,
            city,
            district: district || undefined,
            roomCount,
            area,
            floor,
            totalFloors,
            description,
            imageUrl: thumbnailUrl, // Keep for backward compatibility
            listingUrl: fullListingUrl, // Store URL for later image scraping
            imageUrls: [], // Will be populated later
          };
          
          listings.push(listing);
          pageListings.push(listing);
          
          console.log(`✅ Scraped: ${title.substring(0, 50)}... - ${price}₼ - ${district || city}`);
        } catch (error) {
          console.error('❌ Error parsing listing:', error);
        }
      }
      
      // Now scrape images for all listings from this page
      console.log(`   📸 Scraping images for ${pageListings.length} listings from this page...`);
      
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
              // Fallback to thumbnail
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
      
      pageNum++;
      
      // Safety limit
      if (pageNum > 10) {
        console.log('⚠️  Reached page limit');
        break;
      }
      
      // Wait between pages (replacement for deprecated waitForTimeout)
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  } catch (error) {
    console.error('❌ Error scraping:', error);
  } finally {
    await browser.close();
  }
  
  console.log(`\n✅ Scraped ${listings.length} listings`);
  return listings;
}

// Azerbaijani names for users
const AZERBAIJANI_NAMES = [
  'Namiq', 'Kamil', 'Tural', 'Akif', 'Rəşad', 'Elçin', 'Ruslan', 'Vüsal',
  'Orxan', 'Elnur', 'Ramin', 'Fuad', 'Rəşid', 'Samir', 'Nigar', 'Leyla',
  'Aygün', 'Gülnar', 'Sevinc', 'Nərgiz', 'Ülviyyə', 'Aysel', 'Günel', 'Lala'
];

function generateUniqueMobileNumber(existingNumbers: Set<string>): string {
  let mobile: string;
  do {
    // Generate random Azerbaijani mobile number (99450, 99451, 99455, 99470, 99477, 99499)
    const prefixes = ['99450', '99451', '99455', '99470', '99477', '99499'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number = Math.floor(1000000 + Math.random() * 9000000).toString();
    mobile = prefix + number;
  } while (existingNumbers.has(mobile));
  existingNumbers.add(mobile);
  return mobile;
}

async function createUsers(count: number = 12): Promise<Customer[]> {
  // Check if already initialized
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const customerRepo = AppDataSource.getRepository(Customer);
  
  const users: Customer[] = [];
  const existingNumbers = new Set<string>();
  
  // Get existing mobile numbers
  const existingCustomers = await customerRepo.find({ select: ['mobileNumber'] });
  existingCustomers.forEach(c => existingNumbers.add(c.mobileNumber));
  
  console.log(`👥 Creating ${count} users with Azerbaijani names...`);
  
  for (let i = 0; i < count; i++) {
    const firstName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const lastName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const mobileNumber = generateUniqueMobileNumber(existingNumbers);
    
    const customer = customerRepo.create({
      mobileNumber,
      isVerified: true,
      userType: 'agent', // Both owner and agent type
      profileData: {
        firstName,
        lastName,
      },
    });
    
    const savedCustomer = await customerRepo.save(customer);
    users.push(savedCustomer);
    console.log(`   ✅ Created user: ${firstName} ${lastName} (${mobileNumber})`);
  }
  
  // Don't destroy connection here - it's used by insertListings
  console.log(`✅ Created ${users.length} users\n`);
  return users;
}

async function insertListings(scrapedListings: ScrapedListingWithImages[]) {
  try {
    // Check if already initialized
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    console.log('✅ Database connected');
    
    const listingRepo = AppDataSource.getRepository(Listing);
    const addressRepo = AppDataSource.getRepository(Address);
    const customerRepo = AppDataSource.getRepository(Customer);
    const mediaRepo = AppDataSource.getRepository(Media);
    
    // Create users (10-15 users)
    const userCount = Math.min(15, Math.max(10, Math.ceil(scrapedListings.length / 4)));
    const users = await createUsers(userCount);
    
    if (users.length === 0) {
      throw new Error('No users available for listings');
    }
    
    console.log(`📋 Using ${users.length} users for listings`);
    
    let inserted = 0;
    let skipped = 0;
    
    // Assign every 4 listings to one user
    for (let i = 0; i < scrapedListings.length; i++) {
      const scraped = scrapedListings[i];
      const userIndex = Math.floor(i / 4) % users.length; // Every 4 listings to one user, cycle through users
      const listingOwner = users[userIndex];
      try {
        // Create address
        const address = addressRepo.create({
          city: scraped.city || 'Bakı',
          district: scraped.district,
          street: scraped.street || scraped.district || 'Küçə',
        });
        const savedAddress = await addressRepo.save(address);
        
        // Create property details
        const propertyDetails: any = {};
        if (scraped.roomCount) propertyDetails.roomCount = scraped.roomCount;
        if (scraped.area) propertyDetails.area = scraped.area;
        if (scraped.floor) propertyDetails.floor = scraped.floor;
        if (scraped.totalFloors) propertyDetails.totalFloors = scraped.totalFloors;
        propertyDetails.contactName = 'Test User';
        propertyDetails.contactPhone = '994501234567';
        
        // Set contact details from owner
        propertyDetails.contactPhone = listingOwner.mobileNumber;
        propertyDetails.contactName = `${listingOwner.profileData?.firstName || ''} ${listingOwner.profileData?.lastName || ''}`.trim();
        
        // Create listing with PENDING status
        const listing = listingRepo.create({
          ownerId: listingOwner.id,
          title: scraped.title,
          description: scraped.description || scraped.title,
          price: scraped.price,
          listingType: scraped.listingType,
          propertyCategory: scraped.propertyCategory,
          ownerType: listingOwner.userType || 'agent',
          addressId: savedAddress.id,
          propertyDetails,
          status: ListingStatus.PENDING, // Set to PENDING so it shows in moderation queue
          // publishedAt is not set for PENDING listings
        });
        
        const savedListing = await listingRepo.save(listing);
        
        // Create media records for ALL images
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
            } catch (mediaError) {
              console.log(`   ⚠️  Failed to save image: ${imageData.url.substring(0, 50)}...`);
            }
          }
        } else if (scraped.imageUrl) {
          // Fallback to single image if imageUrls not available
          try {
            const media = mediaRepo.create({
              listingId: savedListing.id,
              type: MediaType.IMAGE,
              url: scraped.imageUrl,
              isPrimary: true,
            });
            await mediaRepo.save(media);
            imageCount = 1;
          } catch (mediaError) {
            console.log(`   ⚠️  Failed to save image: ${scraped.imageUrl}`);
          }
        }
        
        console.log(`✅ Inserted: ${scraped.title.substring(0, 50)}... (${imageCount} images, owner: ${listingOwner.profileData?.firstName || ''} ${listingOwner.profileData?.lastName || ''}, ${listingOwner.mobileNumber})`);
        
        inserted++;
      } catch (error) {
        console.error(`❌ Error inserting listing: ${scraped.title}`, error);
        skipped++;
      }
    }
    
    console.log(`\n✅ Inserted ${inserted} listings, skipped ${skipped}`);
    await AppDataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

async function main() {
  const count = parseInt(process.argv[2]) || 100;
  console.log(`🚀 Starting bina.az scraper for ${count} listings...\n`);
  
  const scrapedListings = await scrapeBinaAz(count);
  
  if (scrapedListings.length > 0) {
    console.log(`\n📥 Inserting ${scrapedListings.length} listings into database...\n`);
    await insertListings(scrapedListings);
  } else {
    console.log('❌ No listings scraped');
  }
  
  console.log('\n✅ Done!');
  process.exit(0);
}

main();

