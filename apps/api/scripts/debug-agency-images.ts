import * as dotenv from 'dotenv';
import * as path from 'path';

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

async function debugAgencyImages() {
  await loadDependencies();
  
  const puppeteerLib = puppeteerModule.default || puppeteerModule;
  const browser = await puppeteerLib.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  // Test with a few agency URLs
  const testUrls = [
    'https://bina.az/agentlikler/deluxe-apartment',
    'https://bina.az/agentlikler/erahouse',
    'https://bina.az/agentlikler/house-club',
  ];
  
  const cheerioLib = cheerioModule.default || cheerioModule;
  
  for (const url of testUrls) {
    console.log(`\n🔍 Testing: ${url}\n`);
    
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for images to load
      
      const content = await page.content();
      const $ = cheerioLib.load(content);
      
      // Find all images
      const allImages = $('img');
      console.log(`📸 Found ${allImages.length} total images on page`);
      
      // List all images with their attributes
      console.log('\n📋 All images:');
      allImages.each((i: number, el: any) => {
        if (i < 20) { // Limit to first 20
          const $img = $(el);
          const src = $img.attr('src') || $img.attr('data-src') || $img.attr('data-lazy-src') || 'NO SRC';
          const alt = $img.attr('alt') || '';
          const classAttr = $img.attr('class') || '';
          const width = $img.attr('width') || '';
          const height = $img.attr('height') || '';
          console.log(`  ${i + 1}. ${src.substring(0, 80)}`);
          console.log(`     Alt: ${alt.substring(0, 50)} | Class: ${classAttr.substring(0, 50)} | Size: ${width}x${height}`);
        }
      });
      
      // Try to find logo
      console.log('\n🔍 Looking for logo:');
      const logoSelectors = [
        '[class*="logo"] img',
        'img[alt*="logo"]',
        '[class*="company"] img',
        '[class*="brand"] img',
      ];
      
      for (const selector of logoSelectors) {
        const found = $(selector).first();
        if (found.length > 0) {
          const src = found.attr('src') || found.attr('data-src') || found.attr('data-lazy-src');
          console.log(`  ✅ Found with "${selector}": ${src}`);
        }
      }
      
      // Try to find banner
      console.log('\n🔍 Looking for banner:');
      const bannerSelectors = [
        '[class*="banner"] img',
        '[class*="cover"] img',
        '[class*="header"] img',
        '[class*="hero"] img',
        '[class*="background"] img',
      ];
      
      for (const selector of bannerSelectors) {
        const found = $(selector).first();
        if (found.length > 0) {
          const src = found.attr('src') || found.attr('data-src') || found.attr('data-lazy-src');
          console.log(`  ✅ Found with "${selector}": ${src}`);
        }
      }
      
      // Check for background images in CSS
      console.log('\n🔍 Looking for background images in styles:');
      const elementsWithBg = $('[style*="background"]');
      elementsWithBg.each((i: number, el: any) => {
        if (i < 5) {
          const $el = $(el);
          const style = $el.attr('style') || '';
          const bgMatch = style.match(/url\(['"]?([^'")]+)['"]?\)/);
          if (bgMatch) {
            console.log(`  ✅ Background image: ${bgMatch[1]}`);
            console.log(`     Element: ${el.tagName} | Class: ${$el.attr('class') || 'none'}`);
          }
        }
      });
      
    } catch (error: any) {
      console.error(`❌ Error testing ${url}:`, error.message);
    }
  }
  
  await browser.close();
}

debugAgencyImages().catch(console.error);

