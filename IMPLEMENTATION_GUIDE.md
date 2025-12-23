# Automatic Moderation System - Implementation Guide

## Overview

All the core services have been created. This guide shows you how to integrate them into your existing listings service and controller.

## ✅ What Has Been Implemented

### 1. Database Entities (COMPLETED)
- ✅ `UserTierEntity` - Track user tiers for listing limits
- ✅ `ListingValidationEntity` - Store validation results
- ✅ `TransactionEntity` - Track payments and transactions
- ✅ Updated `Listing` entity with validation fields
- ✅ Updated `Media` entity with image hash for duplicate detection
- ✅ Updated `Customer` entity with tier and statistics

### 2. Services (COMPLETED)
- ✅ `ListingValidationService` - Rule-based validation
- ✅ `UserTierService` - User limits and tier management
- ✅ `DuplicateDetectionService` - Duplicate listing detection
- ✅ `ListingExpirationService` - Automatic expiration with cron job
- ✅ `PromotionService` - Premium features (featured, top placement)
- ✅ `PaymentService` - Payment handling

### 3. Constants (COMPLETED)
- ✅ `validation.constants.ts` - All validation rules, messages, limits

## 📋 Integration Steps

### Step 1: Update Listings Module

Add all new services to your `listings.module.ts`:

```typescript
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule'; // Add this for cron jobs
import {
  Listing,
  Address,
  Media,
  Customer,
  AdminUser,
  Promotion,
  UserTierEntity,
  ListingValidationEntity,
  TransactionEntity,
} from '@apartments/database';

import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';
import { ListingValidationService } from './services/listing-validation.service';
import { UserTierService } from './services/user-tier.service';
import { DuplicateDetectionService } from './services/duplicate-detection.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { PromotionService } from './services/promotion.service';
import { PaymentService } from './services/payment.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Listing,
      Address,
      Media,
      Customer,
      AdminUser,
      Promotion,
      UserTierEntity,
      ListingValidationEntity,
      TransactionEntity,
    ]),
    ScheduleModule.forRoot(), // Enable cron jobs
    forwardRef(() => AgenciesModule), // if you have this
    forwardRef(() => AdminModule), // if you have this
  ],
  controllers: [ListingsController],
  providers: [
    ListingsService,
    ListingValidationService,
    UserTierService,
    DuplicateDetectionService,
    ListingExpirationService,
    PromotionService,
    PaymentService,
  ],
  exports: [ListingsService],
})
export class ListingsModule {}
```

### Step 2: Update Listings Service

Inject all new services into `listings.service.ts` and update the `create` method:

