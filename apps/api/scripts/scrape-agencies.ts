import * as dotenv from 'dotenv';
import * as path from 'path';
import { Agency, Customer, AgencyMember, AppDataSource as DatabaseAppDataSource } from '@apartments/database';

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

interface ScrapedAgency {
  name: string;
  description?: string;
  logoUrl?: string;
  bannerUrl?: string;
  address?: string;
  workingHours?: string;
  phone?: string;
  website?: string;
  email?: string;
}

// Generate random mobile number
function generateRandomMobile(): string {
  const prefixes = ['50', '51', '55', '70', '77', '99'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const number = Math.floor(1000000 + Math.random() * 9000000);
  return `994${prefix}${number}`;
}

async function scrapeAgencies(maxAgencies?: number): Promise<ScrapedAgency[]> {
  await loadDependencies();
  console.log(`🌐 Starting to scrape ALL agencies from bina.az/agentlikler...`);
  
  // Ensure modules are loaded
  if (!puppeteerModule || !cheerioModule) {
    await loadDependencies();
  }
  
  const puppeteerLib = puppeteerModule.default || puppeteerModule;
  const cheerioLib = cheerioModule.default || cheerioModule;
  const browser = await puppeteerLib.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  const agencies: ScrapedAgency[] = [];
  const agencyUrls = new Set<string>(); // Track unique URLs
  let pageNum = 1;
  let consecutiveEmptyPages = 0;

  try {
    // First, collect all agency URLs from all pages
    // Note: bina.az seems to show all agencies on first page, so we'll stop when no new URLs found
    while (true) {
      const url = `https://bina.az/agentlikler?page=${pageNum}`;
      console.log(`📄 Scraping page ${pageNum}...`);
      
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 10000 });
        await new Promise(resolve => setTimeout(resolve, 300)); // Reduced wait time
        
        // Wait for agency listings
        await page.waitForSelector('a[href*="/agentlikler/"]', { timeout: 10000 }).catch(() => {
          console.log('⚠️  Agencies not found, trying alternative approach...');
        });
      } catch (error) {
        console.error(`❌ Error loading page ${pageNum}:`, error);
        break;
      }
      
      const content = await page.content();
      const $ = cheerioLib.load(content);
      
      // Find agency links - try multiple selectors
      let items = $('a[href*="/agentlikler/"]');
      if (items.length === 0) {
        items = $('[class*="agency"] a, [class*="agent"] a');
      }
      if (items.length === 0) {
        items = $('article a, .item a, .listing a');
      }
      
      console.log(`   Found ${items.length} potential agencies`);
      
      if (items.length === 0) {
        consecutiveEmptyPages++;
        if (consecutiveEmptyPages >= 2) {
          console.log('⚠️  No more agencies found, stopping...');
          break;
        }
        pageNum++;
        continue;
      }
      
      consecutiveEmptyPages = 0;
      
      // Extract agency URLs - need to get unique ones from the actual listing items
      let foundOnPage = 0;
      const seenOnThisPage = new Set<string>();
      
      // Try to find the actual agency listing containers
      const listingContainers = $('article, [class*="item"], [class*="listing"], [class*="card"], [class*="agency-item"]');
      
      listingContainers.each((_, container) => {
        try {
          const $container = $(container);
          const link = $container.find('a[href*="/agentlikler/"]').first();
          if (link.length === 0) return;
          
          const href = link.attr('href') || '';
          
          // Skip if not a valid agency URL or if it's a pagination link
          if (!href.includes('/agentlikler/') || href.includes('?page=') || href.includes('#') || href === '/agentlikler') {
            return;
          }
          
          // Extract the slug part only
          const urlMatch = href.match(/\/agentlikler\/([^\/\?]+)/);
          if (!urlMatch) return;
          
          const slug = urlMatch[1];
          const fullUrl = `https://bina.az/agentlikler/${slug}`;
          
          if (!agencyUrls.has(fullUrl) && !seenOnThisPage.has(fullUrl)) {
            agencyUrls.add(fullUrl);
            seenOnThisPage.add(fullUrl);
            foundOnPage++;
          }
        } catch (error) {
          // Skip this item
        }
      });
      
      // Fallback: if no containers found, use direct links
      if (foundOnPage === 0 && items.length > 0) {
        items.each((_, element) => {
          try {
            const $el = $(element);
            const href = $el.attr('href') || '';
            
            if (!href.includes('/agentlikler/') || href.includes('?page=') || href.includes('#') || href === '/agentlikler') {
              return;
            }
            
            const urlMatch = href.match(/\/agentlikler\/([^\/\?]+)/);
            if (!urlMatch) return;
            
            const slug = urlMatch[1];
            const fullUrl = `https://bina.az/agentlikler/${slug}`;
            
            if (!agencyUrls.has(fullUrl) && !seenOnThisPage.has(fullUrl)) {
              agencyUrls.add(fullUrl);
              seenOnThisPage.add(fullUrl);
              foundOnPage++;
            }
          } catch (error) {
            // Skip
          }
        });
      }
      
      console.log(`   Found ${foundOnPage} new unique agency URLs (total: ${agencyUrls.size})`);
      
      // If no new URLs found, stop immediately (all agencies are on first page or pagination ended)
      if (foundOnPage === 0) {
        console.log('✅ All agencies collected. No new agencies on subsequent pages.');
        break;
      }
      
      // If we found agencies on first page, try one more page to be sure
      if (pageNum === 1 && foundOnPage > 0) {
        pageNum++;
        await new Promise(resolve => setTimeout(resolve, 500));
        continue;
      }
      
      // After page 2, if no new agencies, stop
      if (pageNum >= 2 && foundOnPage === 0) {
        break;
      }
      
      pageNum++;
      
      // Safety limit
      if (pageNum > 3) {
        console.log('⚠️  Reached page limit (3), stopping...');
        break;
      }
      
      // Wait between pages
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log(`\n📋 Collected ${agencyUrls.size} unique agency URLs. Now visiting each page for details...\n`);
    console.log(`⏱️  This will take approximately ${Math.ceil(agencyUrls.size * 1.5 / 60)} minutes...\n`);
    
    // cheerioLib is already defined at function level
    if (!cheerioLib || typeof cheerioLib.load !== 'function') {
      throw new Error('cheerioLib is not properly initialized');
    }
    
    // Visit each agency page to get detailed information
    let processed = 0;
    let agencyUrlsArray = Array.from(agencyUrls);
    
    // Limit the number of agencies if specified
    if (maxAgencies && maxAgencies > 0) {
      agencyUrlsArray = agencyUrlsArray.slice(0, maxAgencies);
      console.log(`⚠️  Limiting to first ${maxAgencies} agencies (out of ${agencyUrls.size} total)\n`);
    }
    
    const totalAgencies = agencyUrlsArray.length;
    const startTime = Date.now();
    
    for (const agencyUrl of agencyUrlsArray) {
      processed++;
      const progress = ((processed / totalAgencies) * 100).toFixed(1);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);
      const estimated = processed > 0 ? ((Date.now() - startTime) / processed * (totalAgencies - processed) / 1000).toFixed(0) : '?';
      const slug = agencyUrl.substring(agencyUrl.lastIndexOf('/') + 1);
      process.stdout.write(`\r   [${processed}/${totalAgencies}] (${progress}%) ${slug.substring(0, 40).padEnd(40)} | ${elapsed}s elapsed, ~${estimated}s remaining`);
      
      try {
        await page.goto(agencyUrl, { waitUntil: 'domcontentloaded', timeout: 10000 });
        // Reduced wait time - most content loads with domcontentloaded
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const agencyContent = await page.content();
        const $agency = cheerioLib.load(agencyContent);
          
          // Extract agency name - try multiple selectors
          let name = $agency('h1').first().text().trim() ||
                    $agency('[class*="agency-name"], [class*="company-name"], [class*="title"]').first().text().trim() ||
                    $agency('title').text().split('|')[0].split('-')[0].trim() ||
                    '';
          
          if (!name || name.length < 3) {
            console.log(`      ⚠️  Skipped: Invalid name`);
            continue; // Skip invalid
          }
          
          // Clean up name
          name = name.replace(/\d+\s*təklif/gi, '').trim();
          name = name.replace(/^["']|["']$/g, '').trim();
          name = name.replace(/\s+daşınmaz\s+əmlak\s+agentliyi/gi, '').trim();
          name = name.split('\n')[0].trim();
          
          // Extract logo - bina.az uses CSS background images for logos
          let logoUrl: string | undefined = undefined;
          
          // First, try to extract from CSS background-image (most common on bina.az)
          const logoElements = $agency('[class*="logo"]');
          logoElements.each((i: number, el: any) => {
            if (!logoUrl) {
              const $el = $agency(el);
              const style = $el.attr('style') || '';
              const bgMatch = style.match(/url\(['"]?([^'")]+)['"]?\)/);
              if (bgMatch && bgMatch[1] && !bgMatch[1].includes('data:image')) {
                logoUrl = bgMatch[1];
                return false; // Break loop
              }
            }
          });
          
          // Fallback: try img tags with logo-related attributes
          if (!logoUrl) {
            logoUrl = 
                       // Logo-specific img selectors
                       $agency('[class*="logo"] img').first().attr('src') ||
                       $agency('[class*="logo"] img').first().attr('data-src') ||
                       $agency('[class*="logo"] img').first().attr('data-lazy-src') ||
                       $agency('[class*="logo"] img').first().attr('data-original') ||
                       // Alt text containing "logo"
                       $agency('img[alt*="logo"], img[alt*="Logo"]').first().attr('src') ||
                       $agency('img[alt*="logo"], img[alt*="Logo"]').first().attr('data-src') ||
                       // Company/brand selectors
                       $agency('[class*="company"] img, [class*="brand"] img').first().attr('src') ||
                       $agency('[class*="company"] img, [class*="brand"] img').first().attr('data-src') ||
                       // Square images (likely logos) - look for o450x450 or similar square formats
                       $agency('img[src*="o450x450"], img[src*="o200x200"], img[src*="o300x300"]').first().attr('src') ||
                       $agency('img[data-src*="o450x450"], img[data-src*="o200x200"], img[data-src*="o300x300"]').first().attr('data-src') ||
                       undefined;
          }
          
          // Extract banner/cover image - bina.az uses o1000x266 format for banners
          let bannerUrl: string | undefined = undefined;
          
          // First, look for the wide banner format (o1000x266) - this is the agency banner
          const allImages = $agency('img');
          allImages.each((i: number, el: any) => {
            if (!bannerUrl) {
              const $img = $agency(el);
              const src = $img.attr('src') || $img.attr('data-src') || $img.attr('data-lazy-src') || '';
              
              // Check for banner format (o1000x266) or similar wide formats
              if (src && (src.includes('o1000x266') || src.includes('o1200x') || src.includes('o800x'))) {
                // Also check alt text contains agency name (to avoid listing images)
                const alt = ($img.attr('alt') || '').toLowerCase();
                if (alt.includes('agentliyi') || alt.includes('agentlik') || alt.includes(name.toLowerCase().substring(0, 20))) {
                  bannerUrl = src;
                  return false; // Break loop
                }
              }
            }
          });
          
          // Fallback: try standard selectors
          if (!bannerUrl) {
            bannerUrl = 
                         // Try cover selectors (bina.az uses this)
                         $agency('[class*="cover"] img').first().attr('src') ||
                         $agency('[class*="cover"] img').first().attr('data-src') ||
                         $agency('[class*="cover"] img').first().attr('data-lazy-src') ||
                         // Try banner-specific selectors
                         $agency('[class*="banner"] img').first().attr('src') ||
                         $agency('[class*="banner"] img').first().attr('data-src') ||
                         // Try header selectors
                         $agency('[class*="header"] img').first().attr('src') ||
                         $agency('[class*="header"] img').first().attr('data-src') ||
                         // Try hero/background selectors
                         $agency('[class*="hero"] img').first().attr('src') ||
                         $agency('[class*="hero"] img').first().attr('data-src') ||
                         // Try first image (often the banner on agency pages)
                         $agency('img').first().attr('src') ||
                         $agency('img').first().attr('data-src') ||
                         undefined;
          }
          
          // Also check CSS background images for banners
          if (!bannerUrl) {
            const bannerElements = $agency('[class*="banner"], [class*="cover"], [class*="header"]');
            bannerElements.each((i: number, el: any) => {
              if (!bannerUrl) {
                const $el = $agency(el);
                const style = $el.attr('style') || '';
                const bgMatch = style.match(/url\(['"]?([^'")]+)['"]?\)/);
                if (bgMatch && bgMatch[1] && !bgMatch[1].includes('data:image') && 
                    (bgMatch[1].includes('o1000x') || bgMatch[1].includes('o1200x') || bgMatch[1].includes('o800x'))) {
                  bannerUrl = bgMatch[1];
                  return false; // Break loop
                }
              }
            });
          }
          
          // Extract description - try to get full description
          let description = $agency('[class*="description"]').first().text().trim() ||
                          $agency('[class*="about"]').first().text().trim() ||
                          $agency('[class*="info"]').first().text().trim() ||
                          $agency('p').filter((i, el) => $agency(el).text().length > 50).first().text().trim() ||
                          undefined;
          
          // Extract address - comprehensive search
          let address = '';
          
          const addressSelectors = [
            '[class*="address"]',
            '[class*="location"]',
            '[class*="office"]',
            '[class*="contact"] [class*="address"]',
            '[class*="contact"] [class*="location"]',
            'address',
            '[class*="ünvan"]',
            '[class*="adres"]',
          ];
          
          for (const selector of addressSelectors) {
            const addrEl = $agency(selector).first();
            if (addrEl.length > 0) {
              const text = addrEl.text().trim();
              if (text && text.length > 5 && !text.match(/^(tel|email|phone|working)/i)) {
                address = text;
                break;
              }
            }
          }
          
          // If not found, look for address patterns in text
          if (!address) {
            const addressPatterns = [
              /(ünvan[:\s]+[^\n]+)/i,
              /(adres[:\s]+[^\n]+)/i,
              /(address[:\s]+[^\n]+)/i,
              /(Bakı[^\n]+)/,
              /([A-Za-zəğıöüçşƏĞIÖÜÇŞ\s]+(?:m\.|q\.|r\.|prospekti|küçəsi)[^\n]*)/,
            ];
            
            for (const pattern of addressPatterns) {
              const match = $agency.text().match(pattern);
              if (match) {
                address = (match[1] || match[0]).trim();
                break;
              }
            }
          }
          
          // Clean up
          if (address) {
            address = address.replace(/\s+/g, ' ').trim().substring(0, 500);
          }
          
          // Extract working hours - comprehensive search
          let workingHours = '';
          const fullText = $agency.text();
          
          // Try structured selectors first
          const hoursSelectors = [
            '[class*="working"]',
            '[class*="hours"]',
            '[class*="schedule"]',
            '[class*="time"]',
            '[class*="contact"] [class*="hours"]',
          ];
          
          for (const selector of hoursSelectors) {
            const hoursEl = $agency(selector).first();
            if (hoursEl.length > 0) {
              const text = hoursEl.text().trim();
              if (text && (text.match(/\d{1,2}:\d{2}/) || text.match(/(gün|həftə|bazar)/i))) {
                workingHours = text;
                break;
              }
            }
          }
          
          // If not found, search for time patterns in full text
          if (!workingHours) {
            const hoursPatterns = [
              /(iş\s+saatları?[:\s]+[^\n]+)/i,
              /(açılış[:\s]+[^\n]+)/i,
              /(hər\s+gün[:\s]+[^\n]+)/i,
              /(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}[^\n]*)/,
              /(bazar\s+ertəsi[^\n]+)/i,
              /(çərşənbə[^\n]+)/i,
              /(cümə[^\n]+)/i,
            ];
            
            for (const pattern of hoursPatterns) {
              const match = fullText.match(pattern);
              if (match) {
                workingHours = match[1] || match[0];
                break;
              }
            }
          }
          
          // Clean up
          if (workingHours) {
            workingHours = workingHours.replace(/\s+/g, ' ').trim().substring(0, 200);
          }
          
          // Extract phone - multiple patterns
          const phonePatterns = [
            /(\+?994\d{9})/g,
            /(\+994\s?\d{2}\s?\d{3}\s?\d{2}\s?\d{2})/g,
            /(\(0\d{2}\)\s?\d{3}\s?\d{2}\s?\d{2})/g,
          ];
          let phone: string | undefined = undefined;
          for (const pattern of phonePatterns) {
            const match = $agency.text().match(pattern);
            if (match) {
              phone = match[1].replace(/\s/g, '');
              break;
            }
          }
          
          // Extract website
          let website = $agency('a[href^="http"]').filter((i, el) => {
            const href = $agency(el).attr('href') || '';
            return !href.includes('bina.az') && (href.includes('http://') || href.includes('https://'));
          }).first().attr('href') || undefined;
          
          // Extract email
          const emailMatch = $agency.text().match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
          const email = emailMatch ? emailMatch[1] : undefined;
          
          // Convert relative URLs to absolute
          if (logoUrl && !logoUrl.startsWith('http')) {
            if (logoUrl.startsWith('//')) {
              logoUrl = 'https:' + logoUrl;
            } else if (logoUrl.startsWith('/')) {
              logoUrl = `https://bina.az${logoUrl}`;
            } else {
              logoUrl = `https://bina.az/${logoUrl}`;
            }
          }
          if (bannerUrl && !bannerUrl.startsWith('http')) {
            if (bannerUrl.startsWith('//')) {
              bannerUrl = 'https:' + bannerUrl;
            } else if (bannerUrl.startsWith('/')) {
              bannerUrl = `https://bina.az${bannerUrl}`;
            } else {
              bannerUrl = `https://bina.az/${bannerUrl}`;
            }
          }
          
          agencies.push({
            name: name.substring(0, 200),
            description: description ? description.substring(0, 2000) : undefined,
            logoUrl,
            bannerUrl,
            address,
            workingHours,
            phone,
            website,
          });
          
        const info = [];
        if (logoUrl) info.push('📷');
        if (bannerUrl) info.push('🖼️');
        if (description) info.push('📝');
        if (address) info.push('📍');
        if (workingHours) info.push('🕐');
        
        // Only log every 10th or on errors to reduce output
        if (processed % 10 === 0 || processed === totalAgencies) {
          console.log(`\n      ✅ [${processed}/${totalAgencies}] ${name.substring(0, 45)}... ${info.join(' ')}`);
        }
      } catch (error: any) {
        console.log(`\n      ❌ [${processed}/${totalAgencies}] Error: ${error.message || error}`);
      }
      
      // Minimal delay between requests
      if (processed < totalAgencies) {
        await new Promise(resolve => setTimeout(resolve, 150)); // Very minimal delay
      }
    }
    
    console.log(`\n✅ Finished scraping ${totalAgencies} agencies in ${((Date.now() - startTime) / 1000).toFixed(0)} seconds\n`);
  } catch (error) {
    console.error('❌ Error scraping:', error);
  } finally {
    await browser.close();
  }
  
  return agencies;
}

