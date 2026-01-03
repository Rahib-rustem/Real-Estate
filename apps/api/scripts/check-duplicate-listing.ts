import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ListingsService } from '../src/listings/listings.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';

async function checkDuplicateListing() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const listingsService = app.get(ListingsService);
  const listingsRepository = app.get('ListingRepository') as Repository<Listing>;

  // The user's phone number
  const phoneNumber = '994556023437';
  const normalizedPhone = phoneNumber.replace(/\D/g, '');

  console.log(`🔍 Checking for listings with phone: ${normalizedPhone}\n`);

  // Check existing listing
  const existingListingId = '8ffddec8-d531-4062-9eac-e321105bcc30';
  const existingListing = await listingsRepository.findOne({
    where: { id: existingListingId },
    relations: ['address'],
  });

  if (existingListing) {
    console.log('📋 Existing Listing Details:');
    console.log(`   ID: ${existingListing.id}`);
    console.log(`   Status: ${existingListing.status}`);
    console.log(`   Title: ${existingListing.title}`);
    console.log(`   Phone in propertyDetails: ${(existingListing.propertyDetails as any)?.contactPhone}`);
    console.log(`   Room Count: ${(existingListing.propertyDetails as any)?.roomCount}`);
    console.log(`   Area: ${(existingListing.propertyDetails as any)?.area}`);
    console.log(`   City: ${existingListing.address?.city}`);
    console.log(`   District: ${existingListing.address?.district}`);
    console.log(`   Category: ${existingListing.propertyCategory}`);
    console.log('');
  } else {
    console.log('❌ Existing listing not found!\n');
  }

  // Query for listings with this phone number
  const listingsWithPhone = await listingsRepository
    .createQueryBuilder('listing')
    .leftJoinAndSelect('listing.address', 'address')
    .where("listing.property_details->>'contactPhone' LIKE :phone", {
      phone: `%${normalizedPhone}%`,
    })
    .andWhere('listing.status IN (:...statuses)', {
      statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
    })
    .getMany();

  console.log(`📊 Found ${listingsWithPhone.length} active listings with phone ${normalizedPhone}:`);
  listingsWithPhone.forEach((listing, index) => {
    console.log(`\n   ${index + 1}. Listing ${listing.id}:`);
    console.log(`      Status: ${listing.status}`);
    console.log(`      Title: ${listing.title}`);
    console.log(`      Phone: ${(listing.propertyDetails as any)?.contactPhone}`);
    console.log(`      Room Count: ${(listing.propertyDetails as any)?.roomCount}`);
    console.log(`      Area: ${(listing.propertyDetails as any)?.area}`);
    console.log(`      City: ${listing.address?.city}`);
    console.log(`      District: ${listing.address?.district}`);
    console.log(`      Category: ${listing.propertyCategory}`);
  });

  // Also check all listings for this phone (any status)
  const allListingsWithPhone = await listingsRepository
    .createQueryBuilder('listing')
    .leftJoinAndSelect('listing.address', 'address')
    .where("listing.property_details->>'contactPhone' LIKE :phone", {
      phone: `%${normalizedPhone}%`,
    })
    .getMany();

  console.log(`\n📊 Total listings (all statuses) with phone ${normalizedPhone}: ${allListingsWithPhone.length}`);
  allListingsWithPhone.forEach((listing, index) => {
    console.log(`   ${index + 1}. ${listing.id} - Status: ${listing.status}`);
  });

  await app.close();
}

checkDuplicateListing().catch(console.error);

