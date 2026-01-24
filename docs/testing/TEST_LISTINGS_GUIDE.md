# Test Listings with Promotions - Complete Testing Guide

This guide explains how to create comprehensive test listings with promotions, transactions, and various listing types to test the full platform flow.

## Overview

The test script creates:
- ✅ **Verified users** (both owners and agents)
- ✅ **Published listings** across all property categories
- ✅ **Listings with video** media
- ✅ **Promoted listings** with different promotion types
- ✅ **Transactions** for promotions with transaction IDs
- ✅ **Complete promotion setup** (highlight, featured, top_placement)

## Running the Test Script

### Prerequisites

1. Database is set up and running
2. Environment variables are configured (`.env` file in `apps/api/`)
3. Dependencies are installed (`npm install`)

### Execute the Script

```bash
cd apps/api
npx ts-node scripts/create-test-listings-with-promotions.ts
```

Or if you have a script configured in `package.json`:

```bash
npm run script:create-test-listings
```

## What Gets Created

### 1. Test Users (3 verified users)
- Mix of owners and agents
- All users are **verified** (ready to create listings)
- Azerbaijani names for realistic testing

### 2. Test Listings (16 listings total)

#### Regular Listings (No Promotion)
- Apartments (Sale & Rent)
- Houses (Sale)
- New Construction (Sale)
- Commercial (Sale)
- Land (Sale)

#### Listings with Video
- Apartments with video
- Houses with video

#### Promoted Listings

**HIGHLIGHT Promotions** (3 listings)
- Price: 5 AZN
- Duration: 7 days
- Should appear with highlighted border/badge in public app

**FEATURED Promotions** (3 listings)
- Price: 15 AZN
- Duration: 7 days
- Should appear in featured section

**TOP_PLACEMENT Promotions** (2 listings)
- Price: 30 AZN
- Duration: 7 days
- Should appear at the top of search results

### 3. Transactions

Each promoted listing has an associated transaction:
- **Transaction ID**: Unique identifier (shown in output)
- **Status**: COMPLETED (for testing)
- **Amount**: Based on promotion type
- **Payment Provider**: "test"
- **Payment Intent ID**: Generated test ID

### 4. Promotions

Each promotion includes:
- **Promotion ID**: Unique identifier
- **Type**: highlight, featured, or top_placement
- **Status**: ACTIVE
- **Start/End Dates**: 7-day period from creation
- **Transaction Reference**: Links to transaction

## Output Information

The script provides:

1. **Summary Statistics**
   - Total listings created
   - Total with promotions
   - Total with video
   - Total transactions

2. **Detailed Listing Information**
   - Listing ID
   - Title
   - Status (PUBLISHED)
   - Category
   - Has Video (Yes/No)
   - Promotion Type (if any)
   - Transaction ID (if promoted)

3. **Transaction Details**
   - Transaction ID
   - Listing ID
   - Listing Title
   - Promotion Type

## Testing the Public App

### 1. View All Listings

Visit the homepage to see:
- Regular listings in normal order
- Promoted listings should appear:
  - **TOP_PLACEMENT**: At the very top
  - **FEATURED**: In featured section
  - **HIGHLIGHT**: With highlighted styling

### 2. Check Promotion Display

Promoted listings should show:
- Visual indicators (badges, borders, icons)
- Different positioning in search results
- Featured section on homepage

### 3. View Listing Details

Click on any listing to see:
- Full listing information
- Media gallery (images + videos if applicable)
- Promotion badge/indicator (if promoted)
- Transaction information (in admin panel)

### 4. Test Search & Filters

Test that:
- Promoted listings appear first in search results
- Filters work correctly with promoted listings
- Sorting respects promotion priority

## Promotion Types Explained

### HIGHLIGHT
- **Purpose**: Make listing stand out visually
- **Display**: Highlighted border, badge, or special styling
- **Price**: 5 AZN
- **Best for**: Making good listings more visible

