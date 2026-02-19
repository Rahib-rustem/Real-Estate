# Elanlar Section - Promoted Listings Logic

## Clear Answers to Your Questions

### Question 1: How many promoted listings can be in Elanlar section?

**Answer**: **ALL recently promoted listings** (no explicit count limit)

- **Regular listings**: ALL appear (no limit)
- **Promoted listings**: ALL that meet the criteria appear (no count limit)
- **Total**: Unlimited (paginated, 20 per page)

**Example**: If there are 50 promoted listings that were promoted in the last 30 days, and 8 are excluded (shown in VIP section), then **42 promoted listings** can appear in Elanlar section.

---

### Question 2: Which promoted listings can be in Elanlar section?

**Answer**: Only promoted listings that meet **ALL** of these criteria:

1. ✅ **Promoted within last 30 days**
   - `promotion.start_at >= NOW() - 30 days`
   - Promotion must have started recently

2. ✅ **Currently active promotion**
   - `promotion.status = 'active'`
   - `promotion.start_at < NOW()`
   - `promotion.end_at > NOW()`

3. ✅ **NOT already shown in VIP Elanlar section**
   - Excludes the 8 listings currently displayed in VIP section
   - Uses `excludeListingIds` filter

4. ✅ **Matches current filters**
   - City, category, price range, etc.

**Which promotion types appear?**
- ✅ **VIP (TOP_PLACEMENT)**: Only if promoted in last 30 days
- ✅ **Premium (FEATURED)**: Only if promoted in last 30 days  
- ✅ **Highlight**: Only if promoted in last 30 days
- ✅ **Regular**: ALL appear (no time restriction)

---

### Question 3: Why only PART of promoted listings appear in Elanlar section?

**Answer**: Because of **TIME-BASED FILTERING**

**The Logic**:
```
IF listing has active promotion:
    IF promotion started within last 30 days:
        ✅ SHOW in Elanlar section
    ELSE (promotion started >30 days ago):
        ❌ DO NOT SHOW in Elanlar section (even if still active)
ELSE (no promotion):
    ✅ SHOW in Elanlar section (regular listing)
```

**Why This Logic?**

1. **Keeps section fresh**: Only recently promoted listings appear
2. **Prevents old promotions from dominating**: Promotions older than 30 days don't appear
3. **Matches bina.az behavior**: "last Highlighted move top top of Elanlar section"
4. **Fair exposure**: New promotions get visibility, old ones don't clutter the section

**Example Scenario**:

- Total active promotions: 100
- Promoted in last 30 days: 30
- Shown in VIP section: 8
- **Result**: 22 promoted listings appear in Elanlar section (30 - 8 = 22)
- **Missing**: 70 promoted listings (promoted >30 days ago) do NOT appear

---

## Technical Implementation

### Frontend (`FilteredRegularSection.tsx`)
```typescript
const apiFilters: ListingFilters = {
  onlyRecentlyPromoted: true,        // Filter: only recently promoted
  recentlyPromotedDays: 30,          // Threshold: 30 days
  excludeListingIds: vipSectionIds,   // Exclude VIP section listings
  skipPromotionPriority: true,        // Mix all types together
};
```

### Backend (`listings.service.ts`)
```sql
WHERE (
  -- Regular listings (no promotion) - include ALL
  NOT EXISTS (
    SELECT 1 FROM promotions
    WHERE promotions.listing_id = listing.id
    AND promotions.status = 'active'
    AND promotions.start_at < NOW()
    AND promotions.end_at > NOW()
  )
  OR
  -- Promoted listings - only if promoted recently (within last 30 days)
  EXISTS (
    SELECT 1 FROM promotions
    WHERE promotions.listing_id = listing.id
    AND promotions.status = 'active'
    AND promotions.start_at < NOW()
    AND promotions.end_at > NOW()
    AND promotions.start_at >= NOW() - INTERVAL '30 days'  -- KEY FILTER
  )
)
AND listing.id NOT IN (excluded_ids)  -- Exclude VIP section listings
```

---

## Summary Table

| Question | Answer |
|----------|--------|
| **How many promoted listings?** | ALL recently promoted (no count limit) |
| **Which promoted listings?** | Only those promoted in last 30 days, excluding VIP section |
| **Why only part?** | Time-based filter: only recent promotions appear |
| **Regular listings?** | ALL appear (no time restriction) |
| **VIP section listings?** | Excluded from Elanlar section (prevents duplicates) |

---

## Key Points

1. ✅ **No count limit** - All qualifying promoted listings appear
2. ✅ **30-day window** - Only promotions started in last 30 days
3. ✅ **Excludes VIP section** - 8 listings from VIP section are excluded
4. ✅ **Stable ordering** - Does NOT change on page reload (unlike VIP section)
5. ✅ **Mixed types** - VIP, Premium, Highlight, Regular all mixed together
