# Package System - Complete User Flow
## How Users Get Packages and Use Them (Matching bina.az)

---

## 🎯 **Understanding the Flow**

### **Two Main Concepts:**

1. **Şəxsi hesab (Personal Account):**
   - User's wallet/balance
   - Can be topped up with money
   - Used to pay for services (packages, promotions, listings)
   - Shows transaction history

2. **Paketlər və yerləşdirmələr (Packages and Placements):**
   - **Packages:** Subscription packages (monthly subscriptions)
   - **Placements:** Individual promotions (VIP, Premium, Highlight)
   - Shows active packages and active promotions

---

## 🔄 **Complete User Journey**

### **Scenario 1: User Wants to Buy a Package**

#### **Step 1: Navigate to Packages**

**Option A: From Cabinet**
```
1. User logs in
2. Goes to /cabinet
3. Clicks "Paketlər" tab
4. Sees: "Sizin hələki elan paketiniz yoxdur"
5. Clicks "Paket al" button
6. → Navigates to /packages page
```

**Option B: Direct Navigation**
```
1. User goes directly to /packages
2. → Sees package selection page
```

---

#### **Step 2: Select Package Type**

**On `/packages` page:**
- User sees two options:
  - **Yaşayış Kompleksi** (Residential Complex)
  - **Agentlik** (Agency)
- User clicks on their type
- → Packages for that type are shown

---

#### **Step 3: Select and Purchase Package**

**User sees:**
- Grid of available packages (Basic, Silver, Gold, Platinum)
- Each package shows:
  - Price
  - Service balance
  - Listing balance (for agencies)
  - Discount percentage
  - Features

**User actions:**
1. Clicks on a package to select it
2. Clicks "Satın al" (Purchase) button
3. Confirms purchase in modal
4. Package is purchased (payment integration needed)

---

#### **Step 4: View Package in Cabinet**

**After purchase:**
1. User is redirected to `/cabinet?tab=packages`
2. Sees:
   - **Active Package:** Package details, dates, days remaining
   - **Balances:** Service balance and listing balance
   - **Package History:** All previous packages

---

### **Scenario 2: User Has Active Package**

**In Cabinet → "Paketlər" tab:**

**User sees:**
1. **Balances Section:**
   - Service balance (e.g., 300.00 ₼)
   - Listing balance (e.g., 75 / 75 listings)

2. **Packages & Promotions Tabs:**
   - **"Paketlər" Tab:**
     - Active package card
     - Package details
     - Days remaining
     - Package history
   
   - **"Yerləşdirmələr" Tab:**
     - Active promotions (VIP, Premium, Marked)
     - Promotion history

---

## 📍 **Where to Get Information**

### **1. Available Packages (To Buy)**

**Location:** `/packages` page  
**API:** `GET /api/packages?type=residential_complex` or `?type=agency`  
**Shows:**
- All available packages
- Pricing
- Features
- Balances included

**How to Access:**
- Direct URL: `/packages`
- From Cabinet: Click "Paket al" button

---

### **2. User's Packages (Owned)**

**Location:** `/cabinet` → "Paketlər" tab → "Paketlər" sub-tab  
**API:** `GET /api/packages/my-packages/all`  
**Shows:**
- All user's packages (active, expired, pending)
- Package history
- Package details

**How to Access:**
- Go to `/cabinet`
- Click "Paketlər" tab
- See "Paketlər" sub-tab (default)

---

### **3. Active Package**

**Location:** `/cabinet` → "Paketlər" tab  
**API:** `GET /api/packages/my-packages/active`  
**Shows:**
- Currently active package
- Start/end dates
- Days remaining
- Initial balances

**How to Access:**
- Go to `/cabinet`
- Click "Paketlər" tab
- See active package at the top

---

### **4. Balances**

**Location:** `/cabinet` → "Paketlər" tab  
**API:**
- `GET /api/packages/balance/service` (service balance)
- `GET /api/packages/balance/listing` (listing balance, agencies)

**Shows:**
- Current service balance (for promotions)
- Current listing balance (for agencies)
- Last updated timestamp

