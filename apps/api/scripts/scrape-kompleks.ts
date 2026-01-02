import * as dotenv from 'dotenv';
import * as path from 'path';
import { ResidentialComplex, AppDataSource as DatabaseAppDataSource } from '@apartments/database';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Use dynamic import for puppeteer and cheerio
let puppeteerModule: any;
let cheerioModule: any;

async function loadDependencies() {
  if (!puppeteerModule) {
    const paths = [
      'puppeteer',
      path.join(__dirname, '../../../node_modules/puppeteer'),
      path.join(process.cwd(), 'node_modules/puppeteer'),
    ];
    for (const p of paths) {
      try {
        puppeteerModule = require(p);
        break;
      } catch (e) {
        // Continue to next path
      }
    }
    if (!puppeteerModule) {
      throw new Error('puppeteer not found. Please run: npm install puppeteer --save-dev');
    }
  }
  if (!cheerioModule) {
    const paths = [
      'cheerio',
      path.join(__dirname, '../../../node_modules/cheerio'),
      path.join(process.cwd(), 'node_modules/cheerio'),
    ];
    for (const p of paths) {
      try {
        cheerioModule = require(p);
        break;
      } catch (e) {
        // Continue to next path
      }
    }
    if (!cheerioModule) {
      throw new Error('cheerio not found. Please run: npm install cheerio --save-dev');
    }
  }
}

interface ScrapedKompleks {
  name: string;
  nameAz?: string;
  description?: string;
  descriptionAz?: string;
  developerName?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  totalBuildings?: number;
  totalApartments?: number;
  totalFloors?: number;
  elevatorsPerBlock?: number;
  apartmentsPerFloor?: string;
  apartmentTypes?: any[];
  finishType?: string;
  completionYear?: number;
  status?: 'active' | 'inactive' | 'upcoming' | 'completed';
  amenities?: string[];
  features?: string[];
  priceRangeMin?: number;
  priceRangeMax?: number;
  financing?: any;
  contactEmail?: string;
  contactPhone?: string;
  mainOfficeAddress?: string;
  salesOfficeAddress?: string;
  workingHours?: string;
  landmarkNearby?: string;
  locationDescription?: string;
  locationDescriptionAz?: string;
  kompleksUrl?: string;
}

// Parse completion date from bina.az format
function parseCompletionDate(dateStr: string): number | null {
  if (!dateStr) return null;
  
  // Remove common prefixes
  dateStr = dateStr.trim();
  
  // Check for "Təhvil verilib" (completed/delivered)
  if (dateStr.toLowerCase().includes('təhvil verilib') || dateStr.toLowerCase().includes('delivered')) {
    return new Date().getFullYear(); // Current year as approximation
  }
  
  // Try to extract year from various formats
  // Examples: "2027", "2028-ci il", "30.12.2027", "2026-ci ilin 1-ci rübü", "iyul 2026-cı il"
  const yearMatch = dateStr.match(/(\d{4})/);
  if (yearMatch) {
    return parseInt(yearMatch[1], 10);
  }
  
  // Try month + year format
  const monthYearMatch = dateStr.match(/(\d{4})-cı il|\d{4}-ci il/);
  if (monthYearMatch) {
    return parseInt(monthYearMatch[1], 10);
  }
  
  return null;
}

// Parse price from bina.az format (e.g., "60 500 -dən")
function parsePrice(priceStr: string): number | null {
  if (!priceStr) return null;
  
  // Remove spaces and "AZN", "-dən", etc.
  const cleaned = priceStr.replace(/\s+/g, '').replace(/-dən|azn|₼/gi, '');
  const price = parseFloat(cleaned);
  
  return isNaN(price) ? null : price;
}

