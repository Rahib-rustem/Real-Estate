# Test Promoted Listings - Guide

## ✅ Created Successfully

Three test listings have been created with promotions:

### 1. VIP Listing (TOP_PLACEMENT Promotion)
- **ID:** `bc7a7de8-c4f0-48e7-9553-1b7e44ba6724`
- **Title:** VIP - Lüks 3 otaqlı mənzil Nəsimi rayonunda
- **Price:** 250,000 AZN
- **Promotion Type:** `top_placement` (VIP)
- **Status:** Active (expires in 7 days)
- **Badge Color:** Red "VIP" badge
- **Transaction ID:** `17ad57eb-f603-489b-96db-31ad95a95777` (10 AZN)

### 2. Premium Listing (FEATURED Promotion)
- **ID:** `43c19050-07df-4320-abda-fc9167ab349b`
- **Title:** Premium - Gözəl 2 otaqlı mənzil Yasamal
- **Price:** 180,000 AZN
- **Promotion Type:** `featured` (Premium)
- **Status:** Active (expires in 7 days)
- **Badge Color:** Gold "Premium" badge with star
- **Transaction ID:** `5e27599c-5d9d-4226-994a-f859cd7271dc` (5 AZN)

### 3. Regular Listing (No Promotion)
- **ID:** `c15e84ce-8ba8-439c-ac9e-717c8d29d279`
- **Title:** Adi elan - 1 otaqlı mənzil Xətai
- **Price:** 95,000 AZN
- **Promotion:** None
- **Badge:** No promotion badge

---

## 🧪 How to Test

### Test 1: Public App - Homepage Sections

Open: **http://localhost:9004**

**Expected Behavior:**
1. **VIP Elanlar Section** - Should show the VIP listing with red "VIP" badge
2. **Premium Elanlar Section** - Should show the Premium listing with gold "Premium" badge
3. **Listings should appear in order:**
   - VIP section first
   - Premium section second
   - Regular listings below

**What to Check:**
- ✅ VIP listing has a RED badge saying "VIP" in top-right corner
- ✅ Premium listing has a GOLD badge with star icon saying "Premium"
- ✅ Regular listing has NO badge
- ✅ Each section has carousel navigation

### Test 2: Public App - Search/Filter Results

Open: **http://localhost:9004**
Filter by: City = "Bakı"

**Expected Ordering:**
1. VIP listing (top_placement) appears FIRST
2. Premium listing (featured) appears SECOND
3. Regular listing appears THIRD
4. Other regular listings follow

**What to Check:**
- ✅ Promoted listings always appear before regular listings
- ✅ Within promoted listings, VIP comes before Premium
- ✅ Badges are visible on listing cards

### Test 3: Public App - Individual Listing Pages

**VIP Listing:**
http://localhost:9004/listings/bc7a7de8-c4f0-48e7-9553-1b7e44ba6724

**Premium Listing:**
http://localhost:9004/listings/43c19050-07df-4320-abda-fc9167ab349b

**Regular Listing:**
http://localhost:9004/listings/c15e84ce-8ba8-439c-ac9e-717c8d29d279

**What to Check:**
- ✅ VIP/Premium badges visible on detail page
- ✅ All listing information displays correctly

### Test 4: Admin Panel - Transactions

Open: **http://localhost:9000/transactions**

**What to Check:**
- ✅ Two test transactions visible:
  - 10 AZN for VIP promotion (payment_intent_id: TEST_VIP_PAYMENT)
  - 5 AZN for Premium promotion (payment_intent_id: TEST_PREMIUM_PAYMENT)
- ✅ Status shows as "completed"
- ✅ Type shows as "promotion_purchase"

### Test 5: Admin Panel - Promotions

**Search for promotions by listing ID in admin panel**

**What to Check:**
- ✅ VIP promotion shows type "top_placement"
- ✅ Premium promotion shows type "featured"
- ✅ Both show status "active"
- ✅ End dates are 7 days from creation (2026-01-09)

---

## 📊 Expected Visual Differences

| Type | Badge | Badge Color | Badge Position | Priority |
|------|-------|-------------|---------------|----------|
| VIP | "VIP" | Red (#DC2626) | Top-right | 1st |
| Premium | "Premium" ⭐ | Gold (#FFD700) | Top-right | 2nd |
| Regular | None | - | - | 3rd |

---

## 🔍 Testing Checklist

- [ ] VIP listing appears in "VIP Elanlar" section on homepage
- [ ] Premium listing appears in "Premium Elanlar" section on homepage
- [ ] VIP badge is RED and says "VIP"
- [ ] Premium badge is GOLD with star icon
- [ ] In search results, VIP appears before Premium
- [ ] In search results, Premium appears before Regular
- [ ] Badges are visible on listing cards in grid view
- [ ] Transactions show in admin panel with correct amounts
- [ ] Promotions are marked as "active" in database
- [ ] No duplicate API requests on page load

---

## ⚠️ Known Issues

1. **API Timeout:** Some API requests may timeout due to external image fetching from placeholder.com
2. **Sorting in Search:** Currently reverted to simple date sorting (promotion-based sorting needs optimization)

---

## 📝 Database Queries for Verification

**Check promotions:**
```sql
SELECT l.title, p.type, p.status, p.start_at, p.end_at
FROM listings l
JOIN promotions p ON l.id = p.listing_id
WHERE l.title LIKE 'VIP%' OR l.title LIKE 'Premium%';
```

**Check transactions:**
```sql
SELECT type, amount, status, payment_intent_id, created_at
FROM transactions
WHERE payment_intent_id LIKE 'TEST_%';
```

**Delete test data (when done testing):**
```sql
DELETE FROM listings WHERE title LIKE 'VIP - Lüks%' OR title LIKE 'Premium - Gözəl%' OR title LIKE 'Adi elan - 1 otaqlı%';
```

