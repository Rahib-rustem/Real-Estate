# Admin Panel Deep Audit Report

**Date:** February 2025  
**Scope:** Admin panel (apps/admin) – forms, validations, tables, modals, translations

---

## 1. Duplicate Component Structure

**Issue:** Two component folders exist: `src/components/` and `src/shared/components/` with nearly identical content.

- Duplicated: Accordion, Alert, Badge, Button, Card, Checkbox, ConfirmModal, DataTable, DateRangePicker, EmptyState, ErrorBoundary, GooglePlacesAutocomplete, ImageUpload, Input, LanguageSwitcher, LanguageTabs, Modal, NotificationButton, NotificationDropdown, PageHeader, ProtectedRoute, Radio, SegmentedControl, Select, Sidebar, Skeleton, Tabs, Toast, Tooltip, and most icons
- `shared/components` has extra icons: ClockIcon, RefundIcon

**Recommendation:** Remove `src/components/` and import from `shared/components` to avoid duplication and drift.

---

## 2. Translations

### 2.1 Hardcoded Strings (Not Using `t()`)

| File | Hardcoded Text |
|------|----------------|
| **TrialsView.tsx** | "Sınaq tapılmadı", "Seçilmiş filtrlərə uyğun sınaq yoxdur", "Ad ilə axtar...", "Sınaq Sistemi Haqqında", "Sınaq Müddətini Uzat", "Səbəb *", "Uzatma səbəbini yazın (minimum 3 simvol)", "Uzat", "Sınaq Kvotası Artır", "Artır" |
| **BusinessApplicationsView.tsx** | "Axtar...", "Müraciət tapılmadı", "Müraciət:", "Şirkət", "Ad", "Mobil", "E-poçt", "Qeyd yazın...", "Öz rədd mesajınızı yazın...", "Bağla" |
| **RefundHistory.tsx** | "Geri qaytarma tapılmadı", "Hələ heç bir promosiya geri qaytarması həyata keçirilməyib" |
| **ActivePromotions.tsx** | "Geri qaytarma səbəbini yazın (minimum 3 simvol)" |
| **BalancesView.tsx** | "Heç bir xidmət balansı tapılmadı", "Heç bir elan limiti tapılmadı", "Heç bir düzəliş tapılmadı", "Müsbət = əlavə, Mənfi = çıxar", "Düzəlişin səbəbini yazın (minimum 3 simvol)" |
| **PackagesView.tsx** | "Basic Package", "Əsas Paket", "Heç bir paket tapılmadı", "Heç bir abunəlik tapılmadı" |
| **ListingDetailModal.tsx** | "Rədd səbəbini daxil edin..." |
| **ResidentialComplexesView.tsx** | Many placeholders in Az/Ru/En (e.g. "Kompleksin adını daxil edin (Azərbaycan dilində)") |
| **slugGenerator.ts** | "Slug is required", "Slug cannot be empty", "Slug must be 100 characters or less" |
| **GooglePlacesAutocomplete.tsx** | "Search for a location..." |
| **TransactionsView.tsx** | "UUID", "pi_...", "evt_...", "Məlumat tapılmadı", "Ödəniş intentləri siyahısı boşdur.", "Webhook logları siyahısı boşdur." |

### 2.2 Missing Translation Keys

Add keys for: `trials.*`, `businessApplications.*`, `admin.noServiceBalances`, `admin.noListingQuotas`, `admin.noAdjustments`, `admin.adjustmentPlaceholder`, `admin.refundReasonPlaceholder`, `admin.noRefundsFound`, `admin.noPackagesFound`, `admin.noSubscriptionsFound`, `admin.slugRequired`, `admin.slugInvalid`.

---

## 3. Forms & Validation

### 3.1 Weak or Missing Validation

| Page/Form | Issue | Recommendation |
|-----------|-------|----------------|
| Register | No email format validation, no password strength rules beyond length | Add email regex and password rules |
| Login | No mobile format validation | Validate +994XXXXXXXXX pattern |
| AgencyFormModal | `required` on name only; URL fields not validated | Add URL format validation |
| ResidentialComplexesView | Many fields without validation | Add numeric ranges, URL format |
| BalancesView | UUID inputs not validated | Add UUID format validation |
| TrialsView | Reason min 3 chars only | Consider server-side validation and error mapping |
| BusinessApplicationsView | Some note fields without validation | Add length limits and required checks |
| PackagesView | Package name/description | Add max length and required checks |

### 3.2 `confirm()` Usage

| File | Usage |
|------|-------|
| ListingsView | `confirm(t('listings.confirmBulkDelete', { count }))` |
| PackagesView | `confirm(\`"${pkg.name}" paketini deaktiv etmək istəyirsiniz?\`)` – hardcoded Az |
| UsersView | `confirm(t('admin.confirmBulkDeleteUsers', { count }))` |
| AgenciesView | `confirm(t('common.confirm'))` – too generic |
| CMSView | `confirm(t('admin.confirmDeletePage'))` |

**Recommendation:** Replace all `confirm()` with `ConfirmModal` (or similar) for consistency and i18n. Fix PackagesView to use translation keys.

---

## 4. Tables & Pagination

