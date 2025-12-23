# Automatic Listing Moderation System - Investigation & Implementation Plan

## Executive Summary

This document outlines the investigation into how bina.az and other real estate marketplaces handle automatic listing validation, moderation queues, and user restrictions. It provides a comprehensive implementation plan for building an intelligent automatic moderation system.

---

## 1. BINA.AZ INVESTIGATION FINDINGS

### 1.1 What We Discovered

Based on web research and analysis of bina.az:

#### Photo Requirements (Confirmed from bina.az)
- **Apartments/Houses**: Minimum 4 photos required
- **Offices**: Minimum 3 photos required
- **Garages/Land**: Minimum 1 photo required

#### Official Resources Found
- Listing Rules Page: https://react.bina.az/pages/rules
- User Agreement: https://bina.az/pages/terms-and-conditions
- New Listing Creation: https://bina.az/items/new
- VIP Listings: https://bina.az/items/vipped (premium feature exists)

#### What Remains Unknown About bina.az
Due to limited public documentation, the following require direct testing or insider knowledge:
- Exact automatic rejection criteria
- User listing limits (how many listings per user)
- Listing duration/visibility periods
- Payment structure for premium features
- Duplicate detection algorithms
- Phone number verification process

### 1.2 Industry Best Practices (Real Estate Marketplaces)

Based on research from major marketplaces (Facebook Marketplace, eBay, LankaPropertyWeb, etc.):

#### User Limits
- **Facebook Marketplace**: 50 listings per week per user
- **eBay**: One listing per unique product per user
- **Common Practice**: New accounts often have temporary restrictions (1-2 weeks)

#### Duplicate Detection Methods
1. **Exact Match Detection**
   - Same title, description, and price
   - Same photos (image hash comparison)
   - Same property address

2. **Near-Duplicate Detection**
   - Similar photos (perceptual hashing)
   - Similar text (fuzzy matching, semantic similarity)
   - Same user creating similar listings within short time

3. **Phone Number/Account Tracking**
   - Limit listings per phone number
   - Detect multiple accounts with same phone
   - Flag suspicious patterns

#### Automatic Validation Approaches

**Level 1: Rule-Based Validation (Immediate Rejection)**
- Required fields missing
- Invalid data formats
- Price out of acceptable range
- Insufficient photos
- Text too short/too long
- Prohibited words detected

**Level 2: AI-Powered Detection (Flagging/Rejection)**
- Spam content detection (NLP models)
- Inappropriate image detection (image classification)
- Watermark detection in photos
- Fake/AI-generated images
- Duplicate photo detection
- Misleading descriptions

#### Consequences for Violations
- 1st offense: Listing unpublished, warning issued
- Repeated violations: Temporary suspension (few days to weeks)
- Severe/repeated abuse: Permanent account ban

---

## 2. YOUR CURRENT IMPLEMENTATION

### 2.1 What You Already Have ✅

