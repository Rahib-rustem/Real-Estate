# Business Types & Listing Display (bina.az alignment)

## 1. Current vs desired business/package types

| Type | Current | bina.az | Notes |
|------|---------|---------|--------|
| **Agentlik** | ✅ Business application → Agency | Agency company | Brand page, service balance, "Agentlik" on card |
| **Yaşayış kompleksi** | ✅ Business application → Residential Complex | Residential complex | Brand page, service balance, "Kompleks" on card |
| **Simple person / individual agent** | ❌ Not implemented | Person can request package and work as **Vasitəçi** (agent) without agency | No brand page, no service balance; listing card: no "Agentlik"; listing detail: show "Vasitəçi (agent)" |

---

## 2. Simple person package – naming options

**Concept:** A natural person (not a company) can request a **package** and get **agent status** (Vasitəçi). They create listings as agent but **without** an agency (no brand page, no service balance).

**Possible names (Az / EN):**

| Option | Azerbaijani | English | Use case |
|--------|-------------|---------|----------|
| A | **Fərdi agent paketi** | Individual agent package | Emphasizes “individual” |
| B | **Vasitəçi paketi** | Agent (mediator) package | Matches listing label “Vasitəçi” |
| C | **Şəxsi agent statusu** | Personal agent status | Emphasizes “status” not company |
| D | **Agent (şirkətsiz)** | Agent (without company) | Very explicit |

**Recommendation:** **Vasitəçi paketi** or **Fərdi agent paketi** – short, clear, and distinct from “Agentlik” (agency).

---

## 2.1 How bina.az offers Fərdi agent (individual agent) packages

**Research (bina.az):**