// Parse address to extract city, district
function parseAddress(fullAddress: string): { city?: string; district?: string } {
  if (!fullAddress) return {};
  
  const parts = fullAddress.split(',').map(p => p.trim());
  const result: { city?: string; district?: string } = {};
  
  // Common patterns:
  // "Abşeron r., Masazır qəs., Cəfər Cabbarlı küç. 61"
  // "Nərimanov r., Həsən Əliyev küç. 82"
  // "Bakı ş., Sabunçu r., Nardaran qəs."
  
  for (const part of parts) {
    if (part.includes('ş.') || part.includes('şəhəri')) {
      result.city = part.replace(/ş\.|şəhəri/gi, '').trim();
    } else if (part.includes('r.')) {
      result.district = part.replace(/r\./gi, '').trim();
    } else if (part.includes('qəs.')) {
      // This is a settlement within a district
      if (!result.district) {
        result.district = part.replace(/qəs\./gi, '').trim();
      }
    }
  }
  
  // If no city found, try to infer from district
  if (!result.city && result.district) {
    // Most districts are in Baku
    result.city = 'Bakı';
  }
  
  return result;
}

// Extract amenities and features from description
function extractAmenitiesAndFeatures(description: string): { amenities: string[]; features: string[] } {
  const amenities: string[] = [];
  const features: string[] = [];
  
  if (!description) return { amenities, features };
  
  const lowerDesc = description.toLowerCase();
  
  // Common amenities
  const amenityKeywords: { [key: string]: string } = {
    'gym': 'Gym',
    'fitness': 'Fitness Center',
    'pool': 'Swimming Pool',
    'həvuz': 'Swimming Pool',
    'parking': 'Parking',
    'parkinq': 'Parking',
    'security': 'Security',
    'təhlükəsizlik': 'Security',
    'playground': 'Playground',
    'uşaq meydançası': 'Playground',
    'garden': 'Garden',
    'bağ': 'Garden',
    'park': 'Park',
    'mall': 'Shopping Mall',
    'ticarət mərkəzi': 'Shopping Mall',
    'restaurant': 'Restaurant',
    'restoran': 'Restaurant',
    'cafe': 'Cafe',
    'kafe': 'Cafe',
    'spa': 'Spa',
    'sauna': 'Sauna',
    'tennis': 'Tennis Court',
    'tennis kortu': 'Tennis Court',
  };
  
  for (const [keyword, amenity] of Object.entries(amenityKeywords)) {
    if (lowerDesc.includes(keyword)) {
      if (!amenities.includes(amenity)) {
        amenities.push(amenity);
      }
    }
  }
  
  // Common features
  const featureKeywords: { [key: string]: string } = {
    'smart home': 'Smart Home',
    'ağıllı ev': 'Smart Home',
    'central heating': 'Central Heating',
    'mərkəzi istilik': 'Central Heating',
    'elevator': 'Elevator',
    'lift': 'Elevator',
    'balcony': 'Balcony',
    'eyvan': 'Balcony',
    'terrace': 'Terrace',
    'terras': 'Terrace',
  };
  
  for (const [keyword, feature] of Object.entries(featureKeywords)) {
    if (lowerDesc.includes(keyword)) {
      if (!features.includes(feature)) {
        features.push(feature);
      }
    }
  }
  
  return { amenities, features };
}