#### Listing Creation System
- Multi-step wizard form
- Field validation using class-validator
- Status workflow: DRAFT → PENDING → APPROVED/REJECTED → PUBLISHED
- Mobile number verification (matches user's registered phone)
- User type upgrade (owner → agent)
- Media upload support

#### Admin Moderation Queue
- View pending listings with pagination
- Approve/Reject actions with comments/reasons
- Audit logging for all moderation actions
- Permission-based access control
- Bulk delete functionality

#### Database Schema
- Listing entity with comprehensive fields
- Status tracking (PENDING, APPROVED, REJECTED, etc.)
- Timestamps (createdAt, publishedAt, expiresAt)
- View count tracking
- Relations: owner, address, media, promotions

### 2.2 What's Missing ❌

1. **Automatic Validation System**
   - No rule-based auto-rejection
   - No AI-powered content validation
   - No duplicate detection

2. **User Limits**
   - No restriction on listings per user
   - No rate limiting (listings per day/week)
   - No distinction between new and verified users

3. **Listing Duration**
   - `expiresAt` field exists but not used
   - No automatic expiration logic
   - No renewal/republish system

4. **Duplicate Detection**
   - No check for same user posting same listing
   - No phone number duplication check
   - No image similarity detection

5. **Premium Features**
   - Promotions entity exists but not fully utilized
   - No "move to top" functionality
   - No payment integration

---

## 3. IMPLEMENTATION PLAN: AUTOMATIC VALIDATION SYSTEM

### Phase 1: Rule-Based Automatic Validation (PRIORITY 1)

This is the foundation - implement immediately for instant impact.

#### 3.1 Basic Data Validation Rules

Create a new service: `ListingValidationService`

**Required Field Checks:**
```typescript
- title: Must be 10-200 characters
- description: Must be 50-5000 characters
- price: Must be > 0 and < 100,000,000 (reasonable max)
- city: Must be from approved city list
- propertyCategory: Required
- listingType: Required
```

**Photo Requirements (by category):**
```typescript
- Apartments/Houses: Minimum 4 photos
- Offices/Commercial: Minimum 3 photos
- Land/Garages: Minimum 1 photo
- Maximum 20 photos per listing
- File size: 100KB - 10MB per photo
- Formats: JPEG, PNG, WebP only
```

**Price Validation:**
```typescript
- Price must match category expectations:
  - Apartments: 10,000 - 10,000,000 AZN
  - Land: 1,000 - 50,000,000 AZN
  - Commercial: 20,000 - 100,000,000 AZN
- Price per square meter sanity check
```

**Property Details Validation:**
```typescript
- roomCount: 1-10 (for apartments/houses)
- area: 10-10000 m² (reasonable range)
- floor: 1-100
- floor <= totalFloors
```

**Text Content Rules:**
```typescript
- No excessive CAPS (>30% of text)
- No repeated characters (!!!, ???, etc.)
- No URLs in title or first 100 chars of description
- No phone numbers in title
- No email addresses in title
```

**Prohibited Content Detection:**
```typescript
Blacklist keywords (Azerbaijani + English):
- Scam indicators: "ödəniş yoxdur", "pulsuz", "free", "scam"
- Prohibited items: "weapon", "silah", "narkotik", "drugs"
- Spam indicators: "click here", "buraya klik"
```

#### 3.2 Automatic Rejection Logic

**Implementation:**
```typescript
// In ListingsService.create()
async create(userId: string, dto: CreateListingDto) {
  // Run validation
  const validationResult = await this.validationService.validateListing(dto);

  if (!validationResult.isValid) {
    if (validationResult.severity === 'CRITICAL') {
      // Auto-reject
      const listing = await this.repository.save({
        ...dto,
        status: ListingStatus.REJECTED,
        ownerId: userId,
      });

      // Log rejection reason
      await this.auditService.log({
        action: 'listing.auto_rejected',
        entityId: listing.id,
        payload: { reasons: validationResult.errors },
      });

      throw new BadRequestException({
        message: 'Your listing was automatically rejected',
        reasons: validationResult.errors,
      });
    } else if (validationResult.severity === 'WARNING') {
      // Create as PENDING but flag for manual review
      // Admin will see warning flags in moderation queue
    }
  }

  // Continue with normal creation...
}
```

#### 3.3 Validation Result Types

```typescript
interface ValidationRule {
  name: string;
  check: (listing: CreateListingDto) => boolean;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  message: string;
  messageAz: string; // Azerbaijani translation
}

interface ValidationResult {
  isValid: boolean;
  severity: 'CRITICAL' | 'WARNING' | 'INFO' | null;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}
```

---

### Phase 2: User Limits & Restrictions (PRIORITY 2)

#### 4.1 Listing Limits by User Type

**Create UserTier System:**
```typescript
enum UserTier {
  NEW = 'new',           // First 30 days
  VERIFIED = 'verified', // Phone verified, >30 days
  PREMIUM = 'premium',   // Paid subscription
  AGENT = 'agent',       // Real estate agents
}

const LISTING_LIMITS = {
  [UserTier.NEW]: {
    maxActiveListings: 3,
    maxPerWeek: 5,
    requiresManualApproval: true,
  },
  [UserTier.VERIFIED]: {
    maxActiveListings: 10,
    maxPerWeek: 15,
    requiresManualApproval: false,
  },
  [UserTier.PREMIUM]: {
    maxActiveListings: 50,
    maxPerWeek: 100,
    requiresManualApproval: false,
  },
  [UserTier.AGENT]: {
    maxActiveListings: 200,
    maxPerWeek: 500,
    requiresManualApproval: false,
  },
};
```

#### 4.2 Rate Limiting Implementation

```typescript
async checkUserLimits(userId: string): Promise<void> {
  const user = await this.usersService.findOne(userId);
  const tier = this.getUserTier(user);
  const limits = LISTING_LIMITS[tier];

  // Check active listings
  const activeCount = await this.repository.count({
    where: {
      ownerId: userId,
      status: In([ListingStatus.PUBLISHED, ListingStatus.PENDING]),
    },
  });

  if (activeCount >= limits.maxActiveListings) {
    throw new ForbiddenException(
      `You have reached your limit of ${limits.maxActiveListings} active listings`
    );
  }

  // Check weekly limit
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const weeklyCount = await this.repository.count({
    where: {
      ownerId: userId,
      createdAt: MoreThan(weekAgo),
    },
  });

  if (weeklyCount >= limits.maxPerWeek) {
    throw new ForbiddenException(
      `You have reached your weekly limit of ${limits.maxPerWeek} listings`
    );
  }
}
```

---

### Phase 3: Duplicate Detection (PRIORITY 2)

#### 5.1 Same User Duplicate Detection

**Check for exact duplicates:**
```typescript
async checkDuplicates(userId: string, dto: CreateListingDto): Promise<void> {
  // Check for exact price + category + city match within last 7 days
  const recentSimilar = await this.repository.findOne({
    where: {
      ownerId: userId,
      price: dto.price,
      propertyCategory: dto.propertyCategory,
      'address.city': dto.address.city,
      createdAt: MoreThan(sevenDaysAgo),
      status: Not(ListingStatus.REJECTED),
    },
  });

  if (recentSimilar) {
    throw new BadRequestException(
      'You have already created a similar listing recently. Please edit your existing listing instead.'
    );
  }
}
```

#### 5.2 Phone Number Duplicate Detection

**Track listings per phone number:**
```typescript
async checkPhoneNumberLimit(phone: string): Promise<void> {
  // Normalize phone
  const normalizedPhone = phone.replace(/\D/g, '');

  // Count active listings with this phone
  const count = await this.repository.count({
    where: {
      contactPhone: Like(`%${normalizedPhone}%`),
      status: In([ListingStatus.PUBLISHED, ListingStatus.PENDING]),
    },
  });

  if (count >= 20) { // Max 20 active listings per phone number
    throw new ForbiddenException(
      'This phone number has reached the maximum number of active listings'
    );
  }

  // Check for rapid creation (more than 5 listings in 1 hour)
  const oneHourAgo = new Date();
  oneHourAgo.setHours(oneHourAgo.getHours() - 1);

  const recentCount = await this.repository.count({
    where: {
      contactPhone: Like(`%${normalizedPhone}%`),
      createdAt: MoreThan(oneHourAgo),
    },
  });

  if (recentCount >= 5) {
    throw new ForbiddenException(
      'Too many listings created in a short time. Please try again later.'
    );
  }
}
```

#### 5.3 Image Similarity Detection (Advanced)

For phase 3 or later, implement image hashing:

```typescript
// Using perceptual hashing (pHash) library
import * as imageHash from 'image-hash';

async checkDuplicateImages(images: File[]): Promise<void> {
  for (const image of images) {
    const hash = await this.generateImageHash(image);

    // Check if this hash exists in recent listings
    const duplicate = await this.mediaRepository.findOne({
      where: {
        imageHash: hash,
        createdAt: MoreThan(thirtyDaysAgo),
      },
    });

    if (duplicate) {
      // Flag for manual review or auto-reject
      throw new BadRequestException(
        'One or more images have been used in another listing'
      );
    }
  }
}
```

---

### Phase 4: Listing Duration & Expiration (PRIORITY 3)

#### 6.1 Listing Duration Rules

**Define duration by tier:**
```typescript
const LISTING_DURATION = {
  [UserTier.NEW]: 30,      // 30 days
  [UserTier.VERIFIED]: 60, // 60 days
  [UserTier.PREMIUM]: 90,  // 90 days
  [UserTier.AGENT]: 120,   // 120 days
};
```

**Set expiration on creation:**
```typescript
async create(userId: string, dto: CreateListingDto) {
  const user = await this.usersService.findOne(userId);
  const tier = this.getUserTier(user);
  const durationDays = LISTING_DURATION[tier];

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + durationDays);

  const listing = await this.repository.save({
    ...dto,
    ownerId: userId,
    status: ListingStatus.PENDING,
    expiresAt,
  });

  return listing;
}
```

#### 6.2 Automatic Expiration Job

**Create a cron job:**
```typescript
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class ListingExpirationService {
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async expireListings() {
    const now = new Date();

    // Find expired listings
    const expired = await this.repository.find({
      where: {
        status: ListingStatus.PUBLISHED,
        expiresAt: LessThan(now),
      },
    });

    // Update to EXPIRED status
    for (const listing of expired) {
      await this.repository.update(listing.id, {
        status: ListingStatus.EXPIRED,
      });

      // Optionally notify owner
      await this.notificationService.send(listing.ownerId, {
        type: 'listing_expired',
        listingId: listing.id,
        message: 'Your listing has expired. Renew it to make it visible again.',
      });
    }

    console.log(`Expired ${expired.length} listings`);
  }
}
```

#### 6.3 Renewal/Republish Feature

**Allow users to renew:**
```typescript
async renewListing(userId: string, listingId: string) {
  const listing = await this.findOne(listingId);

  // Verify ownership
  if (listing.ownerId !== userId) {
    throw new ForbiddenException();
  }

  // Check if expired
  if (listing.status !== ListingStatus.EXPIRED) {
    throw new BadRequestException('Only expired listings can be renewed');
  }

  // Check user limits
  await this.checkUserLimits(userId);

  // Reset expiration and status
  const user = await this.usersService.findOne(userId);
  const tier = this.getUserTier(user);
  const durationDays = LISTING_DURATION[tier];

  const newExpiresAt = new Date();
  newExpiresAt.setDate(newExpiresAt.getDate() + durationDays);

  await this.repository.update(listingId, {
    status: ListingStatus.PENDING, // Back to moderation if needed
    publishedAt: null,
    expiresAt: newExpiresAt,
  });

  return this.findOne(listingId);
}
```

---

### Phase 5: Premium Features & Payment (PRIORITY 4)

#### 7.1 Premium Listing Features

**Feature Types:**
```typescript
enum PromotionType {
  FEATURED = 'featured',       // Show in featured section
  TOP_LISTING = 'top_listing', // Always at top of search results
  HIGHLIGHTED = 'highlighted', // Visual highlight in listings
  URGENT = 'urgent',           // "Urgent" badge
  VIP = 'vip',                 // All features combined
}

const PROMOTION_PRICES = {
  [PromotionType.FEATURED]: 5,      // 5 AZN for 7 days
  [PromotionType.TOP_LISTING]: 10,  // 10 AZN for 7 days
  [PromotionType.HIGHLIGHTED]: 3,   // 3 AZN for 7 days
  [PromotionType.URGENT]: 2,        // 2 AZN for 3 days
  [PromotionType.VIP]: 20,          // 20 AZN for 14 days
};
```

#### 7.2 Move to Top Implementation

**Boost listing to top:**
```typescript
async promoteToTop(userId: string, listingId: string, duration: number) {
  const listing = await this.findOne(listingId);

  // Verify ownership
  if (listing.ownerId !== userId) {
    throw new ForbiddenException();
  }

  // Create promotion
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + duration);

  await this.promotionsRepository.save({
    listingId,
    type: PromotionType.TOP_LISTING,
    startsAt: new Date(),
    expiresAt,
    isActive: true,
  });

  // Update search ordering to include promoted listings first
  // Modify GET /listings to order by:
  // 1. Active promotions (TOP_LISTING, FEATURED)
  // 2. publishedAt DESC (newest first)
}
```

#### 7.3 Payment Integration

**Payment flow:**
```typescript
async purchasePromotion(
  userId: string,
  listingId: string,
  promotionType: PromotionType,
) {
  const price = PROMOTION_PRICES[promotionType];

  // Create payment intent (using Stripe, PayPal, or local payment gateway)
  const paymentIntent = await this.paymentService.createIntent({
    amount: price,
    currency: 'AZN',
    metadata: {
      userId,
      listingId,
      promotionType,
    },
  });

  return {
    clientSecret: paymentIntent.clientSecret,
    amount: price,
  };
}

// Webhook handler for payment confirmation
async handlePaymentSuccess(paymentIntent: any) {
  const { userId, listingId, promotionType } = paymentIntent.metadata;

  // Activate promotion
  await this.promoteToTop(userId, listingId, /* duration based on type */);

  // Create transaction record
  await this.transactionsRepository.save({
    userId,
    listingId,
    type: 'promotion_purchase',
    amount: paymentIntent.amount,
    status: 'completed',
  });
}
```

---

### Phase 6: AI-Powered Advanced Validation (PRIORITY 5 - Future)

This is for advanced automation - implement after rule-based system is stable.

#### 8.1 Text Content Analysis

**Use AI/NLP for:**
- Spam detection (OpenAI Moderation API, or custom model)
- Language quality check
- Sentiment analysis (detect misleading/aggressive language)
- Extract and verify property features from description

**Example integration:**
```typescript
import OpenAI from 'openai';

async analyzeTextContent(title: string, description: string) {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  // Moderation check
  const moderation = await openai.moderations.create({
    input: `${title}\n\n${description}`,
  });

  if (moderation.results[0].flagged) {
    return {
      isValid: false,
      reason: 'Content flagged by AI moderation',
      categories: moderation.results[0].categories,
    };
  }

  // Quality check using GPT
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a real estate listing validator. Analyze if this listing is legitimate, well-written, and contains accurate information. Return JSON with {isValid: boolean, issues: string[], suggestions: string[]}',
      },
      {
        role: 'user',
        content: `Title: ${title}\n\nDescription: ${description}`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  return JSON.parse(response.choices[0].message.content);
}
```

#### 8.2 Image Validation

**Use AI for:**
- Inappropriate content detection
- Watermark detection (reject stolen images)
- Fake/AI-generated image detection
- Property type verification (does image match category?)
- Image quality assessment

**Example integration:**
```typescript
import * as vision from '@google-cloud/vision';

async analyzeImages(images: string[]) {
  const client = new vision.ImageAnnotatorClient();

  for (const imageUrl of images) {
    // Safe search detection
    const [result] = await client.safeSearchDetection(imageUrl);
    const safeSearch = result.safeSearchAnnotation;

    if (
      safeSearch.adult === 'VERY_LIKELY' ||
      safeSearch.violence === 'VERY_LIKELY'
    ) {
      return {
        isValid: false,
        reason: 'Inappropriate image detected',
      };
    }

    // Logo/watermark detection
    const [logos] = await client.logoDetection(imageUrl);
    if (logos.logoAnnotations && logos.logoAnnotations.length > 0) {
      // Flag for manual review
      return {
        isValid: false,
        reason: 'Watermark or logo detected - possible stolen image',
        severity: 'WARNING',
      };
    }

    // Label detection - verify it matches property type
    const [labels] = await client.labelDetection(imageUrl);
    const propertyLabels = ['house', 'building', 'apartment', 'real estate', 'property'];
    const hasPropertyLabel = labels.labelAnnotations.some(label =>
      propertyLabels.includes(label.description.toLowerCase())
    );

    if (!hasPropertyLabel) {
      return {
        isValid: false,
        reason: 'Image does not appear to be a property photo',
        severity: 'WARNING',
      };
    }
  }

  return { isValid: true };
}
```

---

## 4. DATABASE SCHEMA CHANGES NEEDED

### 4.1 New Tables

**UserTier Table:**
```sql
CREATE TABLE user_tiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL DEFAULT 'new',
  upgraded_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**ListingValidation Table (audit trail):**
```sql
CREATE TABLE listing_validations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  validation_type VARCHAR(50), -- 'rule_based', 'ai_text', 'ai_image'
  is_valid BOOLEAN,
  severity VARCHAR(20), -- 'CRITICAL', 'WARNING', 'INFO'
  errors JSONB,
  warnings JSONB,
  validated_at TIMESTAMP DEFAULT NOW()
);
```

**Transactions Table (for payments):**
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES customers(id),
  listing_id UUID REFERENCES listings(id),
  type VARCHAR(50), -- 'promotion_purchase', 'premium_subscription'
  amount DECIMAL(10, 2),
  currency VARCHAR(3) DEFAULT 'AZN',
  status VARCHAR(20), -- 'pending', 'completed', 'failed', 'refunded'
  payment_provider VARCHAR(50), -- 'stripe', 'paypal', etc.
  payment_intent_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);
```

