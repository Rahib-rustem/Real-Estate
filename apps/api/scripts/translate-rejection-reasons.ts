import * as dotenv from 'dotenv';
import * as path from 'path';
import { Listing, AppDataSource } from '@apartments/database';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Translation map for common English rejection reasons
const translationMap: Record<string, string> = {
  'A similar listing with this phone number already exists. Please edit your existing listing or use promotions to boost it.':
    'Bu telefon nömrəsi ilə artıq oxşar elan var. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.',
  'These images have already been used in another listing. Please edit your existing listing or upload new images.':
    'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.',
  'You have already created a similar listing recently':
    'Siz artıq bu kimi elan yaratmısınız',
  'Duplicate listing detected':
    'Oxşar elan tapıldı',
  'This phone number has reached the maximum number of active listings':
    'Bu telefon nömrəsi aktiv elanların maksimum sayına çatıb',
  'Too many listings created in a short time. Please try again later.':
    'Qısa müddətdə çoxlu elan yaradılıb. Zəhmət olmasa sonra yenidən cəhd edin.',
  // Partial matches for messages that might have variations
  'A similar listing':
    'Bu telefon nömrəsi ilə artıq oxşar elan var. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.',
  'similar listing with this phone number':
    'Bu telefon nömrəsi ilə artıq oxşar elan var. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.',
};

async function translateRejectionReasons() {
  // Initialize database connection
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const listingRepository = AppDataSource.getRepository(Listing);

  console.log('🔄 Starting rejection reason translation...\n');

  // Find all listings with rejection reasons (using query builder for status enum)
  const rejectedListings = await listingRepository
    .createQueryBuilder('listing')
    .where("listing.status = 'rejected'")
    .andWhere('listing.rejection_reason IS NOT NULL')
    .getMany();

  console.log(`📊 Found ${rejectedListings.length} rejected listings\n`);

  let translatedCount = 0;
  let skippedCount = 0;

  for (const listing of rejectedListings) {
    if (!listing.rejectionReason) {
      skippedCount++;
      continue;
    }

    const reason = listing.rejectionReason;

    // Check if it's already in Azerbaijani (contains Azerbaijani characters)
    const hasAzerbaijaniChars = /[əğıöüşç]/i.test(reason);
    if (hasAzerbaijaniChars) {
      skippedCount++;
      continue;
    }

    // Check if it matches any English message in our translation map
    let translatedReason = reason;
    
    // First try exact match
    if (translationMap[reason]) {
      translatedReason = translationMap[reason];
    } else {
      // Then try partial matches (check if reason contains any English key)
      for (const [english, azerbaijani] of Object.entries(translationMap)) {
        if (reason.includes(english)) {
          translatedReason = azerbaijani;
          break;
        }
      }
    }

    // If translation found and different, update
    if (translatedReason !== reason) {
      listing.rejectionReason = translatedReason;
      await listingRepository.save(listing);
      console.log(`✅ Translated listing ${listing.id}:`);
      console.log(`   EN: ${reason.substring(0, 80)}...`);
      console.log(`   AZ: ${translatedReason.substring(0, 80)}...`);
      translatedCount++;
    } else {
      skippedCount++;
    }
  }

  console.log(`\n✅ Translation complete!`);
  console.log(`   Translated: ${translatedCount}`);
  console.log(`   Skipped: ${skippedCount}`);
  console.log(`   Total: ${rejectedListings.length}`);

  await AppDataSource.destroy();
}

translateRejectionReasons().catch(console.error);

