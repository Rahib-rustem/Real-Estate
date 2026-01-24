# bina.az Package System - Complete Analysis & Implementation Guide
## Step-by-Step Implementation Plan

---

## 📋 **Executive Summary**

This document analyzes bina.az's package system and provides a step-by-step implementation guide to match their functionality exactly.

---

## 🔍 **Key Concepts from bina.az**

### **1. What is a Package?**

**Definition:**
- A package is a set of services designed for commercial users
- Includes: bonuses, discounts, and listings
- Available for "Yaşayış kompleksi" (Residential Complex) or "Agentlik" (Agency)

**Components:**
- Branded page (səhifə)
- Service balance (paket balansı)
- Listing balance (elan balansı)
- Discount (endirim) - if included in package
- Special badges and features

---

### **2. Package Activation Rules**

**Critical Rule:**
> **"Paket, səhifə Saytda aktivləşdirildikdən sonra aktivləşir."**
> 
> Translation: **Package activates when the page is activated on the site.**

**This means:**
- Package is NOT activated immediately upon purchase
- Package activates when the Residential Complex or Agency page goes live
- Before activation: Package status is "pending" or "scheduled"
- After activation: All components become available

**Components that activate:**
1. Branded page (səhifə)
2. Service balance (paket balansı)
3. Listing balance (elan balansı)
4. Discount (endirim)

---

### **3. Package Deactivation Rules**

**When package expires:**
- On expiration date, all components reset to 0
- Service balance → 0
- Listing balance → 0
- Discount → removed
- Branded page → deactivated

**Important:**
- Reset balances are NOT refunded
- No compensation for unused components
- Package payment is NOT refundable

---

### **4. Package Stacking Logic**

**Scenario 1: Same Package Purchase**
- Can purchase same package again
- Previous components reset
- New duration set

**Scenario 2: Different Package Purchase**
- Can change to different package
- Previous components reset
- New duration set

**Scenario 3: Stacking with Shorter Duration**
> **"Yeni paketi əldə etdiyiniz anda sizin artıq aktiv paketiniz olarsa və əldə olunan yeni paketin müddəti aktiv paketin müddətindən daha azdırsa, paketlərə daxil olan komponentlər cəmlənir. Paketin müddəti olduğu kimi qalır."**

**Example:**
- Active package: 01.01.2023 - 01.03.2023 (60 days)
- New package: 15.01.2023 - 15.02.2023 (30 days)
- Result:
  - Duration stays: 01.01.2023 - 01.03.2023
  - Components are SUMMED (service balance + listing balance + discount)

**Scenario 4: Stacking with Longer Duration**
- If new package duration is longer than active:
  - Previous components reset
  - New duration set
  - New components applied

---

## 📊 **Package Details (bina.az)**

### **Residential Complex Packages**

| Package | Price (AZN) | Service Balance | Discount | Features |
|---------|-------------|----------------|----------|----------|
| **Basic** | 600 | 300 AZN | - | Branded page, "Kompleks" badge, dedicated search row, support |
| **Silver** | 1000 | 600 AZN | 10% | + Discount on paid services |
| **Gold** | 1400 | 1000 AZN | 15% | + Higher discount |
| **Platinum** | 1800 | 1500 AZN | 20% | + Highest discount |

**All Residential Complex packages include:**
- Branded page in "Yaşayış kompleksləri" section
- "Kompleks" badge on listing cards
- Sales page in "Agentliklər" section
- Dedicated row in search results
- Personal support service

---

### **Agency Packages**

| Package | Price (AZN) | Service Balance | Listing Balance | Discount | Features |
|---------|-------------|----------------|-----------------|----------|----------|
| **Basic** | 300 | 150 AZN | 75 listings | - | Branded page, "Agentlik" badge, support |
| **Silver** | 500 | 250 AZN | 150 listings | - | + More listings |
| **Gold** | 1000 | 500 AZN | 400 listings | 10% | + Discount |
| **Platinum** | 1500 | 1000 AZN | 500 listings | 15% | + Highest discount |

**All Agency packages include:**
- Branded page in "Agentliklər" section
- "Agentlik" badge on listing cards
- Personal support service

---

### **Package Duration Options**

- **30 days**
- **60 days**
- **90 days**

**Note:** Duration is set at purchase time, not fixed per package tier.

---

## 🚀 **Step-by-Step Implementation Plan**

### **Phase 1: Update Package Definitions** ✅ **COMPLETE**

#### **Step 1.1: Residential Complex Packages** ✅

