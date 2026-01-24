# bina.az Cabinet Flow Analysis
## Understanding the Package System Flow

---

## 📋 **bina.az Cabinet Structure**

Based on your description, bina.az has this structure in the cabinet:

### **1. Şəxsi kabinet (Personal Cabinet) Tab**

**Sections:**
- **Statistika (Statistics)**
  - Şəxsi hesab: 0,00 AZN (Personal account balance)
  - Ödənişli elan balansı: 0 (Paid listing balance)
  - Elan statistikası: 0 (Listing statistics)
    - Hazırda saytda: 1 (Currently on site)
    - Qəbul olunmayan: 0 (Rejected)
    - Vaxtı bitmiş: 0 (Expired)

- **Əməliyyat tarixçəsi (Transaction History)**
  - Tabs: "Bütün əməliyyatlar", "Şəxsi hesab", "Paketlər və yerləşdirmələr"
  
  - **"Şəxsi hesab" Tab:**
    - Shows personal account transaction history
    - Message: "Hal hazırda sizin əməliyyatınız yoxdur"
    - "Burada sizin şəxsi hesab üzrə əməliyyat tarixçəniz göstəriləcək"
  
  - **"Paketlər və yerləşdirmələr" Tab:**
    - Shows packages and placements (promotions)
    - Message: "Sizin hələki elan paketiniz yoxdur"
    - "Burada yerləşdirmələr və elan paketləriniz əks olunacaq"

---

## 🔍 **Understanding the Flow**

### **Key Concepts:**

1. **Şəxsi hesab (Personal Account):**
   - This is a **wallet/balance** that users can top up
   - Used for paying for services (promotions, listings, etc.)
   - Shows transaction history of all payments

2. **Paketlər və yerləşdirmələr (Packages and Placements):**
   - **Packages:** Subscription packages (like we implemented)
   - **Placements:** Individual promotions (VIP, Premium, Highlight)
   - Shows both active packages and active promotions

3. **How to Get Packages:**
   - Users need to **purchase packages** from a separate page or section
   - Packages are not automatically assigned
   - Users can buy packages using their "Şəxsi hesab" balance or direct payment

---

## 💡 **Recommended Implementation**

### **Option 1: Separate Packages Page (Recommended)**

Create a dedicated `/packages` page where users can:
1. View all available packages
2. Compare packages
3. Purchase packages
4. See package details

**Flow:**
```
Cabinet → "Paketlər" tab → Shows active packages
  OR
Header Menu → "Paketlər" → Purchase page → Select & Buy
```

### **Option 2: Purchase from Cabinet**

Add a "Paket al" (Buy Package) button in the cabinet that:
1. Opens a modal or navigates to packages page
2. Shows available packages
3. Allows purchase

---

## 🎯 **What We Need to Add**

### **1. Personal Account Balance (Şəxsi hesab)**

This is different from package service balance:
- **Personal Account:** User's wallet (can be topped up)
- **Service Balance:** Pre-paid credits from packages

**We need:**
- Personal account balance entity
- Top-up functionality
- Transaction history for personal account

### **2. Packages Purchase Page**

A dedicated page where users can:
- Browse all packages
- Compare packages
- Purchase packages
- See package details

### **3. Packages & Placements View**

In cabinet, show:
- Active packages
- Active promotions (placements)
- Package history
- Promotion history

---

## 📊 **Current Implementation vs bina.az**

| Feature | bina.az | Our Implementation | Status |
|---------|---------|-------------------|--------|
| **Personal Account Balance** | ✅ Yes | ❌ No | ⏳ Need to add |
| **Package Service Balance** | ✅ Yes | ✅ Yes | ✅ Complete |
| **Packages Tab in Cabinet** | ✅ Yes | ✅ Yes | ✅ Complete |
| **Packages Purchase Page** | ✅ Yes | ❌ No | ⏳ Need to add |
| **Transaction History** | ✅ Yes | ✅ Partial | ⏳ Need to enhance |
| **Packages & Placements View** | ✅ Yes | ⏳ Partial | ⏳ Need to enhance |

---

## 🚀 **Recommended Next Steps**

### **Step 1: Create Packages Purchase Page**
- Create `/packages` route
- Show all available packages
- Allow comparison
- Purchase flow

### **Step 2: Add Personal Account Balance**
- Create wallet/balance system
- Top-up functionality
- Transaction history

### **Step 3: Enhance Cabinet View**
- Show packages and promotions together
- Add "Buy Package" button
- Link to packages page

---

## 📝 **Implementation Plan**

### **Phase 1: Packages Purchase Page**
1. Create `/packages` route
2. Create packages listing page
3. Add purchase flow
4. Add navigation from cabinet

### **Phase 2: Personal Account**
1. Create wallet/balance entity
2. Add top-up functionality
3. Add transaction history
4. Integrate with payments

### **Phase 3: Enhanced Cabinet**
1. Combine packages and promotions view
2. Add "Buy Package" button
3. Show transaction history tabs
4. Link everything together

---

**Question for you:** Would you like me to:
1. Create a dedicated `/packages` purchase page?
2. Add personal account balance system?
3. Enhance the cabinet to show packages and promotions together?

Let me know which one you'd like to start with!
