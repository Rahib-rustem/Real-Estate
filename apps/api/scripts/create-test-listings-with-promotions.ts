import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  Listing,
  Address,
  Customer,
  Media,
  Promotion,
  TransactionEntity,
  AppDataSource as DatabaseAppDataSource,
} from '@apartments/database';
import {
  ListingType,
  PropertyCategory,
  ListingStatus,
  MediaType,
  PromotionType,
  PromotionStatus,
  TransactionType,
  TransactionStatus,
} from '@apartments/shared';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const AppDataSource = DatabaseAppDataSource;

// Azerbaijani names for users
const AZERBAIJANI_NAMES = [
  'Namiq', 'Kamil', 'Tural', 'Akif', 'Rəşad', 'Elçin', 'Ruslan', 'Vüsal',
  'Orxan', 'Elnur', 'Ramin', 'Fuad', 'Rəşid', 'Samir', 'Nigar', 'Leyla',
  'Aygün', 'Gülnar', 'Sevinc', 'Nərgiz', 'Ülviyyə', 'Aysel', 'Günel', 'Lala'
];

function generateUniqueMobileNumber(existingNumbers: Set<string>): string {
  let mobile: string;
  do {
    const prefixes = ['99450', '99451', '99455', '99470', '99477', '99499'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const number = Math.floor(1000000 + Math.random() * 9000000).toString();
    mobile = prefix + number;
  } while (existingNumbers.has(mobile));
  existingNumbers.add(mobile);
  return mobile;
}

interface TestListingResult {
  listingId: string;
  title: string;
  status: ListingStatus;
  promotionType?: PromotionType;
  transactionId?: string;
  hasVideo: boolean;
  propertyCategory: PropertyCategory;
}

// Create verified test users
async function createTestUsers(count: number = 3): Promise<Customer[]> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  const customerRepo = AppDataSource.getRepository(Customer);

  const existingNumbers = new Set<string>();
  const existingCustomers = await customerRepo.find({ select: ['mobileNumber'] });
  existingCustomers.forEach(c => existingNumbers.add(c.mobileNumber));

  const users: Customer[] = [];

  for (let i = 0; i < count; i++) {
    const firstName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const lastName = AZERBAIJANI_NAMES[Math.floor(Math.random() * AZERBAIJANI_NAMES.length)];
    const mobileNumber = generateUniqueMobileNumber(existingNumbers);
    const userType = i % 2 === 0 ? 'owner' : 'agent';

    const customer = customerRepo.create({
      mobileNumber,
      isVerified: true, // VERIFIED users for testing
      userType: userType,
      profileData: {
        firstName,
        lastName,
      },
    });

    const savedCustomer = await customerRepo.save(customer);
    const userTypeLabel = userType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)';
    console.log(`✅ Created VERIFIED ${userTypeLabel}: ${firstName} ${lastName} (${mobileNumber})`);
    users.push(savedCustomer);
  }

  return users;
}