**Status: Already matches bina.az!**

| Package | Price | Service Balance | Discount | Status |
|---------|-------|----------------|----------|--------|
| Basic | 600 AZN ✅ | 300 AZN ✅ | 0% ✅ | ✅ Complete |
| Silver | 1000 AZN ✅ | 600 AZN ✅ | 10% ✅ | ✅ Complete |
| Gold | 1400 AZN ✅ | 1000 AZN ✅ | 15% ✅ | ✅ Complete |
| Platinum | 1800 AZN ✅ | 1500 AZN ✅ | 20% ✅ | ✅ Complete |

**Verification:**
- ✅ Prices match bina.az
- ✅ Service balances match bina.az
- ✅ Discount percentages match bina.az
- ✅ Features listed correctly

**File:** `apps/api/src/packages/packages.service.ts` (lines 8-83)

---

#### **Step 1.2: Agency Packages** ✅

**Status: Already matches bina.az!**

| Package | Price | Service Balance | Listing Balance | Discount | Status |
|---------|-------|----------------|----------------|----------|--------|
| Basic | 300 AZN ✅ | 150 AZN ✅ | 75 ✅ | 0% ✅ | ✅ Complete |
| Silver | 500 AZN ✅ | 250 AZN ✅ | 150 ✅ | 0% ✅ | ✅ Complete |
| Gold | 1000 AZN ✅ | 500 AZN ✅ | 400 ✅ | 10% ✅ | ✅ Complete |
| Platinum | 1500 AZN ✅ | 1000 AZN ✅ | 500 ✅ | 15% ✅ | ✅ Complete |

**Verification:**
- ✅ Prices match bina.az
- ✅ Service balances match bina.az
- ✅ Listing balances match bina.az
- ✅ Discount percentages match bina.az
- ✅ Features listed correctly

**File:** `apps/api/src/packages/packages.service.ts` (lines 85-157)

**Note:** Phase 1 is already complete! Package definitions match bina.az exactly.

---

### **Phase 2: Implement Page Activation Requirement** ⏳ **PRIORITY 2**

#### **Step 2.1: Add Page Status Check**

**Requirement:**
- Package should NOT activate until Residential Complex or Agency page is activated

**Implementation:**

1. **Add page status to entities:**
   - `ResidentialComplex` entity: Add `isActive` or `isPublished` field
   - `Agency` entity: Add `isActive` or `isPublished` field

2. **Update package activation logic:**
   ```typescript
   async activatePackage(userPackageId: string): Promise<UserPackage> {
     // Check if page is activated
     const entity = await this.getEntity(userPackage.entityType, userPackage.entityId);
     if (!entity.isActive || !entity.isPublished) {
       throw new BadRequestException('Page must be activated before package can activate');
     }
     
     // Then activate package...
   }
   ```

3. **Add scheduled activation:**
   - When page is activated, check for pending packages
   - Auto-activate packages when page goes live

**Files to Update:**
- `packages/database/src/entities/residential-complex.entity.ts`
- `packages/database/src/entities/agency.entity.ts`
- `apps/api/src/packages/user-package.service.ts`

---

### **Phase 3: Implement Complex Stacking Logic** ⏳ **PRIORITY 3**

#### **Step 3.1: Update Stacking Logic**

**Current Logic:**
- Simple stacking: New package starts when current ends

**Required Logic (bina.az):**

1. **Same Package Purchase:**
   - Reset previous components
   - Set new duration

2. **Different Package Purchase:**
   - Reset previous components
   - Set new duration

3. **Shorter Duration Stacking:**
   - Keep existing duration
   - SUM components (service balance + listing balance + discount)

4. **Longer Duration Stacking:**
   - Reset previous components
   - Set new duration

**Implementation:**