- DataTable: Used across admin; pagination is implemented.
- Gaps: Some tables use hardcoded `emptyTitle` / `emptyDescription`. TransactionsView has multiple tabs with different empty states; some are hardcoded. Pagination labels should come from translations.

---

## 5. Modals

| Modal | Issues |
|-------|--------|
| TrialsView – Extend trial | Hardcoded labels, no translation |
| TrialsView – Add quota | Same as above |
| BusinessApplicationsView – Detail | Labels and placeholders hardcoded |
| AgencyFormModal | OK – uses t() |
| RolesPermissionsView | OK – uses t() |
| ModerationQueueView – Reject | OK – uses t() |
| ResidentialComplexesView – Create/Edit | Mixed: some t(), many placeholders hardcoded |
| BalancesView – Adjust | Hardcoded placeholders |
| PackagesView – Create/Edit | Some hardcoded placeholders |

---

## 6. API Integration

- Base URL: `/api/v1` ✓
- API calls look correct.
- No obvious error handling issues.

---

## 7. Pages & Routes Status

| Route | Status |
|-------|--------|
| / | OK |
| /login, /register | OK |
| /moderation-queue | OK |
| /agencies | Mixed – translations OK, confirm uses generic text |
| /users | OK |
| /admin-users | OK |
| /roles-permissions | OK |
| /locations | OK |
| /listings | OK |
| /promotions | Mixed – some hardcoded strings |
| /packages | Hardcoded strings |
| /balances | Hardcoded strings |
| /trials | Mostly hardcoded |
| /transactions | Mixed – some hardcoded |
| /cms | Mostly OK |
| /settings | OK |
| /residential-complexes | Many hardcoded placeholders |
| /business-applications | Heavily hardcoded |
| Other pages | OK |

---

## 8. Action Items Summary

### High Priority

1. [ ] Consolidate duplicate components (remove src/components, use shared)
2. [ ] Replace all `confirm()` with `ConfirmModal` and translation keys
3. [x] Add missing translation keys and replace hardcoded strings in **TrialsView** (DONE)
4. [x] Add translations: **BusinessApplicationsView**, **PackagesView**, **BalancesView**, **RefundHistory**, **ActivePromotions**, **ListingDetailModal** (DONE)
5. [ ] Add translations: TransactionsView, ResidentialComplexesView, slugGenerator

### Medium Priority

4. [ ] Add form validations (Register, Login, AgencyFormModal, BalancesView, ResidentialComplexesView)
5. [ ] Add slug validation translations in slugGenerator.ts

### Low Priority

6. [ ] Translate GooglePlacesAutocomplete placeholder
7. [ ] Unify empty state messages across tabs (e.g. TransactionsView)
8. [ ] Add aria-labels where missing for accessibility

---

## 9. Translation Coverage (Updated)

| Module | Status |
|--------|--------|
| TrialsView | ✅ Full |
| BusinessApplicationsView | ✅ Full |
| PackagesView | ✅ Full |
| BalancesView | ✅ Full |
| RefundHistory | ✅ Full |
| ActivePromotions | ✅ Full |
| ListingDetailModal | ✅ Full |

*Original gaps: TransactionsView, ResidentialComplexesView, slugGenerator*

- **Covered:** common.search, common.noData, common.cancel, etc. used in many places.
- **Gaps:** Trials, Business applications, Balances, Packages, Refund history, Residential complexes, some Transactions empty states.

---

## 10. Implementation Tasks

| Task | Status |
|------|--------|
| Create ADMIN_PANEL_AUDIT_REPORT.md | ✅ Done |
| Add trials translations (az, en, ru) | ✅ Done |
| Add businessApplications translations | ✅ Done |
| Add admin.* keys (noServiceBalances, etc.) | ✅ Done |
| TrialsView – use t() for all strings | ✅ Done |
| BusinessApplicationsView – use t() | ✅ Done |
| PackagesView – use t(), confirm() keys | ✅ Done |
| BalancesView – use t() | ✅ Done |
| RefundHistory – use t() | ✅ Done |
| ActivePromotions – use t() | ✅ Done |
| ListingDetailModal – use t() | ✅ Done |
| PackagesView – replace confirm() with t() | ✅ Done |
| Consolidate duplicate components | ⏳ Pending |
| Replace all confirm() with ConfirmModal | ⏳ Pending |
| ResidentialComplexesView translations | ✅ Done |
| slugGenerator translations | ✅ Done |
| AgenciesView – ConfirmModal for remove member | ✅ Done |
| Form validations | ⏳ Pending |

---

## 11. Forms Checklist

| Form | Validated | Translated | Notes |
|------|-----------|------------|-------|
| Login | Partial | Yes | Mobile format missing |
| Register | Partial | Yes | Email/password rules missing |
| Agency create/edit | Partial | Yes | URL validation missing |
| Residential create/edit | Partial | Mixed | Many placeholders hardcoded |
| CMS pages | Yes | Mostly | Slug validation OK |
| Balances adjust | No | No | UUID and reason validation |
| Trials extend/add quota | Partial | No | Reason min length only |
| Business applications | Partial | No | Mixed |
| Packages create/edit | Partial | Partial | Hardcoded strings |
| Roles create/edit | Yes | Yes | OK |
| Admin users create/edit | Yes | Yes | OK |
| Settings | Partial | Yes | OK |
| Support reply | Partial | Yes | OK |