### 4.2 Existing Table Modifications

**Add to Listings table:**
```sql
ALTER TABLE listings
  ADD COLUMN auto_validated BOOLEAN DEFAULT FALSE,
  ADD COLUMN validation_score DECIMAL(3, 2), -- 0.00 to 1.00
  ADD COLUMN rejection_reason TEXT,
  ADD COLUMN flagged_for_review BOOLEAN DEFAULT FALSE;

CREATE INDEX idx_listings_flagged ON listings(flagged_for_review) WHERE flagged_for_review = TRUE;
```

**Add to Media table:**
```sql
ALTER TABLE media
  ADD COLUMN image_hash VARCHAR(64), -- For duplicate detection
  ADD COLUMN validation_status VARCHAR(20) DEFAULT 'pending',
  ADD COLUMN ai_labels JSONB; -- Store AI-detected labels

CREATE INDEX idx_media_hash ON media(image_hash);
```

**Add to Customers table:**
```sql
ALTER TABLE customers
  ADD COLUMN tier VARCHAR(20) DEFAULT 'new',
  ADD COLUMN verified_at TIMESTAMP,
  ADD COLUMN listings_count INTEGER DEFAULT 0,
  ADD COLUMN rejected_listings_count INTEGER DEFAULT 0;
```

---

## 5. ADMIN PANEL ENHANCEMENTS