### FEATURED
- **Purpose**: Show in featured section
- **Display**: Featured section on homepage
- **Price**: 15 AZN
- **Best for**: Premium listings that deserve spotlight

### TOP_PLACEMENT
- **Purpose**: Show at top of search results
- **Display**: First in search results, regardless of date
- **Price**: 30 AZN
- **Best for**: Maximum visibility for important listings

## Transaction Flow

1. **User purchases promotion** → Transaction created
2. **Transaction completed** → Promotion activated
3. **Promotion active** → Listing appears promoted
4. **Promotion expires** → Listing returns to normal

## Verification Checklist

After running the script, verify:

- [ ] All listings are PUBLISHED and visible
- [ ] Promoted listings show promotion indicators
- [ ] Transactions are created with valid IDs
- [ ] Video listings have video media
- [ ] All property categories are represented
- [ ] Search results show promoted listings first
- [ ] Featured section displays FEATURED listings
- [ ] Transaction IDs are logged and accessible

## Admin Panel Testing

In the admin panel, you should see:

1. **Listings Management**
   - All test listings listed
   - Status: PUBLISHED
   - Promotion indicators

2. **Transactions**
   - All promotion transactions
   - Status: COMPLETED
   - Amounts: 5, 15, or 30 AZN

3. **Promotions**
   - Active promotions list
   - Promotion types and dates
   - Linked transactions

## Troubleshooting

### Listings Not Visible
- Check listing status is PUBLISHED
- Verify `publishedAt` date is set
- Check expiration dates

### Promotions Not Showing
- Verify promotion status is ACTIVE
- Check promotion dates (startAt/endAt)
- Ensure transaction is COMPLETED

### Transactions Missing
- Check transaction status is COMPLETED
- Verify transaction is linked to promotion
- Check paymentRef in promotion matches transaction ID

## Next Steps

1. **Test User Flow**: Create listings as a user
2. **Test Payment Flow**: Test actual payment integration
3. **Test Promotion Expiry**: Wait for promotions to expire
4. **Test Admin Approval**: Create pending listings and approve them
5. **Test Search**: Verify promoted listings appear first

## Script Output Example

```
🚀 Starting comprehensive test listings creation with promotions...

👥 Creating verified test users...
✅ Created VERIFIED Mülkiyyətçi (Owner): Namiq Kamil (994501234567)
✅ Created VERIFIED Vasitəçi (Agent): Tural Akif (994502345678)
✅ Created VERIFIED Mülkiyyətçi (Owner): Rəşad Elçin (994503456789)
✅ Created 3 verified users

📋 Creating test listings...

📝 Creating listing 1/16:
   Category: apartments
   Type: sale
   Has Video: No
   Promotion: None
   ✅ Listing created: abc123...

...

📊 TEST LISTINGS SUMMARY
================================================================================

✅ Total listings created: 16
✅ Total with promotions: 8
✅ Total with video: 4
✅ Total transactions: 8

📋 DETAILED LISTING INFORMATION:

1. Mənzil - Nəsimi rayonu - Test #1
   Listing ID: abc123...
   Status: published
   Category: apartments
   Has Video: No
   Promotion: None

...

💰 TRANSACTION DETAILS:

1. Transaction for highlight promotion
   Transaction ID: xyz789...
   Listing ID: abc123...
   Listing Title: Mənzil - Nəsimi rayonu - Test #9

...

✅ Done! All test listings created successfully.
```

## Notes

- All listings are created with **PUBLISHED** status for immediate testing
- Transactions are marked as **COMPLETED** for testing purposes
- Promotions are set to **ACTIVE** and last 7 days
- All test data uses realistic Azerbaijani names and locations
- Images use Unsplash placeholder URLs
- Videos use sample video URLs

## Cleanup

To remove test data:

```bash
# Delete test listings (be careful!)
# You may want to create a cleanup script
```

Or manually delete through admin panel.
