# Package System Flow Explanation
## How Users Get Packages and Use Them

---

## 🔄 **Complete User Flow**

### **Step 1: User Wants to Buy a Package**

**Option A: From Cabinet**
1. User goes to `/cabinet`
2. Clicks "Paketlər" tab
3. Sees "Sizin hələki elan paketiniz yoxdur" message
4. Clicks "Paket al" button
5. Navigates to `/packages` page

**Option B: Direct Navigation**
1. User goes directly to `/packages` page
2. Selects package type (Residential Complex or Agency)
3. Views available packages

---

### **Step 2: Package Purchase Page (`/packages`)**

**What User Sees:**
- All available packages for selected type
- Package comparison (tier, price, features)
- Package selection
- Purchase button

**User Actions:**
1. Selects a package
2. Clicks "Satın al" (Purchase)
3. Confirms purchase in modal
4. Package is purchased (payment integration needed)

---

### **Step 3: After Purchase**

**What Happens:**
1. Package is created with status "pending" or "active"
2. Service balance is initialized
3. Listing balance is initialized (for agencies)
4. User is redirected to `/cabinet?tab=packages`

**What User Sees in Cabinet:**
- Active package status
- Service balance
- Listing balance (if agency)
- Package details (start date, end date, days remaining)

---

## 📊 **Cabinet Structure (Matching bina.az)**

### **Şəxsi kabinet Tab:**

**Statistics Section:**
- **Şəxsi hesab:** Personal wallet balance (0,00 AZN) - *We need to add this*
- **Ödənişli elan balansı:** Service balance from packages (shows package balance)
- **Elan statistikası:** Listing statistics

**Transaction History Section:**
- Tabs: "Bütün əməliyyatlar", "Şəxsi hesab", "Paketlər və yerləşdirmələr"
  - **"Şəxsi hesab" Tab:** Personal account transactions
  - **"Paketlər və yerləşdirmələr" Tab:** Package and promotion transactions

---

### **Paketlər Tab (Our Implementation):**

**What's Shown:**
1. **Balances Section:**
   - Service balance (from active package)
   - Listing balance (for agencies)

2. **Packages & Promotions Tabs:**
   - **"Paketlər" Tab:**
     - Active package (if exists)
     - Package history
     - "Paket al" button (if no active package)
   
   - **"Yerləşdirmələr" Tab:**
     - Active promotions (VIP, Premium, Marked)
     - Promotion history

---

## 🎯 **Key Differences: bina.az vs Our Implementation**

| Feature | bina.az | Our Implementation | Notes |
|---------|---------|-------------------|-------|
| **Personal Account (Şəxsi hesab)** | ✅ Wallet balance | ❌ Not implemented | Need to add wallet system |
| **Package Service Balance** | ✅ Yes | ✅ Yes | ✅ Working |
| **Packages Purchase Page** | ✅ Separate page | ✅ `/packages` page | ✅ Created |
| **Packages in Cabinet** | ✅ Shows in "Paketlər və yerləşdirmələr" | ✅ Shows in "Paketlər" tab | ✅ Working |
| **Promotions in Cabinet** | ✅ Shows in same tab | ⏳ Placeholder | ⏳ Need to add |

---

## 💡 **How to Get Packages - User Guide**

### **Method 1: From Cabinet (Recommended)**

1. **Login** to the platform
2. Go to **Cabinet** (`/cabinet`)
3. Click **"Paketlər"** tab
4. If no active package:
   - See message: "Sizin hələki elan paketiniz yoxdur"
   - Click **"Paket al"** button
   - Navigate to `/packages` page
5. Select package type and purchase

### **Method 2: Direct Navigation**

1. Go directly to **`/packages`** page
2. Select package type (Residential Complex or Agency)
3. View all available packages
4. Select and purchase

---

## 🔍 **Information Flow**

### **Where to Get Package Information:**

1. **Available Packages:**
   - **Location:** `/packages` page
   - **API:** `GET /api/packages?type=residential_complex` or `?type=agency`
   - **Shows:** All packages with pricing, features, balances

2. **User's Packages:**
   - **Location:** `/cabinet` → "Paketlər" tab
   - **API:** `GET /api/packages/my-packages/all`
   - **Shows:** All user's packages (active, expired, pending)

3. **Active Package:**
   - **Location:** `/cabinet` → "Paketlər" tab → "Paketlər" sub-tab
   - **API:** `GET /api/packages/my-packages/active`
   - **Shows:** Currently active package with details

4. **Balances:**
   - **Location:** `/cabinet` → "Paketlər" tab
   - **API:** 
     - `GET /api/packages/balance/service` (service balance)
     - `GET /api/packages/balance/listing` (listing balance, agencies)
   - **Shows:** Current balances from active package

---

## 📝 **Current Implementation Status**

### **✅ What's Working:**

1. ✅ **Packages Purchase Page** (`/packages`)
   - Shows all packages
   - Package selection
   - Purchase flow (needs payment integration)

2. ✅ **Packages Tab in Cabinet**
   - Shows active package
   - Shows balances
   - Shows package history
   - "Paket al" button when no package

3. ✅ **API Endpoints**
   - All package endpoints working
   - Balance endpoints working

### **⏳ What's Missing:**

1. ⏳ **Personal Account (Şəxsi hesab)**
   - Wallet/balance system
   - Top-up functionality
   - Transaction history for personal account

2. ⏳ **Promotions View**
   - Show active promotions in "Yerləşdirmələr" tab
   - Promotion history

3. ⏳ **Payment Integration**
   - Payment gateway
   - Payment callbacks
   - Package activation on payment success

---

## 🚀 **Quick Start Guide for Users**

### **To Purchase a Package:**

1. **Navigate to Packages:**
   - Option A: Go to `/cabinet` → Click "Paketlər" tab → Click "Paket al"
   - Option B: Go directly to `/packages`

2. **Select Package Type:**
   - Choose "Yaşayış Kompleksi" or "Agentlik"

3. **Select Package:**
   - View all available packages
   - Compare features and pricing
   - Click on a package to select it

4. **Purchase:**
   - Click "Satın al" button
   - Confirm in modal
   - Package is purchased (payment integration needed)

5. **View Package:**
   - Go to `/cabinet` → "Paketlər" tab
   - See active package
   - See balances
   - See package details

---

## ✅ **Summary**

**Flow is now clear:**
1. ✅ Users can navigate to `/packages` to buy packages
2. ✅ Users can see packages in `/cabinet` → "Paketlər" tab
3. ✅ Users can see balances and active package
4. ✅ "Paket al" button guides users to purchase page

**Next Steps:**
- Add payment integration
- Add personal account (wallet) system
- Add promotions view in cabinet

---

**Status:** ✅ **FLOW CLARIFIED AND IMPLEMENTED**