### 5.1 Enhanced Moderation Queue UI

**Add these features to moderation queue:**

1. **Validation Flags Display**
   - Show auto-validation results for each listing
   - Display warnings and errors prominently
   - Color coding: Green (passed), Yellow (warnings), Red (critical issues)

2. **Filtering Options**
   - Filter by validation status
   - Filter by flagged listings
   - Filter by user tier
   - Filter by rejection reason

3. **Bulk Actions**
   - Approve multiple listings at once
   - Reject multiple with same reason
   - Flag multiple for secondary review

4. **AI Insights Panel**
   - Show AI analysis results
   - Display detected issues
   - Show suggestions for improvement

### 5.2 Analytics Dashboard

**Create new admin dashboard showing:**
- Auto-rejection rate by category
- Common rejection reasons
- Average time to approval
- User tier distribution
- Listings per user statistics
- Duplicate detection statistics

---

## 6. IMPLEMENTATION PRIORITY & TIMELINE

### Week 1-2: Foundation (Phase 1)
- ✅ Create ListingValidationService
- ✅ Implement rule-based validation (required fields, formats, ranges)
- ✅ Add photo count validation
- ✅ Implement prohibited content detection
- ✅ Add automatic rejection logic
- ✅ Update admin panel to show validation results

### Week 3: User Limits (Phase 2)
- ✅ Create UserTier system
- ✅ Implement listing limits per tier
- ✅ Add rate limiting (weekly limits)
- ✅ Update database schema

