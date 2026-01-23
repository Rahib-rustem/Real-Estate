import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, Customer, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

// Simple expiration date calculation (30 days default)
function calculateExpirationDate(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days from now
  return expiresAt;
}

async function fixApprovedListingsExpiration() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const listingRepo = AppDataSource.getRepository(Listing);
  const customerRepo = AppDataSource.getRepository(Customer);

  // Find all published listings that either:
  // 1. Have no expiresAt (NULL)
  // 2. Have expiresAt in the past
  const now = new Date();
  const publishedListings = await listingRepo.find({
    where: { status: ListingStatus.PUBLISHED },
  });

  console.log(`\n📋 Found ${publishedListings.length} published listings\n`);

  if (publishedListings.length === 0) {
    console.log('✅ No published listings to fix');
    await AppDataSource.destroy();
    return;
  }

  let fixed = 0;
  let skipped = 0;

  for (const listing of publishedListings) {
    const needsFix = !listing.expiresAt || listing.expiresAt < now;

    if (needsFix) {
      // Calculate new expiration date
      const newExpiresAt = calculateExpirationDate();
      
      listing.expiresAt = newExpiresAt;
      await listingRepo.save(listing);
      
      fixed++;
      console.log(`   ✅ Fixed: ${listing.title.substring(0, 50)}...`);
      console.log(`      Old expiresAt: ${listing.expiresAt ? listing.expiresAt.toISOString() : 'NULL'}`);
      console.log(`      New expiresAt: ${newExpiresAt.toISOString()}`);
    } else {
      skipped++;
      console.log(`   ⏭️  OK: ${listing.title.substring(0, 50)}... (expiresAt: ${listing.expiresAt.toISOString()})`);
    }
  }

  console.log(`\n✅ Fixed ${fixed} listings, skipped ${skipped} listings\n`);

  await AppDataSource.destroy();
  process.exit(0);
}

fixApprovedListingsExpiration().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});
