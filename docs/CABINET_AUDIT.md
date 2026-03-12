# Cabinet Implementation Audit

> Audit of cabinet tabs and packages flow vs. platform documentation (CABINET.md, PACKAGES.md, BUSINESS_FLOWS.md).  
> **Date:** March 2026

---

## Doc Flow (BUSINESS_FLOWS.md §1)

```
User applies → PENDING → Admin approves → APPROVED
On Approve: Entity created (agency/complex) or user linked (individual_agent)
Packages tab: ONLY after admin approves business request
```

**Key:** Agency members (who joined via request, never applied) must NOT see packages.

---

## Summary: Incorrectly Implemented Items

| # | Location | Issue | Doc Reference | Severity |
|---|----------|-------|---------------|----------|
| 1 | `/packages` page | Does NOT check business application; uses getMyAgency/getMyComplex only. Individual agents blocked. | PACKAGES.md §2, BUSINESS_FLOWS | **High** |
| 2 | Cabinet Packages tab | Tab visible when `hasBusinessAccess` but content requires `businessEntity`. Tab can show for agents without own entity. | CABINET.md §2, §5 | Medium |
| 3 | `hasBusinessAccess` logic | Includes `userType === 'agent'` — agents (agency members) get tab even without own entity. | CABINET.md §1 | Medium |
| 4 | BiznesTabView | Shows "Paket Müqayisəsi" and package table to users WITH entity but fetches getPackages() for ALL users (including no application). | PACKAGES.md | Low |
| 5 | Dashboard API | getBusinessDashboard returns entity only for agency/complex. Individual agents not included. | BUSINESS_FLOWS | **High** |
| 6 | `/packages` page | Does not use getBusinessDashboard or getMyIndividualAgent. Inconsistent with cabinet. | CABINET.md §1 | **High** |

---

## 1. Standalone `/packages` Page — **INCORRECT**

**File:** `apps/public/src/app/packages/page.tsx`

**Doc (PACKAGES.md §2):**
- "No entity | Warning: **Biznes muracietiniz yoxdur** + Muraciet et button"
- "Has entity | PackagesView with entity info"

**Doc (BUSINESS_FLOWS):** Individual agents have package access via `IndividualAgentListingBalance`.

**Current implementation:**
- Uses `getMyAgency()` and `getMyComplex()` only
- Does NOT check `getMyIndividualAgent()` — **individual agents always see "Biznes Hesabı Yoxdur"**
- Does NOT use `getBusinessDashboard()` — inconsistent with cabinet
- Does NOT check approved business application (entity may exist before agency/complex)

**Fix needed:**
1. Use same logic as cabinet: `getBusinessDashboard()` first, then `getMyIndividualAgent()` for individual agents
2. Support `individual_agent` entity type
3. Align "no entity" message with docs: "Biznes muracietiniz yoxdur" (or equivalent)

---

## 2. Cabinet Packages Tab Visibility — **PARTIALLY INCORRECT**

**File:** `apps/public/src/app/cabinet/page.tsx`, `CabinetTabs.tsx`

**Doc (CABINET.md §2):** Packages tab — "Only if `hasBusinessAccess`"

**Doc (CABINET.md §5):** Packages tab content — "Only shown if `hasBusinessAccess && businessEntity`"

**Current implementation:**
- Tab visibility: `hasBusinessAccess` only
- Tab content: `hasBusinessAccess && businessEntity`
- `hasBusinessAccess` = dashboard.entity OR individualAgentApp OR approvedApplication OR **userType === 'agent'**

**Issue:** When `userType === 'agent'` (e.g. user joined agency as member) but they have no `businessEntity` (dashboard returns null for some edge case), the Packages **tab** is visible but content shows "Paketlər bölməsi mövcud deyil". Confusing UX.

**Fix needed:** Consider showing Packages tab only when `hasBusinessAccess && businessEntity` so tab and content stay in sync.

---

## 3. hasBusinessAccess Logic — **REVIEW NEEDED**

**File:** `apps/public/src/app/cabinet/page.tsx` (lines 121–139)