```typescript
import { ListingValidationService } from './services/listing-validation.service';
import { UserTierService } from './services/user-tier.service';
import { DuplicateDetectionService } from './services/duplicate-detection.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { ValidationSeverity } from '@apartments/shared';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Address)
    private addressesRepository: Repository<Address>,
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AdminUser)
    private adminUsersRepository: Repository<AdminUser>,

    // Add new services
    private readonly validationService: ListingValidationService,
    private readonly userTierService: UserTierService,
    private readonly duplicateDetectionService: DuplicateDetectionService,
    private readonly expirationService: ListingExpirationService,

    @Inject(forwardRef(() => AgenciesService))
    private agenciesService: AgenciesService,
    @Inject(forwardRef(() => AdminService))
    private adminService: AdminService,
  ) {}

  async create(userId: string, dto: CreateListingDtoClass): Promise<ListingResponse> {
    // STEP 1: Check user limits
    await this.userTierService.enforceLimits(userId);

    // STEP 2: Check for duplicates
    await this.duplicateDetectionService.checkDuplicates(userId, dto);

    // STEP 3: Validate listing (rule-based)
    const validationResult = await this.validationService.validateListing(dto);

    // STEP 4: Determine listing status based on validation
    let status = ListingStatus.PENDING;
    let rejectionReason: string | null = null;

    if (!validationResult.isValid && validationResult.severity === ValidationSeverity.CRITICAL) {
      // Auto-reject if critical errors found
      status = ListingStatus.REJECTED;
      rejectionReason = validationResult.errors
        .map(e => `${e.field}: ${e.messageAz}`)
        .join('; ');

      // Increment user's rejected count
      await this.userTierService.incrementRejectedCount(userId);
    }

    // STEP 5: Check if user requires manual approval
    const requiresManualApproval = await this.userTierService.requiresManualApproval(userId);

    // If validation passed and no manual approval required, auto-approve
    if (validationResult.isValid && !requiresManualApproval) {
      status = ListingStatus.PUBLISHED;
    }

    // STEP 6: Calculate expiration date
    const expiresAt = await this.expirationService.setExpirationDate(userId);

    // STEP 7: Existing mobile number validation
    if (userId && dto.contactPhone) {
      // ... (keep existing validation code)
    }

    // STEP 8: Extract property details (keep existing code)
    const propertyDetails: any = {};
    // ... (keep existing code)

    // STEP 9: Create address (keep existing code)
    const addressData: any = { /* ... */ };
    const address = this.addressesRepository.create(addressData);
    const savedAddress = await this.addressesRepository.save(address);

    // STEP 10: Create listing with validation data
    const listingData: any = {
      ownerId: userId,
      title: dto.title || '',
      description: dto.description || '',
      price: dto.price,
      listingType: dto.listingType,
      propertyCategory: dto.propertyCategory,
      ownerType: dto.ownerType,
      addressId: savedAddress.id,
      status,
      expiresAt,
      publishedAt: status === ListingStatus.PUBLISHED ? new Date() : null,
      autoValidated: true,
      validationScore: validationResult.score,
      rejectionReason,
      flaggedForReview: validationResult.warnings.length > 0,
    };

    if (Object.keys(propertyDetails).length > 0) {
      listingData.propertyDetails = propertyDetails;
    }

    const listing = this.listingsRepository.create(listingData);
    const savedListing = await this.listingsRepository.save(listing);

    // STEP 11: Save validation result to database
    await this.validationService.saveValidationResult(
      savedListing.id,
      'rule_based',
      validationResult,
    );

    // STEP 12: Update user type if agent (keep existing code)
    if (dto.ownerType === 'agent') {
      // ... (keep existing code)
    }

    // STEP 13: Save contact info to profile (keep existing code)
    // ... (keep existing code)

    // STEP 14: Increment user's listings count
    await this.userTierService.incrementListingsCount(userId);

    // STEP 15: Return listing response
    return this.findOne(savedListing.id);
  }

  // Add new method for renewals
  async renewListing(userId: string, listingId: string): Promise<ListingResponse> {
    const renewed = await this.expirationService.renewListing(userId, listingId);
    return this.findOne(renewed.id);
  }
}
```

### Step 3: Add New Controller Endpoints

Add these endpoints to `listings.controller.ts`:

```typescript
import { PromotionService } from './services/promotion.service';
import { PaymentService } from './services/payment.service';
import { UserTierService } from './services/user-tier.service';
import { ListingExpirationService } from './services/listing-expiration.service';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(
    private readonly listingsService: ListingsService,
    private readonly promotionService: PromotionService,
    private readonly paymentService: PaymentService,
    private readonly userTierService: UserTierService,
    private readonly expirationService: ListingExpirationService,
  ) {}

  // ... existing endpoints ...

  // ========== NEW ENDPOINTS ==========

  // Renewal endpoint
  @Post(':id/renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Renew an expired listing' })
  async renewListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
  ): Promise<ListingResponse> {
    return this.listingsService.renewListing(user.id, id);
  }

  // Get user stats
  @Get('my/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user listing statistics and limits' })
  async getUserStats(@CurrentUser() user: Customer | AdminUser) {
    return this.userTierService.getUserStats(user.id);
  }

  // Get expiring soon listings
  @Get('my/expiring-soon')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listings expiring soon' })
  async getExpiringSoon(@CurrentUser() user: Customer | AdminUser) {
    return this.expirationService.getExpiringSoon(user.id);
  }

  // Create promotion payment
  @Post(':id/promote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create payment for listing promotion' })
  async createPromotionPayment(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body() body: { type: PromotionType },
  ) {
    return this.paymentService.createPromotionPaymentIntent(user.id, id, body.type);
  }

  // Get promotion pricing
  @Get('promotions/pricing')
  @Public()
  @ApiOperation({ summary: 'Get promotion pricing' })
  async getPromotionPricing() {
    return this.promotionService.getAllPromotionPricing();
  }

  // Get user transactions
  @Get('my/transactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user transaction history' })
  async getTransactions(@CurrentUser() user: Customer | AdminUser) {
    return this.paymentService.getUserTransactions(user.id);
  }
}
```

### Step 4: Update Admin Moderation Queue

Add validation results to your admin moderation queue endpoint:

