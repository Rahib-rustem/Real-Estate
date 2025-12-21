import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, AppDataSource as DatabaseAppDataSource } from '@apartments/database';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

async function removeAllListings() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const listingRepo = AppDataSource.getRepository(Listing);

  // Count before deletion
  const countBefore = await listingRepo.count();
  console.log(`\n📊 Found ${countBefore} listings to delete\n`);

  if (countBefore === 0) {
    console.log('✅ No listings to delete');
    await AppDataSource.destroy();
    return;
  }

  // Delete all listings
  await listingRepo.createQueryBuilder().delete().from(Listing).execute();

  const countAfter = await listingRepo.count();
  console.log(`✅ Deleted ${countBefore} listings`);
  console.log(`📊 Remaining listings: ${countAfter}\n`);

  await AppDataSource.destroy();
  process.exit(0);
}

removeAllListings().catch((error) => {
  console.error('Error:', error);
  process.exit(1);
});

