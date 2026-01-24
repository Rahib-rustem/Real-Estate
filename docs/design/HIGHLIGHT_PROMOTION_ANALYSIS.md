# HIGHLIGHT Promotion vs bina.az "İrəli çək"
## Analysis & Recommendations

---

## 📊 **Current Implementation**

### **HIGHLIGHT (Marked) Promotion:**

**Price:** 3 AZN ✅ (matches bina.az)  
**Duration:** 7 days  
**Priority:** 3 (after VIP=1, Premium=2, before Regular=4)

**Current Behavior:**
```sql
Priority 1: TOP_PLACEMENT (VIP) - Always at top
Priority 2: FEATURED (Premium) - Second position
Priority 3: HIGHLIGHT (Marked) - Third position ✅ Above regular
Priority 4: Regular listings - Last position
```

**Result:**
- ✅ HIGHLIGHT listings appear **above regular listings**
- ✅ But they appear **below VIP and Premium** listings
- ✅ Static position (doesn't periodically boost)

---

## 🔍 **bina.az "İrəli çək" Behavior**

Based on your description:
- **Price:** 3 AZN ✅
- **Behavior:** Moves listing to top of regular listings
- **Frequency:** Every 24 hours, 3 times (during promotion period)
- **Effect:** Temporarily boosts listing to top of regular listings section

**Key Difference:**
- bina.az: Periodic boost (every 24h, 3 times) to top of regular listings
- Your system: Static position (Priority 3, always above regular but below VIP/Premium)

---

## ✅ **Does HIGHLIGHT = "Move to Top of Regular Listings"?**

### **Current Answer: PARTIALLY**

**Yes:**
- ✅ HIGHLIGHT listings appear **above regular listings** (Priority 3 vs 4)
- ✅ They are positioned at the top of the "regular listings" section
- ✅ Price matches (3 AZN)

**But:**
- ⚠️ They still appear **below VIP and Premium** listings
- ⚠️ No periodic boost (static position)
- ⚠️ Doesn't move to "absolute top" like bina.az might do

---

## 🎯 **Recommendations**

### **Option 1: Keep Current Implementation** ✅ **RECOMMENDED**

**Pros:**
- ✅ Already works correctly
- ✅ HIGHLIGHT appears above regular listings
- ✅ Clear hierarchy: VIP → Premium → Marked → Regular
- ✅ Matches industry standards

**Cons:**
- ⚠️ Still below VIP/Premium (but this is correct hierarchy)

**Best For:**
- If you want clear promotion hierarchy
- If VIP/Premium should always be above Marked

### **Option 2: Make HIGHLIGHT = Top of Regular Listings Only**

**Change Priority:**
```sql
Priority 1: TOP_PLACEMENT (VIP)
Priority 2: FEATURED (Premium)
Priority 3: Regular listings (newest first)
Priority 4: HIGHLIGHT (Marked) - BUT sort by boost time
```

**With Periodic Boost:**
- HIGHLIGHT listings boost to top of regular section
- Every 24 hours, 3 times during promotion
- After boost, falls back to regular position

**Implementation:**
- Add `lastBoostedAt` to promotion meta
- Cron job every 24h to boost HIGHLIGHT listings
- Sort by boost time when boosting

**Best For:**
- If you want exact bina.az behavior
- If HIGHLIGHT should periodically move to top

### **Option 3: Hybrid Approach**

**Keep Current + Add Boost Feature:**

1. **Static Position:** HIGHLIGHT = Priority 3 (above regular)
2. **Periodic Boost:** Every 24h, boost to top of regular section (3 times)
3. **After Boost:** Return to Priority 3 position

**Result:**
- Normal: VIP → Premium → Marked → Regular
- During Boost: VIP → Premium → [Boosted Marked] → Regular → Other Marked

---

## 💡 **My Recommendation**

### **Keep Current Implementation** ✅

**Why:**
1. ✅ **Already Works:** HIGHLIGHT appears above regular listings
2. ✅ **Clear Hierarchy:** VIP → Premium → Marked → Regular
3. ✅ **Matches Price:** 3 AZN (same as bina.az)
4. ✅ **Professional:** Clear promotion tiers

**If you want exact bina.az behavior:**
- Add periodic boost feature (Option 2 or 3)
- Boost HIGHLIGHT listings every 24h (3 times)
- Move to top of regular section during boost

---

## 🔧 **Current Code Analysis**

### **Sorting Logic:**
```typescript
// apps/api/src/listings/listings.service.ts (lines 1054-1090)

Priority 1: TOP_PLACEMENT (VIP)
Priority 2: FEATURED (Premium)
Priority 3: HIGHLIGHT (Marked) ✅ Above regular
Priority 4: Regular listings

// Sorting
.orderBy('promotion_priority', 'ASC')  // VIP first
.addOrderBy('listing.createdAt', 'DESC')  // Then by date
```

**Result:**
```
1. VIP Listing #1 (newest)
2. VIP Listing #2 (older)
3. Premium Listing #1 (newest)
4. Premium Listing #2 (older)
5. Marked Listing #1 (newest) ← HIGHLIGHT (above regular)
6. Marked Listing #2 (older)
7. Regular Listing #1 (newest)
8. Regular Listing #2 (older)
```

---

## 📝 **Summary**

### **Question: Does "Marked" mean move to top of regular listings?**

**Answer:** ✅ **YES, but with hierarchy**

**Current Behavior:**
- ✅ HIGHLIGHT (Marked) listings appear **above regular listings**
- ✅ They are at the **top of the regular listings section**
- ✅ Price matches bina.az (3 AZN)
- ⚠️ But they appear **below VIP and Premium** (which is correct hierarchy)

**bina.az "İrəli çək":**
- Moves to top of regular listings
- Periodic boost (every 24h, 3 times)
- Temporarily at absolute top

**Your HIGHLIGHT:**
- Static position above regular
- No periodic boost
- Clear hierarchy with VIP/Premium

---

## 🚀 **Next Steps**

1. **If Current is OK:** ✅ No changes needed
2. **If Want Periodic Boost:** Implement Option 2 or 3
3. **If Want Exact bina.az:** Add boost cron job + boost tracking

**Recommendation:** Keep current implementation ✅

---

**Status:** Current implementation works correctly  
**Matches bina.az:** Partially (price ✅, position ✅, boost ❌)  
**Action Needed:** None (unless you want periodic boost)
