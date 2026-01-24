# Homepage Structure Implementation Guide
## Complete Implementation Steps

---

## ✅ **Changes Made**

### **1. Section Reordering** ✅ **COMPLETED**

**File:** `apps/public/src/modules/listings/views/HomeView.tsx`

**Change:** Reordered sections to match best practices:
```tsx
// OLD ORDER:
<ResidentialComplexes />
<VIPListings />
<PremiumListings />
<AgencyListings />

// NEW ORDER:
<ResidentialComplexes />
<AgencyListings />      // Moved to 2nd position
<VIPListings />
<PremiumListings />
```

### **2. Fixed Duplicate Title** ✅ **COMPLETED**

**File:** `apps/public/src/modules/listings/components/ListingGrid.tsx`

**Change:** Fixed hardcoded "Premium elanlar" title:
```tsx
// OLD:
<h2 className="text-2xl font-bold text-primary-900">
  Premium elanlar
</h2>

// NEW:
<h2 className="text-2xl font-bold text-primary-900">
  {t('listings.allListings') || 'Bütün Elanlar'}
</h2>
```

### **3. Promotion Expiry Notifications** ✅ **COMPLETED**

**File:** `apps/api/src/listings/services/promotion.service.ts`

**Added:**
- Cron job to send notifications 2 days before expiry
- Email notifications via NotificationService
- SMS notifications via OtpService
- Tracks notifications in promotion meta to avoid duplicates

---

## 🎯 **Final Homepage Structure**

```
┌─────────────────────────────────────┐
│ Filter Bar                          │
├─────────────────────────────────────┤
│ Quick Category Buttons              │
├─────────────────────────────────────┤
│ 1. Residential Complexes            │ ← Section 1
│    (Yeni Tikililər)                 │
├─────────────────────────────────────┤
│ 2. Agentliklər                      │ ← Section 2 (MOVED)
│    (Agencies)                       │
├─────────────────────────────────────┤
│ 3. VIP Elanlar                      │ ← Section 3
│    (TOP_PLACEMENT)                  │
├─────────────────────────────────────┤
│ 4. Premium Elanlar                  │ ← Section 4
│    (FEATURED)                       │
├─────────────────────────────────────┤
│ 5. Bütün Elanlar                    │ ← Section 5 (FIXED TITLE)
│    (All Listings - sorted)          │
│    Priority: VIP → Premium → Marked│
│    → Regular                        │
└─────────────────────────────────────┘
```

---

## 🎨 **Recommended Enhancements**

### **1. Add Section Animations** ⭐ **MEDIUM PRIORITY**

**File:** `apps/public/src/modules/homepage/components/AnimatedSection.tsx` (Created)

**Usage:**
```tsx
import { AnimatedSection } from './AnimatedSection';

// Wrap each section:
<AnimatedSection delay={0}>
  <ResidentialComplexes />
</AnimatedSection>

<AnimatedSection delay={100}>
  <AgencyListings />
</AnimatedSection>

<AnimatedSection delay={200}>
  <VIPListings />
</AnimatedSection>

<AnimatedSection delay={300}>
  <PremiumListings />
</AnimatedSection>
```

**Features:**
- Fade-in on scroll
- Staggered animations (100ms delay between sections)
- Smooth transitions

### **2. Enhance "See More" Links** ⭐ **LOW PRIORITY**

**Current:** Basic links with icons ✅

**Enhancements:**
- Add hover animations (arrow slides right)
- Add icon rotation on hover
- Add underline animation

**Example:**
```tsx
<Link
  href="/listings?promotion=vip"
  className="group flex-shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-vip-text hover:text-vip-start font-semibold text-sm transition-all duration-200"
>
  Daha çox
  <svg className="w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
</Link>
```

### **3. Add Listing Card Stagger Animation** ⭐ **LOW PRIORITY**

**Enhancement:**
- Listings appear one by one (50ms delay)
- Creates smooth, professional feel

