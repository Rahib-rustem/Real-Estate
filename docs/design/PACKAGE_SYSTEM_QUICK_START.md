# Package System - Quick Start Guide
## Get Started in 5 Minutes

---

## 🚀 **Quick Setup**

### **Step 1: Run Database Migration**

```bash
npm run db:migrate
```

This will create:
- `packages` table
- `user_packages` table
- `service_balances` table
- `listing_balances` table

### **Step 2: Seed Packages**

```bash
npm run ts-node apps/api/scripts/seed-packages.ts
```

This will create 8 packages:
- 4 Residential Complex packages (Basic, Silver, Gold, Platinum)
- 4 Agency packages (Basic, Silver, Gold, Platinum)

### **Step 3: Verify**

Check API:
```bash
# Get all packages
curl http://localhost:9002/packages

# Get residential complex packages
curl http://localhost:9002/packages?type=residential_complex

# Get agency packages
curl http://localhost:9002/packages?type=agency
```

---

## 📋 **Package Purchase Example**

### **1. Purchase Package (Residential Complex)**

```bash
POST /packages/purchase
Authorization: Bearer <token>

{
  "packageId": "<package-id>",
  "entityType": "residential_complex",
  "entityId": "<complex-id>",
  "paymentRef": "payment_123456"
}
```

**Response:**
```json
{
  "id": "...",
  "userId": "...",
  "packageId": "...",
  "entityType": "residential_complex",
  "entityId": "...",
  "startDate": "2026-01-23T...",
  "endDate": "2026-02-22T...",
  "status": "active",
  "serviceBalanceInitial": 300,
  "activatedAt": "2026-01-23T..."
}
```

### **2. Check Balance**

```bash
GET /packages/balance/service?entityType=residential_complex&entityId=<complex-id>
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": "...",
  "userId": "...",
  "entityType": "residential_complex",
  "entityId": "...",
  "balance": 300.00,
  "lastUpdated": "2026-01-23T..."
}
```

### **3. Purchase Promotion with Balance**

When purchasing a promotion, the system will:
1. Check for active package
2. Calculate discount (if applicable)
3. Use service balance if available
4. Create promotion

---

## 💡 **Key Features**

### **✅ Package Stacking**

If you purchase a new package while one is active:
- Components accumulate (balances add up)
- Duration extends if new package has longer duration
- Old package continues until new one starts

### **✅ Automatic Discounts**

When you have an active package:
- Silver: 10% discount on promotions
- Gold: 15% discount on promotions
- Platinum: 20% discount on promotions

### **✅ Balance Management**

- Service balance: Pre-paid credits for promotions
- Listing balance: Pre-paid quota for agency listings
- Balances reset when package expires

---

## 🎯 **Package Features**

### **Residential Complex Packages Include:**
- ✅ Branded page in Residential Complexes section
- ✅ "Kompleks" badge on listing cards
- ✅ Agency page in Agencies section
- ✅ Dedicated row in search results
- ✅ Service balance (for promotions)
- ✅ Discounts (Silver/Gold/Platinum)
- ✅ Personal support service

### **Agency Packages Include:**
- ✅ Branded page in Agencies section
- ✅ "Agentlik" badge on listing cards
- ✅ Service balance (for promotions)
- ✅ Listing balance (pre-paid quota)
- ✅ Discounts (Gold/Platinum)
- ✅ Personal support service

---

## 📊 **Package Comparison**

### **Residential Complexes:**

| Feature | Basic | Silver | Gold | Platinum |
|---------|-------|--------|------|----------|
| **Price** | 600 AZN | 1000 AZN | 1400 AZN | 1800 AZN |
| **Service Balance** | 300 AZN | 600 AZN | 1000 AZN | 1500 AZN |
| **Discount** | 0% | 10% | 15% | 20% |
| **Duration** | 30 days | 30 days | 30 days | 30 days |

### **Agencies:**

| Feature | Basic | Silver | Gold | Platinum |
|---------|-------|--------|------|----------|
| **Price** | 300 AZN | 500 AZN | 1000 AZN | 1500 AZN |
| **Service Balance** | 150 AZN | 250 AZN | 500 AZN | 1000 AZN |
| **Listing Balance** | 75 | 150 | 400 | 500 |
| **Discount** | 0% | 0% | 10% | 15% |
| **Duration** | 30 days | 30 days | 30 days | 30 days |

---

## 🔄 **Cron Jobs**

### **Automatic Processes:**

1. **Package Expiration** (every 5 minutes)
   - Finds expired packages
   - Resets balances
   - Updates status

2. **Package Activation** (every 5 minutes)
   - Activates scheduled packages
   - Initializes balances

---

## ✅ **Status**

**Implementation:** ✅ **COMPLETE**  
**Testing:** ⏳ **PENDING**  
**Ready for:** Production use (after testing)

---

**Next:** Run migration and seed packages to start using the system!