**Current logic:**
```ts
hasBusinessAccess = 
  dashboard?.entity OR 
  individualAgentApp OR 
  (approvedApplication OR userType === 'agent')
```

**Issue:** `userType === 'agent'` grants access even when user has no dashboard entity. This can happen when:
- User approved a join request (became agency member) but `getBusinessDashboard` uses `getMyAgency` which returns the agency for members. So they should get entity. Unless the dashboard is called before the user type is updated?

**Recommendation:** Ensure `hasBusinessAccess` is only true when user has a real business entity (agency, complex, or individual_agent). Avoid relying solely on `userType === 'agent'` without entity.

---

## 4. BiznesTabView Package Display — **MINOR**

**File:** `apps/public/src/modules/cabinet/views/BiznesTabView.tsx`

**Current:** Loads `getPackages()` for all users. Package comparison table and "Paket al" button only show when `entity` exists (user has approved entity).

**Doc:** Package selection should only be available after business application is approved and entity exists.

**Status:** Correct — package UI is gated by `entity`. No change needed.

---

## 5. getBusinessDashboard — Individual Agents

**File:** `apps/api/src/business-applications/business-applications.controller.ts` (dashboard endpoint)

**Current:** Returns `entity` only when user has agency (via getMyAgency) or complex (via getMyComplex). Does NOT return entity for individual agents.

**Doc (BUSINESS_FLOWS):** Individual agents have `entityId = userId`, no Agency/Complex entity.

**Status:** By design — individual agents have no agency/complex. Cabinet correctly falls back to `getMyIndividualAgent()`. No API change needed.

---

## 6. Packages Tab: Show Packages Without Business Request?

**User report:** "Without business request you show packages"

**Analysis:**
- Packages tab is shown when `hasBusinessAccess` is true
- `hasBusinessAccess` is true when: (1) dashboard has entity, (2) individual agent approved, (3) approved business application, (4) userType === 'agent'
- For a user with **no** application and **no** entity: (1)–(3) are false. (4) is true only if they joined an agency (userType becomes 'agent'). In that case they have getMyAgency → agency, so dashboard would have entity. So they'd have businessEntity.
- **Conclusion:** A user with zero business connection should not see the Packages tab. If they do, the bug is likely in `userType` or `approvedApplication` being set incorrectly.

**Recommendation:** Add stricter gating: show Packages tab only when `businessEntity` is set (not just `hasBusinessAccess`). This ensures we never show the tab to users without an entity.

---

## Recommended Fixes (Priority Order)

### High Priority
1. **`/packages` page:** Use getBusinessDashboard + getMyIndividualAgent, support individual_agent, align with cabinet logic.
2. **Packages tab visibility:** Show tab only when `hasBusinessAccess && businessEntity` (not just hasBusinessAccess).

### Medium Priority
3. **hasBusinessAccess:** Avoid using `userType === 'agent'` as sole condition; require entity or approved application.
4. **Cabinet page:** Ensure businessEntity is set for individual agents before showing Packages tab.

### Low Priority
5. **Doc alignment:** Update PACKAGES.md "No entity" message to match implementation if wording differs.

---

## Files to Modify

| File | Changes |
|------|---------|
| `apps/public/src/app/packages/page.tsx` | Use getBusinessDashboard, getMyIndividualAgent; support individual_agent |
| `apps/public/src/app/cabinet/page.tsx` | Packages tab: require businessEntity for visibility |
| `apps/public/src/modules/cabinet/components/CabinetTabs.tsx` | Accept `showPackagesTab` = hasBusinessAccess && businessEntity |

---

## Implementation (March 2026)

**Fixed:** Packages tab and `/packages` page now show ONLY when user has **approved business application**:

- **getMyOwnedAgency()** — agency owner (applied & approved), NOT members who joined via request
- **getMyComplex()** — complex owner (applied & approved)
- **getMyIndividualAgent()** — approved individual agent

Replaced `getBusinessDashboard` (which used `getMyAgency` = any member) with owner-only checks.