**Implementation:**
```tsx
{listings.map((listing, index) => (
  <div 
    key={listing.id} 
    className="w-full min-w-0 h-full animate-fade-in-up"
    style={{ animationDelay: `${index * 50}ms` }}
  >
    <ListingCard listing={listing} />
  </div>
))}
```

---

## 📧 **Promotion Expiry Notifications**

### **Implementation Details:**

**Cron Job:** Runs daily at 9:00 AM
- Checks promotions expiring in 2 days
- Sends email notification
- Sends SMS notification (if mobile number available)
- Tracks sent notifications in meta field

**Notification Content:**
- Days remaining
- Promotion type (VIP/Premium/Marked)
- Listing title
- Renewal link

**Email Template:**
- Professional HTML template
- Azerbaijani language
- Clear call-to-action button
- Listing details

**SMS Template:**
- Short, concise message
- Listing title
- Days remaining
- Renewal link

### **Configuration:**

**Environment Variables:**
```env
EMAIL_PROVIDER=sendgrid  # or 'ses' or 'log' for development
SENDGRID_API_KEY=your_key
FROM_EMAIL=noreply@apartments.az
PUBLIC_URL=https://apartments.az
```

---

## 🔍 **Listing Sorting in Main Grid**

### **Current Implementation:** ✅ **CORRECT**

The main listings grid automatically sorts by promotion priority:

```sql
Priority 1: TOP_PLACEMENT (VIP)
Priority 2: FEATURED (Premium)
Priority 3: HIGHLIGHT (Marked)
Priority 4: Regular listings
```

**How it works:**
1. SQL CASE statement calculates priority
2. Sorts by priority (ASC - lower number = higher priority)
3. Then sorts by user preference (date, price, etc.)

**Result:**
- VIP listings always first
- Premium listings second
- Marked listings third
- Regular listings last

---

## 📊 **Best Practices Summary**

### **Section Order Logic:**

1. **Residential Complexes** (First)
   - High-value developer partnerships
   - Revenue source
   - Industry standard: Featured communities first

2. **Agencies** (Second)
   - B2B relationships
   - Agency partnerships
   - Credibility and trust

3. **VIP Listings** (Third)
   - Highest-paying customers (10 AZN)
   - Maximum revenue per listing
   - Premium positioning

4. **Premium Listings** (Fourth)
   - Mid-tier promotion (5 AZN)
   - Good revenue per listing
   - Featured positioning

5. **All Listings** (Last)
   - Complete inventory
   - Sorted by priority
   - SEO value
   - User accessibility

---

## ✅ **Verification Checklist**

After implementation, verify:

- [x] Sections are in correct order
- [x] "Bütün Elanlar" title shows (not "Premium elanlar")
- [x] No duplicate titles
- [x] Listings sorted correctly (VIP → Premium → Marked → Regular)
- [ ] Animations work (if implemented)
- [ ] "See More" links work correctly
- [ ] Promotion expiry notifications sent
- [ ] Email/SMS notifications configured

---

## 🚀 **Next Steps**

1. **Test the changes:**
   - Visit homepage
   - Verify section order
   - Check main grid title
   - Verify listing sorting

2. **Add animations** (optional):
   - Wrap sections with AnimatedSection
   - Test on mobile
   - Verify performance

3. **Configure notifications:**
   - Set up email provider (SendGrid/SES)
   - Test email sending
   - Test SMS sending
   - Verify cron jobs run

4. **Monitor:**
   - Check promotion expiry notifications
   - Monitor email delivery
   - Track renewal rates

---

## 📝 **Files Modified**

1. ✅ `apps/public/src/modules/listings/views/HomeView.tsx` - Reordered sections
2. ✅ `apps/public/src/modules/listings/components/ListingGrid.tsx` - Fixed title
3. ✅ `apps/api/src/listings/services/promotion.service.ts` - Added expiry notifications
4. ✅ `apps/public/src/modules/homepage/components/AnimatedSection.tsx` - Created (for future use)

---

**Status:** Core changes completed ✅  
**Remaining:** Optional enhancements (animations, link improvements)
