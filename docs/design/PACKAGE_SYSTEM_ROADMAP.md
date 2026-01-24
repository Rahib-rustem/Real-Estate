# Package System Implementation Roadmap
## Step-by-Step Development Plan

---

## 🎯 **Project Overview**

**Goal:** Implement bina.az-style Package (Paket) system for Residential Complexes and Agencies.

**Timeline:** 6-8 weeks (MVP: 4-5 weeks)

**Status:** 🚀 **Starting Implementation**

---

## 📋 **Implementation Phases**

### **Phase 1: Foundation (Week 1-2)** ⭐ **IN PROGRESS**

**Goal:** Create database entities and migrations

#### **Step 1.1: Package Entity** ✅ **STARTING**
- Create `Package` entity
- Define package tiers (Basic, Silver, Gold, Platinum)
- Define package types (residential_complex, agency)
- Add pricing, duration, features

#### **Step 1.2: UserPackage Entity**
- Create `UserPackage` subscription entity
- Link to users, complexes, or agencies
- Track activation, expiration, status

#### **Step 1.3: Balance Entities**
- Create `ServiceBalance` entity (credits)
- Create `ListingBalance` entity (quota)
- Link to packages and users

#### **Step 1.4: Database Migration**
- Create migration file
- Add indexes
- Add foreign keys

**Deliverables:**
- ✅ Package entity
- ✅ UserPackage entity
- ✅ ServiceBalance entity
- ✅ ListingBalance entity
- ✅ Database migration

---

### **Phase 2: Core Services (Week 2-3)**

**Goal:** Build business logic and services

#### **Step 2.1: PackageService**
- CRUD operations for packages
- Package definitions (pre-configured packages)
- Package lookup and validation

#### **Step 2.2: UserPackageService**
- Package purchase flow
- Package activation
- Package expiration handling
- Package stacking logic

#### **Step 2.3: BalanceService**
- Balance initialization
- Balance deduction
- Balance tracking
- Balance expiration

#### **Step 2.4: Discount Integration**
- Integrate discounts into PromotionService
- Calculate discounted prices
- Apply package discounts

**Deliverables:**
- ✅ PackageService
- ✅ UserPackageService
- ✅ BalanceService
- ✅ Discount system integration

---

### **Phase 3: Business Logic (Week 3-4)**

**Goal:** Implement package purchase and management

#### **Step 3.1: Package Purchase Flow**
- Package selection
- Payment processing integration
- Package activation
- Balance initialization

#### **Step 3.2: Package Activation/Deactivation**
- Automatic activation on purchase
- Automatic deactivation on expiration
- Manual activation/deactivation (admin)

#### **Step 3.3: Package Stacking**
- Multiple package support
- Component accumulation
- Duration handling

#### **Step 3.4: Cron Jobs**
- Package expiration checker
- Balance expiration handler
- Notification system

**Deliverables:**
- ✅ Purchase flow
- ✅ Activation/deactivation
- ✅ Package stacking
- ✅ Cron jobs

---

### **Phase 4: API & Admin (Week 4-5)**

**Goal:** Create API endpoints and admin tools