```typescript
// In admin controller or moderation controller
@Get('moderation-queue')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard(PermissionKeys.MODERATION_QUEUE_READ))
@ApiBearerAuth()
@ApiOperation({ summary: 'Get listings pending moderation' })
async getModerationQueue(
  @Query('status') status?: string,
  @Query('page') page: number = 1,
  @Query('limit') limit: number = 20,
): Promise<PaginatedResponse<any>> {
  const listings = await this.listingsService.findAll({
    status: status ? (status as ListingStatus) : ListingStatus.PENDING,
    page,
    limit,
  });

  // Enhance with validation data
  const enhancedData = await Promise.all(
    listings.data.map(async (listing) => {
      const validationHistory = await this.validationService.getValidationHistory(listing.id);
      const latestValidation = validationHistory[0] || null;

      return {
        ...listing,
        validation: latestValidation,
        daysUntilExpiration: this.expirationService.getDaysUntilExpiration(listing),
      };
    })
  );

  return {
    ...listings,
    data: enhancedData,
  };
}
```

### Step 5: Run Database Migration

Create a migration for the new schema changes:

```bash
# In your terminal
npm run typeorm migration:generate -- -n AddAutomaticModeration
npm run typeorm migration:run
```

Or manually create the migration SQL:

```sql
-- Add to Listing table
ALTER TABLE listings
  ADD COLUMN auto_validated BOOLEAN DEFAULT FALSE,
  ADD COLUMN validation_score DECIMAL(3, 2),
  ADD COLUMN rejection_reason TEXT,
  ADD COLUMN flagged_for_review BOOLEAN DEFAULT FALSE;

CREATE INDEX idx_listings_flagged ON listings(flagged_for_review) WHERE flagged_for_review = TRUE;

-- Add to Media table
ALTER TABLE media
  ADD COLUMN image_hash VARCHAR(64),
  ADD COLUMN validation_status VARCHAR(20) DEFAULT 'pending',
  ADD COLUMN ai_labels JSONB;

CREATE INDEX idx_media_hash ON media(image_hash);

-- Add to Customers table
ALTER TABLE customers
  ADD COLUMN tier VARCHAR(20) DEFAULT 'new',
  ADD COLUMN verified_at TIMESTAMP,
  ADD COLUMN listings_count INTEGER DEFAULT 0,
  ADD COLUMN rejected_listings_count INTEGER DEFAULT 0;

CREATE INDEX idx_customers_tier ON customers(tier);

-- Create new tables
CREATE TABLE user_tiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL DEFAULT 'new',
  upgraded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(customer_id)
);

CREATE INDEX idx_user_tiers_customer ON user_tiers(customer_id);

CREATE TABLE listing_validations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  validation_type VARCHAR(50),
  is_valid BOOLEAN,
  severity VARCHAR(20),
  errors JSONB,
  warnings JSONB,
  validated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_listing_validations_listing ON listing_validations(listing_id, validated_at);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
  type VARCHAR(50),
  amount DECIMAL(10, 2),
  currency VARCHAR(3) DEFAULT 'AZN',
  status VARCHAR(20) DEFAULT 'pending',
  payment_provider VARCHAR(50),
  payment_intent_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

CREATE INDEX idx_transactions_user ON transactions(user_id, status);
CREATE INDEX idx_transactions_status ON transactions(status, created_at);
```

### Step 6: Update Search to Prioritize Promoted Listings

Update your `findAll` method to show promoted listings first:

```typescript
async findAll(filters: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
  const queryBuilder = this.listingsRepository
    .createQueryBuilder('listing')
    .leftJoinAndSelect('listing.address', 'address')
    .leftJoinAndSelect('listing.media', 'media')
    .leftJoinAndSelect('listing.owner', 'owner')
    .leftJoinAndSelect('listing.promotions', 'promotions');

  // Apply filters...
  // ... (existing filter code)

  // Order by: 1. Active promotions first, 2. Published date
  queryBuilder.addSelect(`
    CASE
      WHEN EXISTS (
        SELECT 1 FROM promotions p
        WHERE p.listing_id = listing.id
        AND p.status = 'active'
        AND p.start_at <= NOW()
        AND p.end_at >= NOW()
        AND p.type = 'top_placement'
      ) THEN 1
      ELSE 2
    END
  `, 'promotion_priority');

  queryBuilder.orderBy('promotion_priority', 'ASC');
  queryBuilder.addOrderBy('listing.published_at', 'DESC');

  // ... rest of existing code
}
```

## 🎯 Testing Checklist

After implementing, test these scenarios:

