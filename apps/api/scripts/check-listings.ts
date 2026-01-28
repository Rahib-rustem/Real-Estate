import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Promotion, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingStatus, PromotionType, PromotionStatus } from '@apartments/shared';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

async function checkListings() {
  try {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
    console.log('✅ Database connected\n');

    const listingRepo = AppDataSource.getRepository(Listing);
    const promotionRepo = AppDataSource.getRepository(Promotion);

    // Get all listings grouped by status
    const allListings = await listingRepo.find({
      relations: ['promotions'],
    });

    const byStatus = {
      PUBLISHED: allListings.filter(l => l.status === ListingStatus.PUBLISHED),
      PENDING: allListings.filter(l => l.status === ListingStatus.PENDING),
      REJECTED: allListings.filter(l => l.status === ListingStatus.REJECTED),
      DRAFT: allListings.filter(l => l.status === ListingStatus.DRAFT),
    };

    console.log('📊 Listings by Status:');
    console.log(`   PUBLISHED: ${byStatus.PUBLISHED.length}`);
    console.log(`   PENDING: ${byStatus.PENDING.length}`);
    console.log(`   REJECTED: ${byStatus.REJECTED.length}`);
    console.log(`   DRAFT: ${byStatus.DRAFT.length}`);
    console.log(`   TOTAL: ${allListings.length}\n`);

    // Get all active promotions
    const activePromotions = await promotionRepo.find({
      where: { status: PromotionStatus.ACTIVE },
    });

    const now = new Date();
    const validPromotions = activePromotions.filter(p => 
      p.startAt < now && p.endAt > now
    );

    console.log('🌟 Promotions:');
    console.log(`   Active promotions: ${validPromotions.length}`);
    
    const byType = {
      VIP: validPromotions.filter(p => p.type === PromotionType.TOP_PLACEMENT).length,
      Premium: validPromotions.filter(p => p.type === PromotionType.FEATURED).length,
      Highlight: validPromotions.filter(p => p.type === PromotionType.HIGHLIGHT).length,
    };
    
    console.log(`   VIP (TOP_PLACEMENT): ${byType.VIP}`);
    console.log(`   Premium (FEATURED): ${byType.Premium}`);
    console.log(`   Highlight: ${byType.Highlight}\n`);

    // Check which published listings have promotions
    const publishedListings = byStatus.PUBLISHED;
    const promotedListingIds = new Set(validPromotions.map(p => p.listingId));
    
    const promotedListings = publishedListings.filter(l => promotedListingIds.has(l.id));
    const regularListings = publishedListings.filter(l => !promotedListingIds.has(l.id));

    console.log('📋 Published Listings Breakdown:');
    console.log(`   Promoted listings: ${promotedListings.length}`);
    console.log(`   Regular listings: ${regularListings.length}`);
    console.log(`   Total published: ${publishedListings.length}\n`);

    // Show category breakdown
    console.log('🏠 Listings by Category:');
    const byCategory: Record<string, number> = {};
    publishedListings.forEach(l => {
      const category = l.propertyCategory || 'null';
      const commercialType = l.propertyDetails?.commercialType;
      let key = category;
      
      if (category === 'commercial' && commercialType) {
        key = `${category}_${commercialType}`;
      }
      
      byCategory[key] = (byCategory[key] || 0) + 1;
    });
    
    Object.entries(byCategory).forEach(([cat, count]) => {
      console.log(`   ${cat}: ${count}`);
    });

    // Show some sample listings
    if (regularListings.length > 0) {
      console.log(`\n📝 Sample Regular Listings (first 5):`);
      regularListings.slice(0, 5).forEach((l, i) => {
        console.log(`   ${i + 1}. ${l.title.substring(0, 50)}... (${l.status})`);
      });
    } else {
      console.log(`\n⚠️  No regular listings found! All published listings are promoted.`);
    }

    if (byStatus.PENDING.length > 0) {
      console.log(`\n⏳ PENDING Listings (first 5):`);
      byStatus.PENDING.slice(0, 5).forEach((l, i) => {
        console.log(`   ${i + 1}. ${l.title.substring(0, 50)}...`);
      });
      console.log(`\n💡 You need to approve these listings to make them PUBLISHED.`);
      console.log(`   Run: npm run approve:listings`);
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

checkListings();