### Week 4: Duplicate Detection (Phase 2)
- ✅ Implement same-user duplicate check
- ✅ Add phone number duplicate detection
- ✅ Create duplicate detection dashboard

### Week 5-6: Expiration System (Phase 3)
- ✅ Implement listing duration by tier
- ✅ Create automatic expiration cron job
- ✅ Add renewal/republish feature
- ✅ User notifications for expiring listings

### Week 7-8: Premium Features (Phase 4)
- ✅ Design promotion types and pricing
- ✅ Implement "move to top" feature
- ✅ Integrate payment gateway
- ✅ Create transactions system
- ✅ Update search to prioritize promoted listings

### Week 9+: AI Integration (Phase 5 - Optional)
- ⚠️ Integrate OpenAI for text analysis
- ⚠️ Integrate Google Vision for image analysis
- ⚠️ Implement image similarity detection (pHash)
- ⚠️ Fine-tune AI models for better accuracy

---

## 7. KEY QUESTIONS TO DECIDE

Before implementation, decide on these parameters:

### User Limits
- [ ] How many active listings for new users? (Suggested: 3-5)
- [ ] How many active listings for verified users? (Suggested: 10-20)
- [ ] How many active listings for agents? (Suggested: 100-200)
- [ ] Weekly creation limit? (Suggested: 2x active limit)