```typescript
async purchasePackage(
  userId: string,
  packageId: string,
  entityType: PackageType,
  entityId: string,
  paymentRef?: string,
): Promise<UserPackage> {
  const pkg = await this.packagesService.findOne(packageId);
  const activePackage = await this.getActivePackage(userId, entityType, entityId);
  
  const now = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + pkg.durationDays);
  
  let startDate = now;
  let shouldSumComponents = false;
  
  if (activePackage && activePackage.status === UserPackageStatus.ACTIVE) {
    const activeEndDate = activePackage.endDate;
    const newEndDate = new Date(now);
    newEndDate.setDate(newEndDate.getDate() + pkg.durationDays);
    
    // Check if new package duration is shorter than active
    if (newEndDate < activeEndDate) {
      // Stack: Keep duration, sum components
      startDate = activePackage.startDate;
      endDate = activeEndDate;
      shouldSumComponents = true;
    } else {
      // Replace: Reset components, new duration
      startDate = activeEndDate;
      endDate.setTime(activeEndDate.getTime());
      endDate.setDate(endDate.getDate() + pkg.durationDays);
      shouldSumComponents = false;
    }
  }
  
  // Create user package
  const userPackage = this.userPackageRepository.create({
    userId,
    packageId: pkg.id,
    entityType,
    entityId,
    startDate,
    endDate,
    status: UserPackageStatus.PENDING,
    serviceBalanceInitial: shouldSumComponents 
      ? Number(activePackage.serviceBalanceInitial) + Number(pkg.serviceBalance)
      : Number(pkg.serviceBalance),
    listingBalanceInitial: shouldSumComponents && activePackage.listingBalanceInitial
      ? activePackage.listingBalanceInitial + (pkg.listingBalance || 0)
      : pkg.listingBalance,
    paymentRef,
  });
  
  return await this.userPackageRepository.save(userPackage);
}
```

**File:** `apps/api/src/packages/user-package.service.ts`

---

### **Phase 4: Add Package Features** ⏳ **PRIORITY 4**

#### **Step 4.1: Branded Pages**

**Requirement:**
- Residential Complex: Branded page in "Yaşayış kompleksləri" section
- Agency: Branded page in "Agentliklər" section

**Implementation:**
- Already have ResidentialComplex and Agency entities
- Need to ensure pages are displayed when package is active
- Add page status check in frontend

**Files:**
- `apps/public/src/app/residential-complexes/[id]/page.tsx`
- `apps/public/src/app/agencies/[id]/page.tsx`

---

#### **Step 4.2: Special Badges**

**Requirement:**
- Residential Complex listings: "Kompleks" badge
- Agency listings: "Agentlik" badge

**Implementation:**
- Add badge display in listing cards
- Check if listing belongs to active package entity
- Show badge based on package type

**Files:**
- `apps/public/src/modules/listings/components/ListingCard.tsx`

---

#### **Step 4.3: Dedicated Search Row**

**Requirement:**
- Residential Complex: Dedicated row in search results

**Implementation:**
- Add special section in search results
- Show listings from active Residential Complex packages
- Display in dedicated row above regular results

**Files:**
- `apps/public/src/app/search/page.tsx`

---

#### **Step 4.4: Discount System**

**Requirement:**
- Silver: 10% discount on paid services
- Gold: 15% discount (Residential Complex) or 10% (Agency)
- Platinum: 20% discount (Residential Complex) or 15% (Agency)

**Implementation:**
- Already implemented in `promotion.service.ts`
- Uses `getPackageDiscount()` method
- Verify discount percentages match bina.az

**File:** `apps/api/src/listings/services/promotion.service.ts`

---

### **Phase 5: Add "Biznes" Section to Cabinet** ⏳ **PRIORITY 5**

#### **Step 5.1: Create Biznes Section**

**Requirement:**
- Users must have "Agentlik" or "Yaşayış kompleksi" page
- Package selection happens in "Biznes" section

**Implementation:**

1. **Add "Biznes" tab to cabinet:**
   ```typescript
   // In CabinetTabs
   type CabinetTab = 'cabinet' | 'listings' | 'packages' | 'profile' | 'biznes';
   ```

2. **Create BiznesView component:**
   - Check if user has Residential Complex or Agency
   - If yes: Show package selection
   - If no: Show message to contact sales@bina.az

3. **Package selection:**
   - Show available packages for user's entity type
   - Allow package purchase
   - Show active package status

**Files:**
- `apps/public/src/modules/cabinet/components/CabinetTabs.tsx`
- `apps/public/src/modules/cabinet/views/BiznesView.tsx` (new)
- `apps/public/src/app/cabinet/page.tsx`

---

### **Phase 6: Update Package Duration Options** ⏳ **PRIORITY 6**

#### **Step 6.1: Add Duration Selection**

**Requirement:**
- Packages can be 30, 60, or 90 days
- User selects duration at purchase time

**Implementation:**

1. **Add duration field to purchase:**
   ```typescript
   interface PurchasePackageDto {
     packageId: string;
     entityType: PackageType;
     entityId: string;
     durationDays: 30 | 60 | 90; // New field
     paymentRef?: string;
   }
   ```