- bina.az does **not** sell a separate “Fərdi agent paketi” on a dedicated packages page. Individual agents use the **same listing flow** as everyone else.
- **Listing creation:** “Yeni elan” (https://bina.az/items/new). When creating a listing, the user chooses:
  - **Öz elanımı yerləşdirirəm** — “I’m placing my own listing” (owner / mülkiyyətçi)
  - **Mən vasitəçiyəm (agent)** — “I am a mediator/agent”
- **Pricing (per user/number):**
  - 1 **free** (non-duplicate) listing per month per phone number.
  - Each **additional** listing in that month = **6 AZN**.
  - If an ad is deleted early, the free slot is restored 30 days after the original publish date.
- **No separate “package” for individual agents:** There is no “Vasitəçi paketi” product. Anyone can mark themselves as “Mən vasitəçiyəm (agent)” when placing an ad and pay per listing (1 free/month, then 6 AZN each). Agencies likely have different offerings on `/pages/packages` (e.g. balance, bulk), but **fərdi agents** are handled by this per-listing rule only.

**Implication for our product:**

- **Option A (bina.az-style):** No “Fərdi agent package” product. Allow any logged-in user to create a listing and choose “Vasitəçi (agent)” vs “Mülkiyyətçi”. Apply the same per-user limits (e.g. 1 free/month, then paid per listing). No agency, no brand page, no service balance.
- **Option B (package-style):** Keep a distinct “Fərdi agent paketi” / “Vasitəçi paketi”: user applies → gets approved → receives agent role + listing quota (no agency). Then they create listings as agent under that quota. Closer to our current “business application” flow but for individuals only.

---

## 3. Simple person package – behavior (target)

- **Request flow:** Same or similar to “business application” but for **individual agent** (no company name, no brand page).
- **After approval:** User gets **agent** role and a **package** (listing quota), but **no** agency entity:
  - No agency page, no service balance.
  - Listing quota can be stored on user or a lightweight “individual package” entity.
- **Listing card:** Owner type = agent but **no** agencyId → do **not** show “Agentlik” (already correct: we only show “Agentlik” when `isAgencyListing` = agent + agencyId).
- **Listing detail:** Show **“Vasitəçi (agent)”** and contact; do **not** show agency block (already correct: “Agent Listing WITHOUT Agency” shows “Vasitəçi (agent)” and no agency section).
- **Payments:** Use **personal balance** (or card) for listing/promotion, not service balance.

So for **display**, the current logic already supports “agent without agency”. What’s missing is the **business/package side**: a way for a simple person to **request and get** this package (and backend to grant agent + quota without creating an agency).

---

## 3.1 How to provide packages for Fərdi agent (different logic)

**Requirement:** Sending a business request as **Fərdi agent** is OK. Package **terms** must be **different** from Residential kompleks and Agency: no service balance, and packages **Pulsuz Sınaq**, **Əsas Paket**, **Gümüş Paket**, **Qızıl Paket**, **Platin Paket** with **different prices and listing quotas** than Agency and Residential complex.

### Package logic comparison

| Aspect | Agency | Residential kompleks | Fərdi agent |
|--------|--------|----------------------|-------------|
| **Service balance** | Yes (for promotions) | Yes (for promotions) | **No** |
| **Listing quota source** | Package → `ListingBalance` (agencyId) + trial on Agency | Trial on ResidentialComplex; package has no listing quota in current system | Package → **user-level listing quota** (userId) only |
| **Brand page** | Yes (agentlik səhifəsi) | Yes (kompleks səhifəsi) | **No** |
| **Package tiers (names)** | Əsas, Gümüş, Qızıl, Platin (+ trial on entity) | Əsas, Gümüş, Qızıl, Platin (+ trial on entity) | **Pulsuz Sınaq**, Əsas, Gümüş, Qızıl, Platin |
| **Entity for package** | `entityType=agency`, `entityId=agencyId` | `entityType=residential_complex`, `entityId=complexId` | `entityType=individual_agent`, `entityId=userId` |

### Fərdi agent package rules

1. **No service balance**  
   Do not create or use `ServiceBalance` for `INDIVIDUAL_AGENT`. Promotions are paid from **personal balance** (or card) only.

2. **Same tier names, different prices and quotas**  
   - **Pulsuz Sınaq** (Free Trial) — e.g. 0 AZN, limited listing quota, limited duration (like agency/complex trial).  
   - **Əsas Paket** (Basic), **Gümüş Paket** (Silver), **Qızıl Paket** (Gold), **Platin Paket** (Platinum) — each with **different price and listing quota** than Agency and Residential complex (typically lower: Fərdi agent is a single person, no brand page).

3. **Listing quota only**  
   Package gives **listing quota** (e.g. `listingBalance` in `packages` table). No service balance field used. Quota is consumed when the user (Fərdi agent) publishes a listing. Need a **user-level listing quota** store (e.g. new table `individual_agent_listing_balance` with `userId`, `quota`, `used`, or reuse/extend balance service with `entityType=individual_agent`, `entityId=userId`).

4. **Activation**  
   When a Fərdi agent package is activated:  
   - Do **not** call `initializeServiceBalance`.  
   - Do call **initialize listing quota for user** (new method, e.g. `initializeIndividualAgentListingBalance(userId, quota)` or extend existing listing balance to support `individual_agent` + `userId`).

5. **Listing creation**  
   If user is Fərdi agent (has approved business application as individual agent, no agency):  
   - Check **user’s active INDIVIDUAL_AGENT user package** and remaining listing quota.  
   - If quota available → consume one slot from **user’s** listing quota (not agency).  
   - If no quota → require payment (e.g. personal balance per listing or block).

6. **Promotion**  
   For listings owned by a Fərdi agent: only **personal_balance** (or bank card); never service balance.

### Example Fərdi agent package definitions (prices and quotas)

**Note:** The values below are **not from bina.az** and were **invented as placeholders**. bina.az does not offer package tiers for individual agents (they use 1 free listing/month then 6 AZN per extra listing). **Recommendation:** Implementing a Fərdi agent package system (tiers, listing quota only, no service balance) is a valid product choice; do **not** use these example numbers as real pricing — set your own based on market and business goals.

| Tier (Az) | Tier (EN) | Price (AZN) | Listing quota | Duration | Service balance |
|-----------|-----------|-------------|---------------|----------|------------------|
| Pulsuz Sınaq | Free Trial | 0 | e.g. 5 | e.g. 10 days | 0 |
| Əsas Paket | Basic | e.g. 30 | e.g. 15 | 30 days | 0 |
| Gümüş Paket | Silver | e.g. 60 | e.g. 40 | 30 days | 0 |
| Qızıl Paket | Gold | e.g. 100 | e.g. 80 | 30 days | 0 |
| Platin Paket | Platinum | e.g. 150 | e.g. 150 | 30 days | 0 |

Agency (current) for comparison: Əsas 300 AZN (75 listings + 150 AZN service balance), Gümüş 500 AZN (150 + 250), etc. Residential complex: Əsas 600 AZN (300 AZN service balance, no listing quota in current system). So Fərdi agent packages are **separate** and **cheaper**, with **listing quota only** and **no service balance**.

### Implementation summary

- **PackageType:** Add `INDIVIDUAL_AGENT = 'individual_agent'`.
- **PackageTier:** Add `TRIAL = 'trial'` for Pulsuz Sınaq (if not already present).
- **Package entity:** For `type=individual_agent`, `service_balance` = 0 (or nullable); `listing_balance` = listing quota; prices and quotas per tier as above (configurable in DB).
- **UserPackage:** `entityType=INDIVIDUAL_AGENT`, `entityId=userId`; `service_balance_initial=0`; `listing_balance_initial=<quota>`.
- **Activation:** For `INDIVIDUAL_AGENT`, skip service balance init; create/update **user-level listing quota** (new table or balance service extended for `individual_agent` + `userId`).
- **Listing payment flow:** For user with active INDIVIDUAL_AGENT package, add branch: check user’s listing quota → if available, consume quota (e.g. `useIndividualAgentListingQuota(userId)`); else require payment or block.
- **Promotion:** When listing owner is Fərdi agent (no agency), use only personal balance; do not use service balance.

---

## 4. Residential complex listing display (bina.az style)

**bina.az behavior:**

- Listing **card:** No “agent” / “mülkiyyətçi” category; user sees listing and clicks to detail.
- Listing **detail:** Shows:
  - **Kompleks name** (e.g. “Sea Breeze Harbour Residence”)
  - **“Yaşayış kompleksi”**
  - Button **“Yaşayış kompleksinə keç”** → link to kompleks page

**Our current:**

- **Card:** We show “Kompleks” badge when `listing.residentialComplex` exists ✅
- **Detail:** We do **not** have a dedicated kompleks block; kompleks listings fall into owner/agent sections.

**Required change:**

- In listing **detail**, if listing has **residentialComplex** (`isFromComplex`):
  - Show **kompleks name** (e.g. `currentListing.residentialComplex.name` or nameAz)
  - Show label **“Yaşayış kompleksi”**
  - Show button **“Yaşayış kompleksinə keç”** linking to `/complexes/[residentialComplex.id]`
  - Optionally: no “Mülkiyyətçi” / “Vasitəçi” in the same block (kompleks is the main actor for this listing).

---

## 5. Implementation checklist

- [x] **Listing card:** “Agentlik” only when agent + agencyId (individual agent = no badge) ✅ already correct  
- [x] **Listing detail:** “Vasitəçi (agent)” for agent without agency ✅ already correct  
- [x] **Listing detail:** Residential complex block (kompleks name + “Yaşayış kompleksi” + “Yaşayış kompleksinə keç”) ✅ implemented  
- [x] **Backend – Fərdi agent packages:**  
  - [x] Add `PackageType.INDIVIDUAL_AGENT` and `PackageTier.TRIAL` (Pulsuz Sınaq)  
  - [x] Seed/define Fərdi agent packages (prices and listing quotas; service_balance = 0)  
  - [x] Business application: support Fərdi agent request → approve → agent role (no agency entity)  
  - [x] User-level listing quota for INDIVIDUAL_AGENT (`individual_agent_listing_balances` table; no ServiceBalance)  
  - [x] Activate package: skip service balance; initialize listing quota for user  
  - [x] Listing creation: Fərdi agent branch – consume user listing quota or require payment  
  - [x] Promotion: Fərdi agent listings use personal balance only (no service balance; entityType null in resolve)  

This file can be updated when the Fərdi agent package flow is implemented.