### Listing Duration
- [ ] Duration for free listings? (Suggested: 30-60 days)
- [ ] Duration for premium listings? (Suggested: 90 days)
- [ ] Allow unlimited renewals? (Suggested: Yes, but with review)

### Pricing
- [ ] Price for featured listing? (Suggested: 5-10 AZN)
- [ ] Price for top listing? (Suggested: 10-20 AZN)
- [ ] Price for VIP package? (Suggested: 20-30 AZN)
- [ ] Duration for paid promotions? (Suggested: 7-14 days)

### Duplicate Detection
- [ ] How strict? Exact match only or fuzzy matching?
- [ ] Same user same listing - reject immediately or flag?
- [ ] Same phone multiple listings - hard limit or soft warning?

### Automatic Rejection
- [ ] Auto-reject or flag for manual review?
- [ ] Give users chance to edit before rejection?
- [ ] Email notification when rejected?

---

## 8. TESTING STRATEGY

### 8.1 Testing Scenarios

**Rule-Based Validation:**
- ✅ Submit listing with missing required fields
- ✅ Submit listing with invalid price (negative, too high)
- ✅ Submit listing with insufficient photos
- ✅ Submit listing with prohibited words
- ✅ Submit listing with excessive caps
- ✅ Submit listing with URLs in title