2. **Update package purchase:**
   - Use selected duration instead of package default
   - Calculate end date based on selected duration

**Files:**
- `apps/api/src/packages/packages.controller.ts`
- `apps/api/src/packages/user-package.service.ts`
- `apps/public/src/modules/packages/views/PackagesAndPromotionsView.tsx`

---

## 📝 **Implementation Checklist**

### **Phase 1: Package Definitions** ✅ **COMPLETE**
- [x] Update Residential Complex package prices ✅
- [x] Update Residential Complex service balances ✅
- [x] Add discount percentages to Residential Complex packages ✅
- [x] Update Agency package prices ✅
- [x] Add discount percentages to Agency packages ✅
- [x] Verify all package data matches bina.az ✅

### **Phase 2: Page Activation** ⏳
- [ ] Add `isActive`/`isPublished` to ResidentialComplex entity
- [ ] Add `isActive`/`isPublished` to Agency entity
- [ ] Update package activation to check page status
- [ ] Add auto-activation when page goes live
- [ ] Test activation flow

### **Phase 3: Stacking Logic** ⏳
- [ ] Implement same package purchase logic
- [ ] Implement different package purchase logic
- [ ] Implement shorter duration stacking (sum components)
- [ ] Implement longer duration stacking (reset components)
- [ ] Test all stacking scenarios

### **Phase 4: Package Features** ⏳
- [ ] Implement branded pages display
- [ ] Add "Kompleks" badge to Residential Complex listings
- [ ] Add "Agentlik" badge to Agency listings
- [ ] Implement dedicated search row for Residential Complexes
- [ ] Verify discount system works correctly

### **Phase 5: Biznes Section** ⏳
- [ ] Add "Biznes" tab to cabinet
- [ ] Create BiznesView component
- [ ] Add entity check (must have Residential Complex or Agency)
- [ ] Show package selection in Biznes section
- [ ] Add contact sales message if no entity

### **Phase 6: Duration Selection** ⏳
- [ ] Add duration selection to purchase flow
- [ ] Update API to accept duration
- [ ] Update frontend to show duration options
- [ ] Test duration selection

---

## 🔄 **Current vs. Required Implementation**

| Feature | Current | Required (bina.az) | Status |
|---------|---------|-------------------|--------|
| **Package Prices** | ✅ Match | Match bina.az | ✅ Complete |
| **Service Balances** | ✅ Match | Match bina.az | ✅ Complete |
| **Discount Percentages** | ✅ Added | Add (10%, 15%, 20%) | ✅ Complete |
| **Page Activation** | Immediate | When page goes live | ⏳ Implement needed |
| **Stacking Logic** | Simple | Complex (sum components) | ⏳ Implement needed |
| **Duration Selection** | Fixed | User selects (30/60/90) | ⏳ Implement needed |
| **Biznes Section** | Missing | Required | ⏳ Implement needed |
| **Special Badges** | Missing | "Kompleks"/"Agentlik" | ⏳ Implement needed |
| **Dedicated Search Row** | Missing | For Residential Complexes | ⏳ Implement needed |

---

## 🎯 **Priority Order**

1. **Phase 1:** Update package definitions (prices, balances, discounts) - **CRITICAL**
2. **Phase 2:** Implement page activation requirement - **HIGH**
3. **Phase 3:** Implement complex stacking logic - **HIGH**
4. **Phase 4:** Add package features (badges, search row) - **MEDIUM**
5. **Phase 5:** Add Biznes section to cabinet - **MEDIUM**
6. **Phase 6:** Add duration selection - **LOW**

---

## ✅ **Summary**

**Key Changes Needed:**
1. ✅ Update all package prices and balances to match bina.az
2. ✅ Add discount percentages to packages
3. ✅ Implement page activation requirement
4. ✅ Implement complex stacking logic (sum components for shorter duration)
5. ✅ Add "Biznes" section to cabinet
6. ✅ Add duration selection (30/60/90 days)
7. ✅ Add special badges and dedicated search row

**Estimated Implementation Time:**
- Phase 1: ✅ **COMPLETE** (Already done)
- Phase 2: 2-3 hours
- Phase 3: 3-4 hours
- Phase 4: 4-6 hours
- Phase 5: 2-3 hours
- Phase 6: 1-2 hours

**Total Remaining: ~13-18 hours**

---

**Last Updated:** January 23, 2026  
**Status:** 📋 **ANALYSIS COMPLETE - READY FOR IMPLEMENTATION**
