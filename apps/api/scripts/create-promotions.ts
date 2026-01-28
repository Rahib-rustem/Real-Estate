import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Promotion, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { PromotionType, PromotionStatus, ListingStatus, PropertyCategory } from '@apartments/shared';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

/** Category key for grouping: Mənzil (apartments/new_construction), Həyət evi, Ofis, Qaraj, Obyekt, Torpaq */
function getCategoryKey(listing: Listing): string {
  const cat = listing.propertyCategory;
  if (cat === PropertyCategory.COMMERCIAL) {
    const ct = listing.propertyDetails?.commercialType;
    if (ct === 'office') return 'commercial_office';
    if (ct === 'garage') return 'commercial_garage';
    if (ct === 'object') return 'commercial_object';
    return 'commercial';
  }
  if (cat === PropertyCategory.APARTMENTS) return 'apartments';   // Köhnə tikili
  if (cat === PropertyCategory.NEW_CONSTRUCTION) return 'new_construction'; // Yeni tikili
  if (cat === PropertyCategory.HOUSES) return 'houses';
  if (cat === PropertyCategory.LAND) return 'land';
  return 'other';
}

const CATEGORY_LABELS: Record<string, string> = {
  apartments: 'Köhnə tikili (Mənzil)',
  new_construction: 'Yeni tikili',
  houses: 'Həyət evi/Bağ evi',
  land: 'Torpaq',
  commercial_office: 'Ofis',
  commercial_garage: 'Qaraj',
  commercial_object: 'Obyekt',
  commercial: 'Kommersiya',
  other: 'Digər',
};

/** All categories we want to show and try to promote (order for display) */
const ALL_CATEGORY_KEYS = [
  'apartments',
  'new_construction',
  'houses',
  'commercial_office',
  'commercial_garage',
  'commercial_object',
  'land',
  'commercial',
  'other',
];

/**
 * Create promotions spread across all categories
 * - 10 VIP (TOP_PLACEMENT)
 * - 10 Premium (FEATURED)
 * - 10 Highlight (HIGHLIGHT)
 * - ~3–4 promoted listings per category where possible
 */