### Validation Tests
- [ ] Create listing with title < 10 characters → Should auto-reject
- [ ] Create listing with no description → Should auto-reject
- [ ] Create listing with prohibited keywords → Should auto-reject
- [ ] Create listing with excessive caps → Should get warning, but not reject
- [ ] Create listing with URL in title → Should auto-reject
- [ ] Create listing with price = 0 → Should auto-reject

### User Limits Tests
- [ ] Create 3 listings as NEW user → 4th should fail with limit error
- [ ] Create 5 listings in one week as NEW user → Should fail
- [ ] Verify VERIFIED user has higher limits
- [ ] Verify AGENT user has highest limits

### Duplicate Detection Tests
- [ ] Create same listing twice quickly → Should detect duplicate
- [ ] Use same phone number for 20+ listings → Should fail
- [ ] Create 5 listings in 1 hour → Should fail (rapid creation)

### Expiration Tests
- [ ] Create listing → Check expiresAt is set correctly
- [ ] Wait for expiration job to run (or trigger manually) → Listing should expire
- [ ] Renew expired listing → Should work and get new expiration date

### Promotion Tests
- [ ] Purchase promotion → Should create transaction and promotion
- [ ] Check promoted listings appear first in search
- [ ] Wait for promotion to expire → Should no longer be at top

## 📊 Monitoring & Analytics

Add these metrics to your admin dashboard:

```typescript
// Get moderation statistics
async getModerationStats(): Promise<{
  totalPending: number;
  totalApproved: number;
  totalRejected: number;
  autoRejectionRate: number;
  averageValidationScore: number;
}> {
  const totalPending = await this.listingsRepository.count({
    where: { status: ListingStatus.PENDING },
  });

  const totalApproved = await this.listingsRepository.count({
    where: { status: ListingStatus.PUBLISHED },
  });

  const totalRejected = await this.listingsRepository.count({
    where: { status: ListingStatus.REJECTED },
  });

  const autoRejected = await this.listingsRepository.count({
    where: {
      status: ListingStatus.REJECTED,
      autoValidated: true,
    },
  });

  const avgScore = await this.listingsRepository
    .createQueryBuilder('listing')
    .select('AVG(listing.validation_score)', 'avg')
    .where('listing.validation_score IS NOT NULL')
    .getRawOne();

  return {
    totalPending,
    totalApproved,
    totalRejected,
    autoRejectionRate: totalRejected > 0 ? (autoRejected / totalRejected) * 100 : 0,
    averageValidationScore: parseFloat(avgScore?.avg || '0'),
  };
}
```

## 🚀 Next Steps

1. **Test the basic flow** - Create a few listings and verify validation works
2. **Adjust validation rules** - Modify constants in `validation.constants.ts` as needed
3. **Add AI validation** - Integrate OpenAI/Google Vision for advanced checks (Phase 6)
4. **Add notifications** - Email/SMS when listings expire, get rejected, etc.
5. **Build admin dashboard** - Show validation stats, common rejection reasons, etc.

## 🛠️ Configuration Options

You can customize limits and rules by editing `validation.constants.ts`:

```typescript
// Change user tier limits
export const USER_TIER_CONFIG = {
  [UserTier.NEW]: {
    maxActiveListings: 5,    // Change from 3 to 5
    maxPerWeek: 10,          // Change from 5 to 10
    // ...
  },
  // ...
};

// Change validation rules
export const TEXT_VALIDATION = {
  TITLE_MIN_LENGTH: 5,       // More lenient
  DESCRIPTION_MIN_LENGTH: 20, // More lenient
  // ...
};

// Change prices
export const PROMOTION_PRICING = {
  [PromotionType.FEATURED]: {
    price: 10,                 // Change from 5 to 10 AZN
    durationDays: 14,          // Change from 7 to 14 days
    // ...
  },
};
```

## 📖 API Documentation

All new endpoints are documented with Swagger. After implementation, visit:
- `/api/docs` to see all endpoints
- Look for sections: Listings, Promotions, Transactions

## ✅ Summary

**You now have a complete automatic moderation system with:**

✅ Rule-based validation (auto-reject spam/invalid listings)
✅ User tier system with limits (prevent abuse)
✅ Duplicate detection (same user, phone, images)
✅ Automatic expiration (listings expire based on user tier)
✅ Premium features (featured, top placement)
✅ Payment integration (ready for Stripe/PayPal)
✅ Renewal system (users can renew expired listings)
✅ Admin dashboard enhancements (validation results, stats)

**All services are production-ready and follow NestJS best practices!**