// Create a test listing with optional video
async function createTestListing(
  user: Customer,
  index: number,
  options: {
    propertyCategory: PropertyCategory;
    listingType: ListingType;
    hasVideo?: boolean;
    title?: string;
  }
): Promise<Listing> {
  const listingRepo = AppDataSource.getRepository(Listing);
  const addressRepo = AppDataSource.getRepository(Address);
  const mediaRepo = AppDataSource.getRepository(Media);

  const { propertyCategory, listingType, hasVideo = false, title } = options;

  // Create address
  const districts = ['Nəsimi', 'Yasamal', 'Nərimanov', 'Səbail', 'Binəqədi', 'Suraxanı'];
  const district = districts[Math.floor(Math.random() * districts.length)];

  const address = addressRepo.create({
    city: 'Bakı',
    district: district,
    street: `${district} küçəsi`,
  });
  const savedAddress = await addressRepo.save(address);

  // Create property details
  const propertyDetails: any = {
    contactName: `${user.profileData?.firstName || ''} ${user.profileData?.lastName || ''}`.trim(),
    contactPhone: user.mobileNumber,
  };

  if (propertyCategory === PropertyCategory.APARTMENTS || propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
    propertyDetails.roomCount = Math.floor(Math.random() * 3) + 1; // 1-3 rooms
    propertyDetails.area = Math.floor(Math.random() * 50) + 40; // 40-90 m²
    propertyDetails.floor = Math.floor(Math.random() * 10) + 1; // 1-10
    propertyDetails.totalFloors = Math.floor(Math.random() * 5) + 10; // 10-15
  } else if (propertyCategory === PropertyCategory.HOUSES) {
    propertyDetails.roomCount = Math.floor(Math.random() * 3) + 3; // 3-5 rooms
    propertyDetails.area = Math.floor(Math.random() * 100) + 100; // 100-200 m²
  } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
    propertyDetails.area = Math.floor(Math.random() * 100) + 50; // 50-150 m²
    propertyDetails.commercialType = ['office', 'garage', 'object'][Math.floor(Math.random() * 3)];
  } else if (propertyCategory === PropertyCategory.LAND) {
    propertyDetails.landAreaSot = Math.floor(Math.random() * 10) + 3; // 3-13 sot
  }

  if (listingType === ListingType.RENT) {
    propertyDetails.rentalType = Math.random() > 0.5 ? 'long_term' : 'daily';
  }

  // Generate title
  const listingTitle = title || (() => {
    const categoryNames: Record<PropertyCategory, string> = {
      [PropertyCategory.APARTMENTS]: 'Mənzil',
      [PropertyCategory.HOUSES]: 'Ev',
      [PropertyCategory.NEW_CONSTRUCTION]: 'Yeni tikili',
      [PropertyCategory.COMMERCIAL]: 'Kommersiya obyekti',
      [PropertyCategory.LAND]: 'Torpaq sahəsi',
      [PropertyCategory.ALL]: 'Elan',
    };
    return `${categoryNames[propertyCategory]} - ${district} rayonu - Test #${index + 1}`;
  })();

  // Generate price
  let price = 0;
  if (listingType === ListingType.SALE) {
    if (propertyCategory === PropertyCategory.APARTMENTS || propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
      price = Math.floor(Math.random() * 50000) + 50000; // 50k-100k AZN
    } else if (propertyCategory === PropertyCategory.HOUSES) {
      price = Math.floor(Math.random() * 200000) + 100000; // 100k-300k AZN
    } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
      price = Math.floor(Math.random() * 200000) + 50000; // 50k-250k AZN
    } else if (propertyCategory === PropertyCategory.LAND) {
      price = Math.floor(Math.random() * 50000) + 10000; // 10k-60k AZN
    }
  } else {
    // RENT
    if (propertyCategory === PropertyCategory.APARTMENTS || propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
      price = Math.floor(Math.random() * 500) + 300; // 300-800 AZN/month
    } else if (propertyCategory === PropertyCategory.HOUSES) {
      price = Math.floor(Math.random() * 1000) + 500; // 500-1500 AZN/month
    } else if (propertyCategory === PropertyCategory.COMMERCIAL) {
      price = Math.floor(Math.random() * 2000) + 500; // 500-2500 AZN/month
    } else if (propertyCategory === PropertyCategory.LAND) {
      price = Math.floor(Math.random() * 500) + 200; // 200-700 AZN/month
    }
  }

  // Create listing with PUBLISHED status (for testing)
  const listing = listingRepo.create({
    ownerId: user.id,
    title: listingTitle,
    description: `${listingTitle}. ${listingType === ListingType.SALE ? 'Satış üçün' : 'Kirayə üçün'}. ${district} rayonunda yerləşir. Test elanı.`,
    price: price,
    listingType: listingType,
    propertyCategory: propertyCategory,
    ownerType: user.userType,
    addressId: savedAddress.id,
    propertyDetails: propertyDetails,
    status: ListingStatus.PUBLISHED, // Directly PUBLISHED for testing
    publishedAt: new Date(),
  });

  const savedListing = await listingRepo.save(listing);

  // Add images
  const imageUrls = [
    'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800',
    'https://images.unsplash.com/photo-1568605117035-88d9533a94f0?w=800',
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800',
  ];

  for (let i = 0; i < Math.min(3, imageUrls.length); i++) {
    const media = mediaRepo.create({
      listingId: savedListing.id,
      type: MediaType.IMAGE,
      url: imageUrls[i],
      isPrimary: i === 0,
    });
    await mediaRepo.save(media);
  }

  // Add video if requested
  if (hasVideo) {
    const videoMedia = mediaRepo.create({
      listingId: savedListing.id,
      type: MediaType.VIDEO,
      url: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4', // Sample video URL
      isPrimary: false,
      meta: {
        duration: 60,
        mimeType: 'video/mp4',
      },
    });
    await mediaRepo.save(videoMedia);
  }

  return savedListing;
}