**How to Access:**
- Go to `/cabinet`
- Click "Paketlər" tab
- See balances section

---

## 🎨 **UI Flow Diagram**

```
┌─────────────────────────────────────────┐
│         User Logs In                     │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│         /cabinet                         │
│  ┌───────────────────────────────────┐  │
│  │  Şəxsi kabinet Tab                 │  │
│  │  - Statistics                      │  │
│  │  - Transaction History             │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  Paketlər Tab                      │  │
│  │  - Balances                        │  │
│  │  - Packages & Promotions            │  │
│  │  - "Paket al" button (if no pkg)   │  │
│  └───────────┬────────────────────────┘  │
└──────────────┼──────────────────────────┘
               │
               │ (if no package)
               ▼
┌─────────────────────────────────────────┐
│         /packages                         │
│  ┌───────────────────────────────────┐  │
│  │  Select Package Type               │  │
│  │  - Residential Complex             │  │
│  │  - Agency                          │  │
│  └───────────┬────────────────────────┘  │
│              │                             │
│              ▼                             │
│  ┌───────────────────────────────────┐  │
│  │  View Packages                     │  │
│  │  - Select package                  │  │
│  │  - Click "Satın al"                │  │
│  │  - Confirm purchase                │  │
│  └───────────┬────────────────────────┘  │
└──────────────┼──────────────────────────┘
               │
               │ (after purchase)
               ▼
┌─────────────────────────────────────────┐
│         /cabinet?tab=packages             │
│  ┌───────────────────────────────────┐  │
│  │  See Active Package                 │  │
│  │  - Package details                  │  │
│  │  - Balances                         │  │
│  │  - Days remaining                   │  │
│  └───────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

---

## ✅ **Current Implementation**

### **✅ What's Working:**

1. ✅ **Packages Purchase Page** (`/packages`)
   - Package type selection
   - Package listing
   - Package selection
   - Purchase flow

2. ✅ **Packages Tab in Cabinet**
   - Active package display
   - Balance display
   - Package history
   - "Paket al" button

3. ✅ **Packages & Promotions View**
   - Tabs for packages and promotions
   - Empty state with "Paket al" button
   - Package status display

4. ✅ **Navigation**
   - "Paket al" button navigates to `/packages`
   - Back button on packages page
   - Redirect after purchase

---

## 🔍 **Answering Your Questions**

### **Q: How to get packages?**

**A:** Two ways:
1. **From Cabinet:**
   - Go to `/cabinet` → "Paketlər" tab
   - Click "Paket al" button
   - → Navigate to `/packages`

2. **Direct:**
   - Go to `/packages` page
   - Select package type
   - Select and purchase package

---

### **Q: How to get information about packages?**

**A:** Information is available in:
1. **Available Packages:** `/packages` page
2. **User's Packages:** `/cabinet` → "Paketlər" tab
3. **Active Package:** `/cabinet` → "Paketlər" tab (top section)
4. **Balances:** `/cabinet` → "Paketlər" tab (balances section)

---

### **Q: What about "Şəxsi hesab" (Personal Account)?**

**A:** Currently, we show:
- **"Şəxsi hesab"** in statistics (placeholder: 0,00 ₼)
- **Service balance** from packages (working)

**Note:** Full personal account (wallet) system needs to be implemented separately. This would include:
- Wallet balance entity
- Top-up functionality
- Transaction history for personal account

---

## 📝 **Summary**

**Flow is now clear and implemented:**

1. ✅ Users can navigate to `/packages` to buy packages
2. ✅ Users can see packages in `/cabinet` → "Paketlər" tab
3. ✅ Users can see balances and active package
4. ✅ "Paket al" button guides users to purchase page
5. ✅ Packages & Promotions view matches bina.az structure

**The confusion is resolved!** Users now have a clear path to:
- Find packages (`/packages` page)
- Purchase packages (purchase flow)
- View packages (cabinet tab)
- See balances (cabinet tab)

---

**Status:** ✅ **FLOW CLARIFIED AND IMPLEMENTED**