async function insertAgencies(scrapedAgencies: ScrapedAgency[]) {
  try {
    await DatabaseAppDataSource.initialize();
    console.log('✅ Database connected');
    
    const agencyRepo = DatabaseAppDataSource.getRepository(Agency);
    const customerRepo = DatabaseAppDataSource.getRepository(Customer);
    const agencyMemberRepo = DatabaseAppDataSource.getRepository(AgencyMember);
    
    // Delete all existing agencies and their members
    console.log('\n🗑️  Removing existing agencies...');
    const existingAgencies = await agencyRepo.find({ relations: ['members'] });
    const existingCount = existingAgencies.length;
    
    if (existingCount > 0) {
      for (const agency of existingAgencies) {
        // Delete members first
        await agencyMemberRepo.delete({ agencyId: agency.id });
      }
      // Delete all agencies - use query builder or delete by IDs
      await agencyRepo.delete(existingAgencies.map(a => a.id));
      console.log(`✅ Removed ${existingCount} existing agencies`);
    } else {
      console.log(`✅ No existing agencies to remove`);
    }
    
    let inserted = 0;
    let skipped = 0;
    
    for (const scraped of scrapedAgencies) {
      try {
        
        // Create agency with all available data
        const agency = agencyRepo.create({
          name: scraped.name,
          description: scraped.description || `Agentlik: ${scraped.name}`,
          logoUrl: scraped.logoUrl,
          bannerUrl: scraped.bannerUrl,
          address: scraped.address,
          workingHours: scraped.workingHours || undefined,
          isActive: true,
        });
        
        const savedAgency = await agencyRepo.save(agency);
        console.log(`✅ Created agency: ${scraped.name.substring(0, 50)}...`);
        
        // Create a customer (agent) for this agency with random mobile number
        const mobileNumber = generateRandomMobile();
        
        // Check if mobile number already exists
        let customer = await customerRepo.findOne({
          where: { mobileNumber },
        });
        
        if (!customer) {
          // Generate a name from agency name
          const nameParts = scraped.name.split(' ').filter(p => p.length > 2);
          const firstName = nameParts[0] || 'Agent';
          const lastName = nameParts.slice(1).join(' ') || 'User';
          
          customer = customerRepo.create({
            mobileNumber,
            isVerified: true,
            userType: 'agent',
            profileData: {
              firstName: firstName.substring(0, 50),
              lastName: lastName.substring(0, 50),
              email: `agent${Math.floor(Math.random() * 10000)}@example.com`,
            },
          });
          
          customer = await customerRepo.save(customer);
          console.log(`   ✅ Created agent user: ${mobileNumber}`);
        }
        
        // Link customer to agency
        const existingMember = await agencyMemberRepo.findOne({
          where: { agencyId: savedAgency.id, customerId: customer.id },
        });
        
        if (!existingMember) {
          const member = agencyMemberRepo.create({
            agencyId: savedAgency.id,
            customerId: customer.id,
            isActive: true,
          });
          
          await agencyMemberRepo.save(member);
          console.log(`   ✅ Linked agent to agency`);
        }
        
        inserted++;
      } catch (error) {
        console.error(`❌ Error inserting agency: ${scraped.name}`, error);
        skipped++;
      }
    }
    
    console.log(`\n✅ Inserted ${inserted} agencies, skipped ${skipped}`);
    await DatabaseAppDataSource.destroy();
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

async function main() {
  // Allow limiting the number of agencies via command line argument
  const maxAgencies = process.argv[2] ? parseInt(process.argv[2], 10) : undefined;
  const limitText = maxAgencies ? ` (limited to first ${maxAgencies})` : '';
  console.log(`🚀 Starting bina.az agency scraper - will scrape ALL agencies${limitText}...\n`);
  
  const scrapedAgencies = await scrapeAgencies(maxAgencies);
  
  if (scrapedAgencies.length > 0) {
    console.log(`\n📥 Inserting agencies into database...\n`);
    await insertAgencies(scrapedAgencies);
  } else {
    console.log('❌ No agencies scraped');
  }
  
  console.log('\n✅ Done!');
  process.exit(0);
}

main();