async function createPromotions() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    console.log('✅ Database connected');

    const listingRepo = AppDataSource.getRepository(Listing);
    const promotionRepo = AppDataSource.getRepository(Promotion);

    // Get all published listings (need propertyDetails for commercialType)
    const allListings = await listingRepo.find({
      where: { status: ListingStatus.PUBLISHED },
      order: { publishedAt: 'DESC' },
    });

    if (allListings.length === 0) {
      console.log('❌ No published listings found. Please scrape listings first.');
      await AppDataSource.destroy();
      process.exit(1);
    }

    console.log(`📋 Found ${allListings.length} published listings\n`);

    const existingPromotions = await promotionRepo.find();
    const listingsWithPromotions = new Set(existingPromotions.map(p => p.listingId));

    const availableListings = allListings.filter(l => !listingsWithPromotions.has(l.id));

    console.log(`📊 Promotion status:`);
    console.log(`   - Total listings: ${allListings.length}`);
    console.log(`   - Listings with existing promotions: ${listingsWithPromotions.size}`);
    console.log(`   - Available for new promotions: ${availableListings.length}\n`);

    // Group available listings by category key
    const byCategory = new Map<string, Listing[]>();
    for (const listing of availableListings) {
      const key = getCategoryKey(listing);
      if (!byCategory.has(key)) byCategory.set(key, []);
      byCategory.get(key)!.push(listing);
    }

    console.log('📂 Listings by category (available for promotion):');
    const categoriesWithZero: string[] = [];
    for (const key of ALL_CATEGORY_KEYS) {
      const list = byCategory.get(key) || [];
      const label = CATEGORY_LABELS[key] || key;
      console.log(`   - ${label}: ${list.length}`);
      if (list.length === 0) {
        categoriesWithZero.push(label);
      }
    }
    if (categoriesWithZero.length > 0) {
      console.log('');
      console.log(`⚠️  No published listings in: ${categoriesWithZero.join(', ')}`);
      console.log('   To get promotions in these categories, scrape/create listings for them,');
      console.log('   run approve:listings, then run create:promotions again.');
    }
    console.log('');

    // Build a round-robin list: one listing per category per round, so each category gets ~3–4
    const categoryKeys = Array.from(byCategory.keys()).sort();
    const maxPerCategory = 4;
    const selectedListings: Listing[] = [];
    const usedIds = new Set<string>();

    for (let round = 0; round < maxPerCategory; round++) {
      for (const key of categoryKeys) {
        const list = byCategory.get(key)!;
        const candidate = list.find(l => !usedIds.has(l.id));
        if (candidate) {
          selectedListings.push(candidate);
          usedIds.add(candidate.id);
        }
      }
    }

    // Assign promotion types in order: VIP, Premium, Highlight, repeat (10 of each)
    const promotionTypes = [PromotionType.TOP_PLACEMENT, PromotionType.FEATURED, PromotionType.HIGHLIGHT] as const;
    const typeCounts = { [PromotionType.TOP_PLACEMENT]: 0, [PromotionType.FEATURED]: 0, [PromotionType.HIGHLIGHT]: 0 };
    const targetPerType = 10;
    const now = new Date();
    const promotions: Promotion[] = [];
    let typeIndex = 0;

    const typeLabels = {
      [PromotionType.TOP_PLACEMENT]: 'VIP (TOP_PLACEMENT)',
      [PromotionType.FEATURED]: 'Premium (FEATURED)',
      [PromotionType.HIGHLIGHT]: 'Highlight',
    };

    for (const listing of selectedListings) {
      if (typeCounts[PromotionType.TOP_PLACEMENT] >= targetPerType &&
          typeCounts[PromotionType.FEATURED] >= targetPerType &&
          typeCounts[PromotionType.HIGHLIGHT] >= targetPerType) {
        break;
      }
      // Pick next type that still needs more
      while (typeCounts[promotionTypes[typeIndex]] >= targetPerType) {
        typeIndex = (typeIndex + 1) % 3;
      }
      const type = promotionTypes[typeIndex];
      typeCounts[type]++;
      typeIndex = (typeIndex + 1) % 3;

      const endAt = new Date(now);
      endAt.setDate(endAt.getDate() + 30);

      const promotion = promotionRepo.create({
        listingId: listing.id,
        type,
        status: PromotionStatus.ACTIVE,
        startAt: new Date(now),
        endAt,
      });
      promotions.push(promotion);

      const catKey = getCategoryKey(listing);
      console.log(`   ✅ ${typeLabels[type]}: ${CATEGORY_LABELS[catKey] || catKey} – ${listing.title.substring(0, 36)}...`);
    }

    console.log(`\n💾 Saving ${promotions.length} promotions...`);
    await promotionRepo.save(promotions);

    console.log(`\n✅ Created ${promotions.length} promotions (spread across categories):`);
    console.log(`   - ${typeCounts[PromotionType.TOP_PLACEMENT]} VIP (TOP_PLACEMENT)`);
    console.log(`   - ${typeCounts[PromotionType.FEATURED]} Premium (FEATURED)`);
    console.log(`   - ${typeCounts[PromotionType.HIGHLIGHT]} Highlight`);
    console.log(`\n📊 All promotions are active for 30 days from now.`);

    const categoriesWithNoPromos = ALL_CATEGORY_KEYS.filter(
      (key) => !byCategory.has(key) || byCategory.get(key)!.length === 0
    ).map((key) => CATEGORY_LABELS[key] || key);
    if (categoriesWithNoPromos.length > 0) {
      console.log(`\n📌 No promotions in: ${categoriesWithNoPromos.join(', ')} (no published listings in these categories).`);
    }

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

createPromotions();
