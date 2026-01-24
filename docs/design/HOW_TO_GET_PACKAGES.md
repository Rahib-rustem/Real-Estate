# How to Get Packages - Complete Guide
## Based on bina.az System Analysis

---

## 📦 **Package Purchase Flow**

### **Step 1: Navigate to Packages**

**Option A: From Cabinet**
1. Go to `/cabinet`
2. Click on **"Paketlər"** tab
3. You'll see your active package (if any) and available packages

**Option B: Direct URL**
1. Go to `/packages`
2. Select your entity type (Residential Complex or Agency)
3. View available packages

---

## 💰 **Payment Methods & Balances**

According to bina.az's system, there are **4 types of balances**:

### **1. Əsas Balans (Main Balance / Personal Account)**
- **What it is:** Funds you top up directly (Şəxsi hesab)
- **How to add:** Click "Artır" button in cabinet → Top up with:
  - Bank kartı (Bank card)
  - Terminallarda ödəniş (Payment terminals)
  - Portmanat
- **Usage:** Can be used for any paid service
- **Status:** ✅ **IMPLEMENTED**

### **2. Paket Balansı (Package Balance / Service Balance)**
- **What it is:** Service credits from purchased packages
- **How to get:** Purchase a package → Service balance is added
- **Usage:** Used for promotions and paid services
- **Status:** ✅ **IMPLEMENTED**

### **3. Bonus Balansı (Bonus Balance)**
- **What it is:** Gift bonuses from administration
- **How to get:** Admin grants bonuses to your account
- **Usage:** Can be used for services (1 bonus = 1 AZN)
- **Status:** ⏳ **NOT IMPLEMENTED YET**

### **4. Paket çərçivəsində bonuslar (Package Bonuses)**
- **What it is:** Bonuses included in package purchase
- **How to get:** Automatically added when package is purchased
- **Usage:** Part of package service balance
- **Status:** ⏳ **NOT IMPLEMENTED YET**

---

## 🔄 **Payment Priority Order (bina.az Rules)**

When purchasing services (promotions, listings, etc.), payment is deducted in this order:

### **Priority 1: Package Balance (Paket balansı)**
- If you have an active package with service balance
- Payment is deducted from package service balance first

### **Priority 2: Bonus Balance (Bonus balansı)**
- If package balance is exhausted or no package exists
- Payment is deducted from bonus balance
- 1 bonus = 1 AZN

### **Priority 3: Main Balance (Əsas balans / Şəxsi hesab)**
- If both package and bonus balances are exhausted
- Payment is deducted from personal account (main balance)

---

## 📋 **Current Implementation Status**

### ✅ **What's Working:**

1. **Package Purchase Flow:**
   - ✅ View available packages
   - ✅ Select package
   - ✅ Purchase package (creates UserPackage)
   - ✅ Package activation (when payment confirmed)
   - ✅ Service balance initialization

2. **Personal Account (Main Balance):**
   - ✅ Top-up functionality
   - ✅ Balance display
   - ✅ Transaction history

3. **Package Balance:**
   - ✅ Service balance from packages
   - ✅ Listing balance for agencies
   - ✅ Balance display

### ⏳ **What's Missing:**

1. **Bonus System:**
   - ⏳ Bonus balance entity
   - ⏳ Admin bonus granting
   - ⏳ Gift bonus system
   - ⏳ Bonus expiration tracking

2. **Payment Integration:**
   - ⏳ Actual payment gateway
   - ⏳ Payment callback handling
   - ⏳ Payment priority logic (Package → Bonus → Main)

3. **Payment Priority Logic:**
   - ⏳ Automatic deduction order
   - ⏳ Balance checking before payment
   - ⏳ Insufficient balance handling

---

## 🛒 **How to Purchase a Package (Current Flow)**

### **Step 1: Select Package**
1. Go to `/packages` or `/cabinet?tab=packages`
2. Browse available packages
3. Click on a package card to select it

### **Step 2: Review Package Details**
- Package name and tier
- Price (AZN)
- Duration (days)
- Service balance included
- Listing quota (for agencies)
- Discount percentage (if any)

### **Step 3: Purchase Package**
1. Click **"Satın al"** (Purchase) button
2. Confirm in modal
3. Package is created with status `PENDING`

### **Step 4: Payment (Currently Mock)**
- **Current:** Payment is simulated with `paymentRef`
- **Future:** Will integrate actual payment gateway
- After payment confirmation, package activates