async function scrapeKompleksDetail(page: any, kompleksUrl: string, cheerioLib: any): Promise<Partial<ScrapedKompleks>> {
  const detail: Partial<ScrapedKompleks> = {
    kompleksUrl,
  };
  
  try {
    console.log(`   📄 Scraping detail page: ${kompleksUrl}`);
    await page.goto(`https://bina.az${kompleksUrl}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const content = await page.content();
    const $ = cheerioLib.load(content);
    
    // Extract name from detail page ONLY if not already set
    // Be very specific - avoid header/footer text like "Bizimlə əlaqə"
    if (!detail.name || detail.name.length < 3) {
      // Try to find the kompleks name in the main content area, not header/footer
      const mainContent = $('main, [class*="content"], [class*="detail"], article').first();
      const detailName = mainContent.find('h1').first().text().trim();
      
      // Filter out common header/footer text
      const invalidNames = ['bizimlə əlaqə', 'contact', 'əlaqə', 'layihə haqda', 'about'];
      if (detailName && 
          detailName.length > 3 && 
          !invalidNames.some(invalid => detailName.toLowerCase().includes(invalid))) {
        detail.name = detailName;
        detail.nameAz = detailName;
      }
    }
    
    // Extract description
    const descriptionSelectors = [
      '.description',
      '[class*="description"]',
      '[class*="info"]',
      'article',
      '.content',
    ];
    
    for (const selector of descriptionSelectors) {
      const desc = $(selector).first().text().trim();
      if (desc && desc.length > 50) {
        detail.description = desc;
        detail.descriptionAz = desc; // bina.az is in Azerbaijani
        break;
      }
    }
    
    // Extract images - categorize them properly
    const galleryImages: string[] = [];
    const planImages: Array<{ url: string; alt: string; roomCount?: number; size?: number }> = [];
    const foundImages = new Set<string>();
    
    // Helper to normalize image URL
    const normalizeImageUrl = (url: string): string | null => {
      if (!url || (!url.includes('bina.az') && !url.includes('bina.azstatic.com'))) {
        return null;
      }
      
      if (!url.startsWith('http')) {
        if (url.startsWith('//')) {
          url = 'https:' + url;
        } else if (url.startsWith('/')) {
          url = 'https://bina.az' + url;
        }
      }
      
      url = url.split('?')[0];
      
      // Only accept image formats
      if (!url.match(/\.(jpg|jpeg|png|gif|webp)/i)) {
        return null;
      }
      
      return url;
    };
    
    // Extract all images
    $('img').each((_, element) => {
      const $img = $(element);
      const alt = ($img.attr('alt') || '').toLowerCase();
      const src = $img.attr('src') || $img.attr('data-src') || $img.attr('data-lazy-src') || $img.attr('data-original') || '';
      const parent = $img.closest('div, section, article, figure');
      const parentClass = (parent.attr('class') || '').toLowerCase();
      
      if (!src) return;
      
      const imageUrl = normalizeImageUrl(src);
      if (!imageUrl || foundImages.has(imageUrl)) return;
      
      // Skip QR codes
      if (src.includes('qr-code') || src.includes('qrcode') || alt.includes('qr-code') || alt.includes('qr code')) {
        return;
      }
      
      // Skip icon images (small attachment images for amenities)
      if (src.includes('/uploads/attachment/') && parentClass.includes('conditions')) {
        return;
      }
      
      // Skip thumbnail versions (we want full size)
      if (src.includes('/thumbnail/') || src.includes('/thumb/')) {
        return;
      }
      
      foundImages.add(imageUrl);
      
      // Check if it's a logo
      if (src.includes('/uploads/logo/') || alt.includes('logo') || parentClass.includes('logo') || parentClass.includes('residence-main-title')) {
        if (!detail.logoUrl) {
          detail.logoUrl = imageUrl;
        }
        return;
      }
      
      // Check if it's a plan image (apartment floor plan)
      if (src.includes('/uploads/mgallery/') || 
          alt.includes('mənzilin planı') || 
          alt.includes('planı') ||
          parentClass.includes('residence-layout') ||
          parentClass.includes('apartment_image')) {
        // Extract room count and size from alt text
        // Format: "mənzilin planı - 2 otaqlı, 50,4 m²"
        let roomCount: number | undefined;
        let size: number | undefined;
        
        const roomMatch = alt.match(/(\d+)\s*otaqlı/);
        if (roomMatch) {
          roomCount = parseInt(roomMatch[1], 10);
        }
        
        const sizeMatch = alt.match(/(\d+[.,]\d+|\d+)\s*m²/);
        if (sizeMatch) {
          size = parseFloat(sizeMatch[1].replace(',', '.'));
        }
        
        planImages.push({ url: imageUrl, alt: $img.attr('alt') || '', roomCount, size });
        return;
      }
      
      // Check if it's a gallery image (main photos of the complex)
      // Gallery images are in: /uploads/r1000x550/, /uploads/full/, or photos-container
      // Exclude: plans, logos, QR codes, icons, thumbnails
      const isGalleryCandidate = (src.includes('/uploads/r1000x550/') || 
                                   src.includes('/uploads/full/') ||
                                   parentClass.includes('photos-container') ||
                                   parentClass.includes('fotorama__stage') ||
                                   parentClass.includes('fotorama__thumb') ||
                                   parentClass.includes('gallery')) &&
                                  !src.includes('/uploads/mgallery/') && // Not a plan
                                  !src.includes('/uploads/logo/') && // Not a logo
                                  !src.includes('/uploads/attachment/') && // Not an icon
                                  !src.includes('/thumbnail/') && // Not a thumbnail
                                  !src.includes('/thumb/') && // Not a thumbnail
                                  !alt.includes('planı') && // Not a plan in alt text
                                  !alt.includes('mənzilin planı'); // Not a plan in alt text
      
      if (isGalleryCandidate) {
        // Extract UUID from URL to identify duplicates
        // URL format: /uploads/.../UUID/filename.jpg
        const uuidMatch = imageUrl.match(/([a-f0-9-]{36})/i);
        if (uuidMatch) {
          const uuid = uuidMatch[1];
          const existingIndex = galleryImages.findIndex(img => img.includes(uuid));
          
          if (existingIndex === -1) {
            // New image, add it
            galleryImages.push(imageUrl);
          } else {
            // Duplicate found, prefer full-size version
            const existing = galleryImages[existingIndex];
            if (imageUrl.includes('/full/') && !existing.includes('/full/')) {
              // Replace with full-size version
              galleryImages[existingIndex] = imageUrl;
            } else if (imageUrl.includes('/r1000x550/') && !existing.includes('/full/') && !existing.includes('/r1000x550/')) {
              // Replace with better quality version
              galleryImages[existingIndex] = imageUrl;
            }
          }
        } else {
          // No UUID found, just add if not already present
          if (!galleryImages.includes(imageUrl)) {
            galleryImages.push(imageUrl);
          }
        }
        return;
      }
    });
    
    // Set gallery images (only actual gallery photos)
    // Exclude cover image if it's already set
    const filteredGalleryImages = galleryImages.filter(img => {
      // Don't include cover image in gallery
      if (detail.coverImageUrl && img === detail.coverImageUrl) {
        return false;
      }
      return true;
    });
    
    if (filteredGalleryImages.length > 0) {
      detail.images = filteredGalleryImages;
      // Cover image should already be set from listing page, but if not, use first gallery image
      if (!detail.coverImageUrl && galleryImages.length > 0) {
        detail.coverImageUrl = galleryImages[0];
        // Remove it from gallery array
        detail.images = galleryImages.slice(1);
      }
    }
    
    // Extract apartment types from plan images
    if (planImages.length > 0) {
      const apartmentTypesMap = new Map<string, any>();
      
      planImages.forEach(plan => {
        const key = `${plan.roomCount || 'unknown'}-${plan.size || 'unknown'}`;
        if (!apartmentTypesMap.has(key)) {
          apartmentTypesMap.set(key, {
            bedrooms: plan.roomCount || 0,
            sizeMin: plan.size,
            sizeMax: plan.size,
            imageUrl: plan.url,
          });
        } else {
          // Update size range if we have multiple plans for same room count
          const existing = apartmentTypesMap.get(key)!;
          if (plan.size) {
            if (!existing.sizeMin || plan.size < existing.sizeMin) {
              existing.sizeMin = plan.size;
            }
            if (!existing.sizeMax || plan.size > existing.sizeMax) {
              existing.sizeMax = plan.size;
            }
          }
        }
      });
      
      detail.apartmentTypes = Array.from(apartmentTypesMap.values());
    }
    
    // Extract amenities and features from description
    if (detail.description) {
      const { amenities, features } = extractAmenitiesAndFeatures(detail.description);
      if (amenities.length > 0) detail.amenities = amenities;
      if (features.length > 0) detail.features = features;
    }
    
    // Try to extract additional details from structured data or specific sections
    // Look for common patterns in the HTML
    
    console.log(`   ✅ Scraped detail page`);
  } catch (error) {
    console.log(`   ⚠️  Error scraping detail page: ${error}`);
  }
  
  return detail;
}

async function scrapeKompleks(maxKompleks: number = 20): Promise<ScrapedKompleks[]> {
  await loadDependencies();
  console.log(`🌐 Starting to scrape ${maxKompleks} kompleks from bina.az/yasayis-kompleksleri...`);
  
  const puppeteerLib = puppeteerModule.default || puppeteerModule;
  const cheerioLib = cheerioModule.default || cheerioModule;
  const browser = await puppeteerLib.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const kompleks: ScrapedKompleks[] = [];
  const kompleksUrls = new Set<string>();
  
  try {
    // Scrape listing page to get kompleks URLs
    const url = 'https://bina.az/yasayis-kompleksleri';
    console.log(`📄 Scraping kompleks listing page...`);
    
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const content = await page.content();
    const $ = cheerioLib.load(content);
    
    // Find kompleks links - try multiple selectors
    let items = $('a[href*="/yasayis-kompleksleri/"]');
    if (items.length === 0) {
      items = $('[class*="kompleks"] a, [class*="residence"] a, [class*="complex"] a');
    }
    if (items.length === 0) {
      items = $('article a, .item a, .listing a');
    }
    
    console.log(`   Found ${items.length} potential kompleks links`);
    
    // Extract kompleks URLs
    items.each((_, element) => {
      const $link = $(element);
      const href = $link.attr('href');
      if (href && href.includes('/yasayis-kompleksleri/') && !href.includes('?') && !kompleksUrls.has(href)) {
        kompleksUrls.add(href);
      }
    });
    
    console.log(`   Found ${kompleksUrls.size} unique kompleks URLs`);
    
    // Limit to maxKompleks
    const urlsToScrape = Array.from(kompleksUrls).slice(0, maxKompleks);
    
    // Scrape each kompleks
    for (const kompleksUrl of urlsToScrape) {
      try {
        // Get the kompleks card - the link itself contains all the data
        const kompleksLink = $(`a[href="${kompleksUrl}"]`).first();
        
        if (kompleksLink.length === 0) {
          console.log(`   ⚠️  Kompleks link not found: ${kompleksUrl}`);
          continue;
        }
        
        const kompleksData: ScrapedKompleks = {
          name: '',
        };
        
        // Extract NAME from H3 (kompleks name)
        const h3Element = kompleksLink.find('h3').first();
        if (h3Element.length > 0) {
          kompleksData.name = h3Element.text().trim();
          kompleksData.nameAz = kompleksData.name;
        } else {
          // Fallback: try to extract from URL slug
          const slug = kompleksUrl.split('/').pop()?.replace(/-/g, ' ') || '';
          kompleksData.name = slug.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
          kompleksData.nameAz = kompleksData.name;
        }
        
        // Extract PRICE from H2 (price per m²)
        const h2Element = kompleksLink.find('h2').first();
        if (h2Element.length > 0) {
          const priceText = h2Element.text().trim();
          const pricePerM2 = parsePrice(priceText);
          if (pricePerM2) {
            kompleksData.priceRangeMin = pricePerM2;
          }
        }
        
        // Extract DEVELOPER, ADDRESS, and DATE from spans
        // Structure: After H3, there are spans in order: Developer, Address, Date
        const allSpans = kompleksLink.find('span');
        let foundDeveloper = false;
        let foundAddress = false;
        
        allSpans.each((_, span) => {
          const $span = $(span);
          const text = $span.text().trim();
          
          if (!text || text.length < 2) return;
          
          // Check if it's a date
          const isDate = text.match(/\d{1,2}\.\d{1,2}\.\d{4}/) || 
                        text.match(/^\d{4}/) || 
                        text.match(/\d{4}-cı il|\d{4}-ci il/) ||
                        text.toLowerCase().includes('təhvil verilib') ||
                        text.toLowerCase().includes('rübü') ||
                        text.toLowerCase().includes('ayı');
          
          // Check if it's an address (contains district/city indicators)
          const isAddress = text.includes('r.') || 
                           text.includes('qəs.') || 
                           text.includes('küç.') || 
                           text.includes('pr.') ||
                           text.includes('prospekti') ||
                           text.includes('ş.');
          
          // If it's a date
          if (isDate && !kompleksData.completionYear) {
            const completionYear = parseCompletionDate(text);
            if (completionYear) {
              kompleksData.completionYear = completionYear;
              const currentYear = new Date().getFullYear();
              if (completionYear < currentYear) {
                kompleksData.status = 'completed';
              } else if (completionYear === currentYear) {
                kompleksData.status = 'active';
              } else {
                kompleksData.status = 'upcoming';
              }
            } else if (text.toLowerCase().includes('təhvil verilib')) {
              kompleksData.status = 'completed';
            }
          }
          // If it's an address
          else if (isAddress && !foundAddress) {
            kompleksData.address = text;
            const parsed = parseAddress(text);
            kompleksData.city = parsed.city;
            kompleksData.district = parsed.district;
            foundAddress = true;
          }
          // Otherwise, it might be developer (comes after H3, before address)
          else if (!foundDeveloper && !isDate && !isAddress && text.length > 2) {
            // Developer name is usually the first non-date, non-address span after H3
            kompleksData.developerName = text;
            foundDeveloper = true;
          }
        });
        
        // Extract COVER IMAGE from listing page
        const imgElement = kompleksLink.find('img').first();
        if (imgElement.length > 0) {
          let imageUrl = imgElement.attr('src') || imgElement.attr('data-src') || '';
          if (imageUrl) {
            if (!imageUrl.startsWith('http')) {
              if (imageUrl.startsWith('//')) {
                imageUrl = 'https:' + imageUrl;
              } else if (imageUrl.startsWith('/')) {
                imageUrl = 'https://bina.az' + imageUrl;
              }
            }
            kompleksData.coverImageUrl = imageUrl.split('?')[0];
          }
        }
        
        // Now scrape detail page for more info
        const detailInfo = await scrapeKompleksDetail(page, kompleksUrl, cheerioLib);
        
        // Merge detail info, but preserve cover image from listing page if it exists
        const existingCoverImage = kompleksData.coverImageUrl;
        Object.assign(kompleksData, detailInfo);
        
        // Restore cover image from listing page if it was set (listing page cover is usually better)
        if (existingCoverImage) {
          kompleksData.coverImageUrl = existingCoverImage;
        }
        
        // Ensure cover image is not in gallery images array
        if (kompleksData.coverImageUrl && kompleksData.images) {
          kompleksData.images = kompleksData.images.filter(img => img !== kompleksData.coverImageUrl);
        }
        
        kompleks.push(kompleksData);
        console.log(`✅ Scraped kompleks: ${kompleksData.name}`);
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`❌ Error scraping kompleks ${kompleksUrl}:`, error);
      }
    }
    
  } catch (error) {
    console.error(`❌ Error during scraping:`, error);
  } finally {
    await browser.close();
  }
  
  return kompleks;
}

// Main execution
async function main() {
  const maxKompleks = process.argv[2] ? parseInt(process.argv[2], 10) : 20;
  
  try {
    // Initialize database connection
    const AppDataSource = DatabaseAppDataSource;
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log('✅ Database connected');
    }
    
    // Scrape kompleks
    const scrapedKompleks = await scrapeKompleks(maxKompleks);
    console.log(`\n📊 Scraped ${scrapedKompleks.length} kompleks`);
    
    // Save to database
    const kompleksRepository = AppDataSource.getRepository(ResidentialComplex);
    let savedCount = 0;
    let skippedCount = 0;
    
    for (const kompleksData of scrapedKompleks) {
      try {
        // Check if kompleks already exists (by name)
        const existing = await kompleksRepository.findOne({
          where: { name: kompleksData.name },
        });
        
        if (existing) {
          console.log(`⏭️  Skipping existing kompleks: ${kompleksData.name}`);
          skippedCount++;
          continue;
        }
        
        // Create new kompleks
        const kompleks = kompleksRepository.create({
          ...kompleksData,
          status: kompleksData.status || 'active',
          listingCount: 0,
          viewCount: 0,
          isFeatured: false,
        } as Partial<ResidentialComplex>);
        
        await kompleksRepository.save(kompleks);
        console.log(`💾 Saved kompleks: ${kompleksData.name}`);
        savedCount++;
      } catch (error) {
        console.error(`❌ Error saving kompleks ${kompleksData.name}:`, error);
      }
    }
    
    console.log(`\n✅ Completed! Saved: ${savedCount}, Skipped: ${skippedCount}`);
    
    // Close database connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { scrapeKompleks };