#### **Step 4.1: Package API Endpoints**
- GET /packages (list available packages)
- GET /packages/:id (package details)
- POST /packages/purchase (purchase package)
- GET /packages/my-packages (user's packages)
- GET /packages/balance (check balances)

#### **Step 4.2: Admin API Endpoints**
- GET /admin/packages (all packages)
- POST /admin/packages (create package)
- PUT /admin/packages/:id (update package)
- GET /admin/user-packages (all subscriptions)
- POST /admin/user-packages/:id/activate (manual activation)

#### **Step 4.3: Frontend Integration**
- Package selection UI
- Package purchase flow
- Balance display
- Package management dashboard

**Deliverables:**
- ✅ REST API endpoints
- ✅ Admin API endpoints
- ✅ Frontend integration (basic)

---

### **Phase 5: Testing & Polish (Week 5-6)**

**Goal:** Testing, bug fixes, and documentation

#### **Step 5.1: Unit Tests**
- Package service tests
- Balance service tests
- Discount calculation tests

#### **Step 5.2: Integration Tests**
- Package purchase flow
- Balance deduction
- Package expiration

#### **Step 5.3: Documentation**
- API documentation
- User guide
- Admin guide

**Deliverables:**
- ✅ Test coverage
- ✅ Documentation
- ✅ Bug fixes

---

## 🏗️ **Technical Architecture**

### **Database Schema:**

```
packages
├── id (uuid)
├── type (enum: residential_complex | agency)
├── tier (enum: basic | silver | gold | platinum)
├── name (string)
├── name_az (string)
├── price (decimal)
├── duration_days (int: 30, 60, 90)
├── service_balance (decimal) - AZN credits
├── listing_balance (int) - For agencies only
├── discount_percent (int: 0, 10, 15, 20)
├── features (jsonb) - List of features
├── is_active (boolean)
└── created_at, updated_at

user_packages
├── id (uuid)
├── user_id (uuid) - FK to customers
├── package_id (uuid) - FK to packages
├── entity_type (enum: residential_complex | agency)
├── entity_id (uuid) - Complex ID or Agency ID
├── start_date (timestamp)
├── end_date (timestamp)
├── status (enum: active | expired | pending | cancelled)
├── service_balance_initial (decimal)
├── listing_balance_initial (int)
└── created_at, updated_at

service_balances
├── id (uuid)
├── user_id (uuid) - FK to customers
├── entity_type (enum: residential_complex | agency)
├── entity_id (uuid)
├── balance (decimal) - Current balance in AZN
├── last_updated (timestamp)
└── created_at, updated_at

listing_balances
├── id (uuid)
├── agency_id (uuid) - FK to agencies
├── quota (int) - Total quota
├── used (int) - Used quota
├── last_updated (timestamp)
└── created_at, updated_at
```

---

## 📝 **Package Definitions**

### **Residential Complexes Packages:**

```typescript
const RESIDENTIAL_COMPLEX_PACKAGES = [
  {
    type: 'residential_complex',
    tier: 'basic',
    name: 'Basic Package',
    nameAz: 'Əsas Paket',
    price: 600,
    durationDays: 30,
    serviceBalance: 300,
    discountPercent: 0,
    features: [
      'Branded page in Residential Complexes section',
      '"Kompleks" badge on listing cards',
      'Agency page in Agencies section',
      'Dedicated row in search results',
      'Personal support service'
    ]
  },
  // ... Silver, Gold, Platinum
];
```

### **Agency Packages:**

```typescript
const AGENCY_PACKAGES = [
  {
    type: 'agency',
    tier: 'basic',
    name: 'Basic Package',
    nameAz: 'Əsas Paket',
    price: 300,
    durationDays: 30,
    serviceBalance: 150,
    listingBalance: 75,
    discountPercent: 0,
    features: [
      'Branded page in Agencies section',
      '"Agentlik" badge on listing cards',
      'Personal support service'
    ]
  },
  // ... Silver, Gold, Platinum
];
```

---

## 🔄 **Package Purchase Flow**

```
1. User selects package
   ↓
2. System validates eligibility
   - Check if user has complex/agency
   - Check if complex/agency is active
   ↓
3. Process payment
   - Create transaction
   - Process payment (existing payment system)
   ↓
4. Create UserPackage subscription
   - Set start_date = now
   - Set end_date = now + duration_days
   - Set status = 'active'
   ↓
5. Initialize balances
   - Create ServiceBalance
   - Create ListingBalance (if agency)
   ↓
6. Activate package
   - Update complex/agency status
   - Apply badges
   ↓
7. Send confirmation
   - Email notification
   - Update user dashboard
```

---

## 💰 **Balance Usage Flow**

### **Service Balance (Promotions):**

```
1. User purchases promotion
   ↓
2. System checks active package
   ↓
3. Calculate price with discount
   - basePrice = PROMOTION_PRICING[type].price
   - discount = getPackageDiscount(userId)
   - finalPrice = basePrice * (1 - discount/100)
   ↓
4. Check ServiceBalance
   - If balance >= finalPrice: Use balance
   - Else: Require additional payment
   ↓
5. Deduct from balance
   - Update ServiceBalance
   - Create transaction record
   ↓
6. Create promotion
```

### **Listing Balance (Agencies):**

```
1. Agency creates listing
   ↓
2. System checks ListingBalance
   ↓
3. If quota available:
   - Use quota (deduct from used)
   - Listing created without per-listing fee
   ↓
4. If quota exhausted:
   - Use regular listing creation (with tier limits)
   - Or require package renewal
```

---

## 🎯 **Success Criteria**

### **Phase 1 (Foundation):**
- [x] All entities created
- [ ] Database migration successful
- [ ] Entities can be saved/retrieved

### **Phase 2 (Core Services):**
- [ ] PackageService working
- [ ] BalanceService working
- [ ] Discounts calculated correctly

### **Phase 3 (Business Logic):**
- [ ] Package purchase flow works
- [ ] Packages activate automatically
- [ ] Packages expire correctly

### **Phase 4 (API & Admin):**
- [ ] All API endpoints working
- [ ] Admin can manage packages
- [ ] Users can purchase packages

### **Phase 5 (Testing):**
- [ ] All tests passing
- [ ] Documentation complete
- [ ] Ready for production

---

## 🚀 **Next Steps**

1. ✅ **Create Package Entity** (Starting now)
2. Create UserPackage Entity
3. Create Balance Entities
4. Create Database Migration
5. Create PackageService
6. Create BalanceService
7. Integrate with existing systems

---

**Status:** 🚀 **Implementation Starting**  
**Current Phase:** Phase 1 - Foundation  
**Next Task:** Create Package Entity
