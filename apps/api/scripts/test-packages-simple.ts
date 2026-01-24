import { AppDataSource } from '@apartments/database';

async function test() {
  await AppDataSource.initialize();
  const packages = await AppDataSource.query(
    'SELECT type, tier, name, name_az, price, service_balance, listing_balance, discount_percent FROM packages ORDER BY type, tier'
  );
  
  console.log('✅ Found', packages.length, 'packages\n');
  
  packages.forEach((p: any) => {
    const listingInfo = p.listing_balance ? `, ${p.listing_balance} listings` : '';
    console.log(`  - ${p.type} ${p.tier}: ${p.name_az}`);
    console.log(`    Price: ${p.price} AZN, Balance: ${p.service_balance} AZN${listingInfo}, Discount: ${p.discount_percent}%`);
  });
  
  await AppDataSource.destroy();
}

test().catch(console.error);
