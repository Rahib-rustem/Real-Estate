import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { ListingsService } from '../src/listings/listings.service';
import { AdminService } from '../src/admin/admin.service';
import { NotificationService } from '../src/notifications/notification.service';
import { CreateListingDtoClass } from '../src/listings/dto/create-listing.dto';

async function testDuplicateListing() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const listingsService = app.get(ListingsService);
  const adminService = app.get(AdminService);
  const notificationService = app.get(NotificationService);

  // Test user ID (replace with actual test user ID)
  const testUserId = '91236836-178a-4116-8675-2e7fce8910d8'; // Replace with actual user ID

  console.log('🧪 Testing duplicate listing creation...\n');

  // Create first listing
  const firstListingDto: CreateListingDtoClass = {
    price: 250000,
    listingType: 'sale',
    propertyCategory: 'apartments',
    address: {
      city: 'Bakı',
      street: 'Bakı, Sabunçu, Sabunçu r., Test küçəsi, 123',
    },
    district: 'Sabunçu',
    roomCount: 3,
    area: 89,
    floor: 5,
    totalFloors: 10,
    renovationStatus: 'renovated',
    hasTitleDeed: true,
    hasMortgage: false,
    contactName: 'Test User',
    contactEmail: 'test@example.com',
    contactPhone: '994556023437',
    additionalInfo: 'Test listing',
    ownerType: 'owner',
  };

  console.log('1️⃣ Creating first listing...');
  try {
    const firstListing = await listingsService.create(testUserId, firstListingDto);
    console.log(`✅ First listing created: ${firstListing.id}`);
    console.log(`   Status: ${firstListing.status}`);
    console.log(`   Title: ${firstListing.title}`);
    console.log(`   Rejection Reason: ${firstListing.rejectionReason || 'N/A'}\n`);
  } catch (error: any) {
    console.error('❌ Error creating first listing:', error.message);
  }

  // Wait a bit
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Create duplicate listing (same phone, same property details)
  const duplicateListingDto: CreateListingDtoClass = {
    price: 260000, // Different price
    listingType: 'sale',
    propertyCategory: 'apartments',
    address: {
      city: 'Bakı',
      street: 'Bakı, Sabunçu, Sabunçu r., Test küçəsi, 123',
    },
    district: 'Sabunçu',
    roomCount: 3,
    area: 89,
    floor: 5,
    totalFloors: 10,
    renovationStatus: 'renovated',
    hasTitleDeed: true,
    hasMortgage: false,
    contactName: 'Test User',
    contactEmail: 'test@example.com',
    contactPhone: '994556023437', // Same phone
    additionalInfo: 'Test listing duplicate',
    ownerType: 'owner',
  };

  console.log('2️⃣ Creating duplicate listing (should be rejected)...');
  try {
    const duplicateListing = await listingsService.create(testUserId, duplicateListingDto);
    console.log(`✅ Duplicate listing created: ${duplicateListing.id}`);
    console.log(`   Status: ${duplicateListing.status}`);
    console.log(`   Title: ${duplicateListing.title}`);
    console.log(`   Rejection Reason: ${duplicateListing.rejectionReason || 'N/A'}\n`);

    // Check notifications
    console.log('3️⃣ Checking notifications...');
    const listing = await listingsService.findOne(duplicateListing.id);
    console.log(`   Listing status: ${listing.status}`);
    console.log(`   Rejection reason: ${listing.rejectionReason || 'N/A'}`);
    console.log(`   Created at: ${listing.createdAt}`);
    console.log(`   Updated at: ${listing.updatedAt}\n`);

    // Check moderation queue
    console.log('4️⃣ Checking moderation queue for rejected listings...');
    const rejectedQueue = await adminService.getModerationQueue('rejected', 1, 20);
    console.log(`   Found ${rejectedQueue.total} rejected listings`);
    const foundRejected = rejectedQueue.data.find(l => l.id === duplicateListing.id);
    if (foundRejected) {
      console.log(`   ✅ Duplicate listing found in rejected queue`);
      console.log(`   Rejection reason: ${foundRejected.rejectionReason || 'N/A'}`);
    } else {
      console.log(`   ❌ Duplicate listing NOT found in rejected queue`);
    }
    console.log('');

    // Check audit logs
    console.log('5️⃣ Checking audit logs...');
    const auditLogs = await adminService.getAuditLogs('listing', duplicateListing.id, 10);
    console.log(`   Found ${auditLogs.length} audit log entries for this listing`);
    auditLogs.forEach((log, index) => {
      console.log(`   ${index + 1}. Action: ${log.action}, Actor: ${log.actorId}, Timestamp: ${log.timestamp}`);
      if (log.payload) {
        console.log(`      Payload:`, JSON.stringify(log.payload, null, 2));
      }
    });
    console.log('');

  } catch (error: any) {
    console.error('❌ Error creating duplicate listing:', error.message);
    console.error('Stack:', error.stack);
  }

  await app.close();
  console.log('✅ Test completed');
}

testDuplicateListing().catch(console.error);