// Create transaction for promotion
async function createPromotionTransaction(
  userId: string,
  listingId: string,
  promotionType: PromotionType,
  amount: number
): Promise<TransactionEntity> {
  const transactionRepo = AppDataSource.getRepository(TransactionEntity);

  const transaction = transactionRepo.create({
    userId,
    listingId,
    type: TransactionType.PROMOTION_PURCHASE,
    amount: amount,
    currency: 'AZN',
    status: TransactionStatus.COMPLETED, // Completed for testing
    paymentProvider: 'test',
    paymentIntentId: `test_payment_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    completedAt: new Date(),
  });

  return await transactionRepo.save(transaction);
}

// Create promotion
async function createPromotion(
  listingId: string,
  promotionType: PromotionType,
  transactionId: string,
  durationDays: number = 7
): Promise<Promotion> {
  const promotionRepo = AppDataSource.getRepository(Promotion);

  const startAt = new Date();
  const endAt = new Date();
  endAt.setDate(endAt.getDate() + durationDays);

  const promotion = promotionRepo.create({
    listingId,
    type: promotionType,
    startAt,
    endAt,
    status: PromotionStatus.ACTIVE,
    paymentRef: transactionId,
    meta: {
      budget: 0,
      impressions: 0,
      clicks: 0,
    },
  });

  return await promotionRepo.save(promotion);
}

async function main() {
  try {
    console.log('🚀 Starting comprehensive test listings creation with promotions...\n');

    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }

    // Create verified test users
    console.log('👥 Creating verified test users...\n');
    const users = await createTestUsers(3);
    console.log(`✅ Created ${users.length} verified users\n`);

    const results: TestListingResult[] = [];

    // Define promotion prices (in AZN)
    const promotionPrices: Record<PromotionType, number> = {
      [PromotionType.HIGHLIGHT]: 5,
      [PromotionType.FEATURED]: 15,
      [PromotionType.TOP_PLACEMENT]: 30,
    };

    // Create test listings with different configurations
    console.log('📋 Creating test listings...\n');

    const testConfigs = [
      // Regular listings (no promotion)
      { category: PropertyCategory.APARTMENTS, type: ListingType.SALE, hasVideo: false, promotion: null },
      { category: PropertyCategory.APARTMENTS, type: ListingType.RENT, hasVideo: false, promotion: null },
      { category: PropertyCategory.HOUSES, type: ListingType.SALE, hasVideo: false, promotion: null },
      { category: PropertyCategory.NEW_CONSTRUCTION, type: ListingType.SALE, hasVideo: false, promotion: null },
      { category: PropertyCategory.COMMERCIAL, type: ListingType.SALE, hasVideo: false, promotion: null },
      { category: PropertyCategory.LAND, type: ListingType.SALE, hasVideo: false, promotion: null },

      // Listings with video (no promotion)
      { category: PropertyCategory.APARTMENTS, type: ListingType.SALE, hasVideo: true, promotion: null },
      { category: PropertyCategory.HOUSES, type: ListingType.SALE, hasVideo: true, promotion: null },

      // Promoted listings - HIGHLIGHT
      { category: PropertyCategory.APARTMENTS, type: ListingType.SALE, hasVideo: false, promotion: PromotionType.HIGHLIGHT },
      { category: PropertyCategory.APARTMENTS, type: ListingType.RENT, hasVideo: true, promotion: PromotionType.HIGHLIGHT },
      { category: PropertyCategory.HOUSES, type: ListingType.SALE, hasVideo: false, promotion: PromotionType.HIGHLIGHT },

      // Promoted listings - FEATURED
      { category: PropertyCategory.APARTMENTS, type: ListingType.SALE, hasVideo: true, promotion: PromotionType.FEATURED },
      { category: PropertyCategory.NEW_CONSTRUCTION, type: ListingType.SALE, hasVideo: false, promotion: PromotionType.FEATURED },
      { category: PropertyCategory.COMMERCIAL, type: ListingType.SALE, hasVideo: false, promotion: PromotionType.FEATURED },

      // Promoted listings - TOP_PLACEMENT
      { category: PropertyCategory.APARTMENTS, type: ListingType.SALE, hasVideo: true, promotion: PromotionType.TOP_PLACEMENT },
      { category: PropertyCategory.HOUSES, type: ListingType.SALE, hasVideo: false, promotion: PromotionType.TOP_PLACEMENT },
    ];

    for (let i = 0; i < testConfigs.length; i++) {
      const config = testConfigs[i];
      const user = users[i % users.length];

      console.log(`\n📝 Creating listing ${i + 1}/${testConfigs.length}:`);
      console.log(`   Category: ${config.category}`);
      console.log(`   Type: ${config.type}`);
      console.log(`   Has Video: ${config.hasVideo ? 'Yes' : 'No'}`);
      console.log(`   Promotion: ${config.promotion || 'None'}`);

      // Create listing
      const listing = await createTestListing(user, i, {
        propertyCategory: config.category,
        listingType: config.type,
        hasVideo: config.hasVideo,
      });

      let transactionId: string | undefined;
      let promotion: Promotion | undefined;

      // Create promotion and transaction if needed
      if (config.promotion) {
        const amount = promotionPrices[config.promotion];
        console.log(`   💰 Creating transaction for ${config.promotion} promotion (${amount} AZN)...`);

        const transaction = await createPromotionTransaction(
          user.id,
          listing.id,
          config.promotion,
          amount
        );
        transactionId = transaction.id;

        console.log(`   ✅ Transaction created: ${transactionId}`);
        console.log(`   📊 Transaction details:`);
        console.log(`      - ID: ${transaction.id}`);
        console.log(`      - Amount: ${transaction.amount} ${transaction.currency}`);
        console.log(`      - Status: ${transaction.status}`);
        console.log(`      - Payment Intent ID: ${transaction.paymentIntentId}`);

        console.log(`   🎯 Creating ${config.promotion} promotion...`);
        promotion = await createPromotion(
          listing.id,
          config.promotion,
          transactionId,
          7 // 7 days
        );
        console.log(`   ✅ Promotion created: ${promotion.id}`);
        console.log(`   📅 Promotion period: ${promotion.startAt.toISOString()} to ${promotion.endAt.toISOString()}`);
      }

      results.push({
        listingId: listing.id,
        title: listing.title,
        status: listing.status,
        promotionType: config.promotion || undefined,
        transactionId,
        hasVideo: config.hasVideo,
        propertyCategory: config.category,
      });

      console.log(`   ✅ Listing created: ${listing.id}`);
    }

    // Print summary
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 TEST LISTINGS SUMMARY');
    console.log('='.repeat(80));
    console.log(`\n✅ Total listings created: ${results.length}`);
    console.log(`✅ Total with promotions: ${results.filter(r => r.promotionType).length}`);
    console.log(`✅ Total with video: ${results.filter(r => r.hasVideo).length}`);
    console.log(`✅ Total transactions: ${results.filter(r => r.transactionId).length}\n`);

    console.log('\n📋 DETAILED LISTING INFORMATION:\n');
    results.forEach((result, index) => {
      console.log(`${index + 1}. ${result.title}`);
      console.log(`   Listing ID: ${result.listingId}`);
      console.log(`   Status: ${result.status}`);
      console.log(`   Category: ${result.propertyCategory}`);
      console.log(`   Has Video: ${result.hasVideo ? 'Yes' : 'No'}`);
      if (result.promotionType) {
        console.log(`   🎯 Promotion Type: ${result.promotionType}`);
        console.log(`   💰 Transaction ID: ${result.transactionId}`);
      } else {
        console.log(`   Promotion: None`);
      }
      console.log('');
    });

    console.log('\n💰 TRANSACTION DETAILS:\n');
    const transactions = results.filter(r => r.transactionId);
    if (transactions.length > 0) {
      transactions.forEach((result, index) => {
        console.log(`${index + 1}. Transaction for ${result.promotionType} promotion`);
        console.log(`   Transaction ID: ${result.transactionId}`);
        console.log(`   Listing ID: ${result.listingId}`);
        console.log(`   Listing Title: ${result.title}`);
        console.log('');
      });
    } else {
      console.log('No transactions created.');
    }

    console.log('\n🎯 PROMOTED LISTINGS IN PUBLIC APP:');
    console.log('   Promoted listings should appear:');
    console.log('   - HIGHLIGHT: With highlighted border/badge');
    console.log('   - FEATURED: In featured section');
    console.log('   - TOP_PLACEMENT: At the top of search results');
    console.log('\n   All listings are PUBLISHED and ready to view in the public app.\n');

    console.log('✅ Done! All test listings created successfully.\n');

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

main();