**User Limits:**
- ✅ Create max listings as new user, try to create one more
- ✅ Create weekly limit, try to exceed
- ✅ Upgrade tier, verify new limits apply

**Duplicate Detection:**
- ✅ Create listing, immediately try to create identical one
- ✅ Use same phone number for multiple accounts
- ✅ Upload same photo to different listings

**Expiration:**
- ✅ Create listing, fast-forward expiration date, verify it expires
- ✅ Renew expired listing, verify it works
- ✅ Try to renew non-expired listing, should fail

### 8.2 Load Testing

Test with realistic volumes:
- 1,000 listings per day
- 100 concurrent users
- 10,000 total active listings

---

## 9. LOCALIZATION (Azerbaijani)

All error messages and notifications should be in Azerbaijani:

```typescript
const VALIDATION_MESSAGES = {
  MISSING_TITLE: {
    en: 'Title is required',
    az: 'Başlıq mütləqdir',
  },
  INSUFFICIENT_PHOTOS: {
    en: 'At least {count} photos are required for this category',
    az: 'Bu kateqoriya üçün ən azı {count} şəkil tələb olunur',
  },
  DUPLICATE_LISTING: {
    en: 'You have already created a similar listing',
    az: 'Siz artıq oxşar elan yaratmısınız',
  },
  LIMIT_REACHED: {
    en: 'You have reached your listing limit',
    az: 'Elan limitinizə çatdınız',
  },
  LISTING_EXPIRED: {
    en: 'Your listing has expired',
    az: 'Elanınızın müddəti bitib',
  },
};
```

---

## 10. MONITORING & METRICS

Track these metrics in admin dashboard:

1. **Validation Metrics**
   - Auto-rejection rate
   - Most common rejection reasons
   - False positive rate (rejected but should be approved)

2. **User Behavior**
   - Average listings per user by tier
   - Conversion rate (pending → published)
   - Renewal rate for expired listings

3. **Performance**
   - Average validation time
   - API response times
   - Database query performance

4. **Business Metrics**
   - Premium feature adoption rate
   - Revenue from promotions
   - User tier distribution

---

## CONCLUSION

This comprehensive plan covers:

✅ Investigation of bina.az and industry best practices
✅ Analysis of your current implementation
✅ Detailed implementation plan for automatic validation
✅ User limits and restrictions system
✅ Duplicate detection mechanisms
✅ Listing expiration and renewal
✅ Premium features and payment integration
✅ Future AI-powered enhancements

**Next Steps:**
1. Review this plan and decide on parameters (user limits, pricing, etc.)
2. Start with Phase 1 (rule-based validation) - highest ROI, easiest to implement
3. Gradually add phases 2-4 based on priority
4. Consider Phase 5 (AI) only after other phases are stable

**Estimated Total Implementation Time:** 6-8 weeks for phases 1-4, additional 2-4 weeks for AI integration if needed.
