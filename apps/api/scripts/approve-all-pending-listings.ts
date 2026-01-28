import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, AppDataSource as DatabaseAppDataSource } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

async function approveAllPendingListings() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const listingRepo = AppDataSource.getRepository(Listing);

  // Find all pending listings
  const pendingListings = await listingRepo.find({
    where: { status: ListingStatus.PENDING },
  });

  console.log(`\n📋 Found ${pendingListings.length} pending listings\n`);

  if (pendingListings.length === 0) {
    console.log('✅ No pending listings to approve');
    await AppDataSource.destroy();
    return;
  }

  // Approve all pending listings
  let approved = 0;
  const now = new Date();
  
  for (const listing of pendingListings) {
    listing.status = ListingStatus.PUBLISHED;
    listing.publishedAt = new Date();
    
    // Set expiration date (30 days from now by default, or extend existing if it's in the future)
    if (!listing.expiresAt || listing.expiresAt < now) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days from now
      listing.expiresAt = expiresAt;
    }
    
    await listingRepo.save(listing);
    approved++;
    console.log(`   ✅ Approved: ${listing.title.substring(0, 40)}... (expires: ${listing.expiresAt.toISOString().split('T')[0]})`);
  }

  console.log(`\n✅ Approved ${approved} listings\n`);

  await AppDataSource.destroy();
  process.exit(0);
}

approveAllPendingListings().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});

