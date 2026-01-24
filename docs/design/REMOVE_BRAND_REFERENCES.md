# Remove Brand References - Important Security Note

## ⚠️ **CRITICAL: Never Use Competitor Brand Names in Code**

### **Why This Is Dangerous:**
- Legal issues (trademark infringement)
- Accidental brand exposure in production
- Professional appearance issues
- SEO problems

### **What to Use Instead:**

**Instead of:** `bina.az`
**Use:**
- "industry standard"
- "competitor platform"
- "market leader"
- "reference platform"
- Generic descriptions

**Instead of:** `sales@bina.az`
**Use:**
- `sales@yourdomain.com`
- `business@yourdomain.com`
- Application form (preferred)

---

## ✅ **Files Already Fixed:**

1. ✅ `apps/public/src/modules/packages/components/TopUpModal.tsx`
   - Removed: "bina.az-ın İstifadəçi razılaşmasını"
   - Changed to: "İstifadəçi razılaşmasını"

2. ✅ `apps/public/src/app/business/apply/page.tsx`
   - No brand references (clean)

3. ✅ Documentation files updated

---

## 📋 **Remaining Files to Review:**

### **Code Comments (Low Priority - But Should Fix):**
- `apps/api/src/packages/packages.service.ts` - Comment only
- `apps/api/src/agencies/public-agencies.controller.ts` - Comment only
- `apps/api/src/listings/services/*.ts` - Comments only

**Action:** Replace with generic terms like "industry standard" or "market practice"

### **Documentation Files (Reference Only):**
- All files in `docs/design/` and `docs/research/`
- These are internal documentation, but should be updated for consistency

**Action:** Replace with generic terms when possible

---

## 🔍 **Search Pattern:**

To find remaining references:
```bash
grep -r "bina\.az\|bina-az\|binaaz" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx"
```

---

## ✅ **Best Practices Going Forward:**

1. **Never mention competitor brands in:**
   - User-facing text
   - Production code
   - API responses
   - Error messages
   - UI components

2. **Use generic terms:**
   - "Industry standard"
   - "Market practice"
   - "Best practice"
   - "Reference implementation"

3. **For documentation:**
   - Use generic descriptions
   - Focus on functionality, not brand
   - Use "competitor analysis" format

---

**Status:** ✅ **User-facing references removed**

**Last Updated:** January 23, 2026