### **Step 5: Package Activation**
- Package status changes to `ACTIVE`
- Service balance is added to your account
- Listing quota is added (for agencies)
- Package starts immediately or when previous package ends (stacking)

---

## 💳 **Payment Flow (Future Implementation)**

### **When Purchasing a Package:**

1. **Check Available Balances:**
   - Package balance (if active package exists)
   - Bonus balance
   - Main balance (Personal account)

2. **Calculate Total Needed:**
   - Package price - (available balances)

3. **Deduct in Priority Order:**
   - First: Package balance
   - Second: Bonus balance
   - Third: Main balance

4. **If Insufficient:**
   - Show remaining amount needed
   - Prompt to top up main balance
   - Or complete payment via payment gateway

5. **After Payment:**
   - Create UserPackage
   - Activate package
   - Initialize balances

---

## 📊 **Package Types**

### **Residential Complex Packages:**
- **Basic** - 50 AZN, 30 days, 150 AZN service balance
- **Silver** - 100 AZN, 30 days, 250 AZN service balance
- **Gold** - 200 AZN, 30 days, 500 AZN service balance
- **Platinum** - 400 AZN, 30 days, 1000 AZN service balance

### **Agency Packages:**
- **Basic** - 50 AZN, 30 days, 150 AZN service balance, 75 listings
- **Silver** - 100 AZN, 30 days, 250 AZN service balance, 150 listings
- **Gold** - 200 AZN, 30 days, 500 AZN service balance, 400 listings
- **Platinum** - 400 AZN, 30 days, 1000 AZN service balance, 500 listings

---

## 🔍 **Where to See Your Packages**

### **In Cabinet:**
1. Go to `/cabinet`
2. Click **"Paketlər"** tab
3. See:
   - Active package status
   - Service balance
   - Listing balance (for agencies)
   - Package expiration date
   - Purchase new package button

### **API Endpoints:**
- `GET /api/packages/my-packages/active` - Get active package
- `GET /api/packages/my-packages/all` - Get all packages
- `GET /api/packages/balance/service` - Get service balance
- `GET /api/packages/balance/listing` - Get listing balance

---

## ❓ **Common Questions**

### **Q: How do I get a package?**
**A:** Go to `/packages`, select your entity type, choose a package, and purchase it. Currently, payment is simulated, but real payment integration will be added.

### **Q: Can I use my personal account balance to buy packages?**
**A:** Yes! In the future, when payment priority is implemented, your main balance (Şəxsi hesab) will be used as the third priority after package balance and bonus balance.

### **Q: What happens when my package expires?**
**A:** 
- Package status changes to `EXPIRED`
- Service balance resets to 0
- Listing quota resets to 0
- You can purchase a new package

### **Q: Can I have multiple packages?**
**A:** Yes! Packages stack - if you have an active package and purchase another, the new package will start when the current one ends.

### **Q: What's the difference between service balance and main balance?**
**A:**
- **Service Balance:** From packages, used for promotions/services
- **Main Balance:** Your topped-up money, can be used for anything

---

## 🚀 **Next Steps to Complete System**

### **1. Implement Bonus System:**
```typescript
// Need to create:
- BonusBalance entity
- Admin bonus granting endpoint
- Bonus expiration tracking
- Bonus usage in payment priority
```

### **2. Implement Payment Priority:**
```typescript
// In promotion.service.ts or payment.service.ts:
async deductPayment(amount: number) {
  // 1. Try package balance
  // 2. Try bonus balance
  // 3. Try main balance
  // 4. If insufficient, throw error
}
```

### **3. Integrate Payment Gateway:**
- Add payment provider (Stripe, PayPal, local gateway)
- Handle payment callbacks
- Update package status on payment success

---

## ✅ **Summary**

**To get a package:**
1. ✅ Navigate to `/packages` or `/cabinet?tab=packages`
2. ✅ Select your entity type
3. ✅ Choose a package
4. ✅ Click "Satın al" (Purchase)
5. ⏳ Complete payment (currently mock, will be real payment gateway)
6. ✅ Package activates and balances are added

**Current Status:**
- ✅ Package purchase flow: **WORKING**
- ✅ Personal account top-up: **WORKING**
- ⏳ Payment integration: **PENDING**
- ⏳ Bonus system: **PENDING**
- ⏳ Payment priority: **PENDING**

---

**Last Updated:** January 23, 2026
