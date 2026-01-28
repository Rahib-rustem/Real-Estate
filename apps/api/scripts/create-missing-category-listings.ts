import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  Listing,
  Address,
  Customer,
  AppDataSource as DatabaseAppDataSource,
} from '@apartments/database';
import { ListingType, PropertyCategory, ListingStatus } from '@apartments/shared';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const AppDataSource = DatabaseAppDataSource;

const PER_CATEGORY = 5;

async function run() {
  if (!AppDataSource.isInitialized) await AppDataSource.initialize();
  const listingRepo = AppDataSource.getRepository(Listing);
  const addressRepo = AppDataSource.getRepository(Address);
  const customerRepo = AppDataSource.getRepository(Customer);

  const customers = await customerRepo.find({ take: 1 });
  let owner = customers[0] ?? null;
  if (!owner) {
    owner = customerRepo.create({
      mobileNumber: '994501234500',
      isVerified: true,
      userType: 'agent',
      profileData: { firstName: 'Test', lastName: 'User' },
    });
    owner = await customerRepo.save(owner);
    console.log('Created test customer for listings.');
  }

  const categories: Array<{
    name: string;
    propertyCategory: PropertyCategory;
    commercialType?: 'garage' | 'object';
    titlePrefix: string;
    priceRange: [number, number];
  }> = [
    { name: 'Torpaq', propertyCategory: PropertyCategory.LAND, titlePrefix: 'Torpaq sahəsi', priceRange: [5000, 50000] },
    { name: 'Qaraj', propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'garage', titlePrefix: 'Qaraj', priceRange: [15000, 80000] },
    { name: 'Obyekt', propertyCategory: PropertyCategory.COMMERCIAL, commercialType: 'object', titlePrefix: 'Obyekt', priceRange: [50000, 200000] },
  ];

  let created = 0;
  for (const cat of categories) {
    let existing = 0;
    if (cat.commercialType) {
      const r = await AppDataSource.query(
        `SELECT COUNT(*)::int AS c FROM listings WHERE property_category = $1 AND property_details->>'commercialType' = $2`,
        [cat.propertyCategory, cat.commercialType]
      );
      existing = r[0]?.c ?? 0;
    } else {
      existing = await listingRepo.count({ where: { propertyCategory: cat.propertyCategory } });
    }
    if (existing >= PER_CATEGORY) {
      console.log(`⏭️  ${cat.name}: already have ${existing}, skip.`);
      continue;
    }
    const toCreate = PER_CATEGORY - existing;
    console.log(`📂 Creating ${toCreate} pending listing(s) for ${cat.name}...`);
    for (let i = 0; i < toCreate; i++) {
      const [minP, maxP] = cat.priceRange;
      const price = Math.round(minP + Math.random() * (maxP - minP));
      const address = addressRepo.create({
        city: 'Bakı',
        district: ['Nəsimi', 'Yasamal', 'Nizami', 'Xətai', 'Sabunçu'][i % 5],
        street: 'Küçə',
      });
      const savedAddress = await addressRepo.save(address);
      const propertyDetails: any = {
        contactName: owner.profileData?.firstName + ' ' + owner.profileData?.lastName,
        contactPhone: owner.mobileNumber,
      };
      if (cat.propertyCategory === PropertyCategory.LAND) {
        propertyDetails.landAreaSot = 2 + Math.floor(Math.random() * 5);
      }
      if (cat.commercialType) propertyDetails.commercialType = cat.commercialType;

      const listing = listingRepo.create({
        ownerId: owner.id,
        title: `${cat.titlePrefix} №${Date.now().toString(36)}${i}`,
        description: `Test elan - ${cat.name}. Təstiq edəndən sonra promoted edilə bilər.`,
        price,
        listingType: ListingType.SALE,
        propertyCategory: cat.propertyCategory,
        ownerType: 'agent',
        addressId: savedAddress.id,
        propertyDetails,
        status: ListingStatus.PENDING,
      });
      await listingRepo.save(listing);
      created++;
      console.log(`   ✅ ${cat.name}: ${listing.title} – ${price} ₼`);
    }
  }

  console.log(`\n✅ Created ${created} pending listing(s) for Torpaq / Qaraj / Obyekt.`);
  console.log('   Next: npm run approve:listings  then  npm run create:promotions');
  await AppDataSource.destroy();
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
