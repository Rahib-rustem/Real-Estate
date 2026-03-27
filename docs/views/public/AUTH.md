# View: Authentication, Layout & Static Pages

> Complete reference for login/register pages, OTP authentication, layout components (Header, Footer, NotificationBell, LanguageSwitcher), favorites, contact, FAQ, newsletter verification, and all static pages.

**Source:** `apps/public/src/app/login/`, `apps/public/src/app/register/`, `apps/public/src/app/faq/`, `apps/public/src/app/favorites/`, `apps/public/src/app/contact/`, `apps/public/src/app/about/`, `apps/public/src/app/newsletter/`, `modules/auth/`, `shared/components/layouts/`

---

## Table of Contents

1. [Routes Overview](#1-routes-overview)
2. [Root Layout & Providers](#2-root-layout--providers)
3. [Login Page](#3-login-page)
4. [Register Page](#4-register-page)
5. [Header Component](#5-header-component)
6. [Notification Bell](#6-notification-bell)
7. [Language Switcher](#7-language-switcher)
8. [Footer Component](#8-footer-component)
9. [Favorites Page](#9-favorites-page)
10. [FAQ Page](#10-faq-page)
11. [Contact Page](#11-contact-page)
12. [About Page](#12-about-page)
13. [Newsletter Verification](#13-newsletter-verification)
14. [Auth Utilities](#14-auth-utilities)

---

## 1. Routes Overview

| Route | Page | Type | Auth | Description |
|-------|------|------|:----:|-------------|
| `/login` | `app/login/page.tsx` | Client | No | Phone + OTP login |
| `/register` | `app/register/page.tsx` | Client | No | Redirects to login (OTP-based) |
| `/favorites` | `app/favorites/page.tsx` | Client | No | Saved listings (localStorage) |
| `/faq` | `app/faq/page.tsx` | Client | No | 12 FAQ items with accordion |
| `/contact` | `app/contact/page.tsx` | Client | No | Contact form with ticket creation |
| `/about` | `app/about/page.tsx` | Server | No | About the platform |
| `/newsletter/verify/[token]` | `app/newsletter/verify/[token]/page.tsx` | Client | No | Email newsletter verification |

---

## 2. Root Layout & Providers

**File:** `app/layout.tsx` — Server Component

### Structure

```
<html lang="az">
  <head>
    - DNS prefetch/preconnect: API URL, Google Fonts
    - Theme color: #8B4513
    - PWA manifest link
  </head>
  <body>
    <Providers>        ← I18nProvider + ToastProvider
      <Header />       ← Sticky navigation bar
      <main>
        {children}     ← Page content
      </main>
      <Footer />       ← Full footer with structured data
    </Providers>
  </body>
</html>
```

### Fonts

- **Inter** (latin + cyrillic subsets, swap display, preloaded)

### SEO Metadata

| Meta | Content |
|------|---------|
| Title template | `%s \| Apartments.az - Əmlak Elanları` |
| Default title | `Apartments.az - Mənzil, Ev, Torpaq Alış-Satış və Kirayə` |
| Description | Azərbaycanda mənzil, ev, torpaq alış-satışı və kirayə. 1000+ elan. |
| Keywords | mənzil satılır, mənzil kirayə, ev satılır, torpaq satılır, əmlak, yeni tikili, real estate Azerbaijan, apartments Baku, недвижимость Баку |
| Open Graph | `website` type, `az_AZ` locale, alternates: en_US, ru_RU |
| Twitter | `summary_large_image` card |
| Robots | index, follow, max-video-preview: -1, max-image-preview: large |
| Alternates | `/az`, `/en`, `/ru` |
| Manifest | `/manifest.json` (PWA) |

### Providers

**Component:** `shared/components/Providers.tsx`

```
<I18nProvider>     ← Language state (az/en/ru), localStorage persistence, t() function
  <ToastProvider>  ← Toast notification queue, auto-dismiss
    {children}
  </ToastProvider>
</I18nProvider>
```

---

## 3. Login Page

**Route:** `/login` — Client Component

### Architecture

```
app/login/page.tsx → modules/auth/views/LoginView.tsx → modules/auth/components/LoginForm.tsx
```

### State

```typescript
mobileNumber: string       // Phone number input
otp: string                // 6-digit OTP code
receivedOtp: string        // Dev mode: OTP shown in UI
error: string              // Error message
loading: boolean           // Submit loading state
step: 'mobile' | 'otp'    // Current step
```

### 2-Step Flow with Stepper

**Step 1: Mobile Number**

| Element | Detail |
|---------|--------|
| Logo | Apartments.az with building icon (primary-600) |
| Title | "Daxil ol" |
| Subtitle | "Hesabınıza daxil olmaq üçün məlumatlarınızı daxil edin" |
| Stepper | Step 1: "Mobil nömrə" (active), Step 2: "OTP Təsdiq" |
| PhoneInput | `+994` prefix, `(XX) XXX-XX-XX` placeholder |
| Button | "OTP göndər" → loading: "Gözləyin..." |

**API Call:** `requestOtp(formattedNumber)` → formats to `+994XXXXXXXXX`

**Step 2: OTP Verification**

| Element | Detail |
|---------|--------|
| Success alert | "OTP kodu +994XXXXXXXXX nömrəsinə göndərildi." |
| Dev mode banner | Green banner with OTP code (if `response.otp` present) |
| OTP input | 6-digit, numeric only, centered tracking-widest, lock icon |
| Submit button | "Daxil ol" → loading: "Gözləyin..." |
| Back button | "← Mobil nömrəni dəyiş" → resets to step 1 |

**API Call:** `verifyOtp(formattedNumber, otp)` → stores JWT → redirects to `/`

### Error Handling

| Error | Message (AZ) |
|-------|-------------|
| OTP send failure | "OTP göndərilməsində xəta baş verdi. Zəhmət olmasa yenidən cəhd edin." |
| Invalid OTP (401) | "OTP yanlışdır və ya müddəti bitib" |
| Login failure | "Giriş zamanı xəta baş verdi. Zəhmət olmasa yenidən cəhd edin." |
| Server error with AZ message | Shows `response.data.messageAz` or `response.data.message` |

### Navigation

- Logo → `/` (homepage)
- "Ana səhifəyə qayıt" link below form

---

## 4. Register Page

**Route:** `/register` — Client Component (OTP redirect)

### Architecture

```
app/register/page.tsx → modules/auth/views/RegisterView.tsx → modules/auth/components/RegisterForm.tsx
```

### Behavior

The register page does **not** perform actual registration. It shows a form with optional fields but redirects to `/login` on submit, since the platform uses OTP-based authentication (accounts are created automatically on first OTP verification).

### Form Fields

| Field | Label (AZ) | Required |
|-------|-----------|:--------:|
| Mobile number | Mobil nömrə | Yes |
| First name | Ad (İstəyə bağlı) | No |
| Last name | Soyad (İstəyə bağlı) | No |
| Password | Şifrə (İstəyə bağlı) | No |

### Info Banner

Blue info box: "Qeydiyyat üçün OTP ilə giriş səhifəsinə yönləndiriləcəksiniz."

### Navigation Links

- "Artıq hesabınız var? **Daxil ol**" → `/login`
- "Ana səhifəyə qayıt" → `/`

---

## 5. Header Component

**Component:** `shared/components/layouts/Header.tsx` — Sticky, z-50

### State

```typescript
loggedIn: boolean          // Auth status from isLoggedIn()
user: any                  // Current user from getCurrentUser()
showUserMenu: boolean      // Dropdown visibility
```

### Auth State Sync

- Checks `isLoggedIn()` on mount
- Listens to `StorageEvent` on `authToken` / `user` keys (cross-tab sync)
- Listens to custom `authStateChanged` event (same-tab sync)

### Layout

```
[Logo] [Nav Links] [LanguageSwitcher] [Favorites] [NotificationBell?] [Create Listing] [User Menu / Login]
```

### Elements

| Element | Detail |
|---------|--------|
| Logo | Building icon + "Daşınmaz Əmlak" → `/` |
| Nav (desktop) | "Alış", "Kirayə", "Yeni tikililər" (all → `/`) |
| Language | `<LanguageSwitcher />` |
| Favorites | Heart icon → `/favorites` |
| Notification | `<NotificationBell />` — only when logged in |
| Create listing | Green button "Yeni elan" → `/create` |
| User (logged in) | Person icon → dropdown menu |
| User (logged out) | "Giriş" link → `/login` |

### User Dropdown Menu

| Section | Content |
|---------|---------|
| User info | Full name or mobile number, phone number |
| Menu items | "Şəxsi kabinet" → `/cabinet` |
| Logout | Red "Çıxış" button → clears auth, redirects to `/` |

---

## 6. Notification Bell

**Component:** `shared/components/layouts/NotificationBell.tsx`

### State

```typescript
notifications: ListingNotification[]  // Listing status notifications
unreadCount: number                   // Unread badge count
showDropdown: boolean                 // Dropdown visibility
loading: boolean                      // Initial load
```

### Auto-Refresh

- Loads on mount
- Polls every **2 minutes** (120,000ms)
- Listens to `refreshNotifications` custom event
  - On event: immediate refresh + 3s delay + 8s delay (catches async rejections)

### Badge

- Red circle with count (max "9+")
- Hidden when `unreadCount === 0`

### Dropdown (w-96, max-h-500px)

**Header:** "Bildirişlər"

**Notification Item:**

| Element | Detail |
|---------|--------|
| Status badge | Color-coded with emoji prefix |
| Timestamp | Relative time (İndicə, X dəqiqə əvvəl, X saat əvvəl, X gün əvvəl) |
| Title | Listing title (truncated 50 chars) |
| Listing ID | First 8 chars |
| Action card | Contextual message per status |

### Status Types

| Status | Label (AZ) | Badge Color | Action Card |
|--------|-----------|-------------|-------------|
| `payment_pending` | Ödəniş tələb olunur | Amber | "Elanınız təsdiqləndi. Dərc üçün 3 AZN ödəyin." |
| `pending` | Yoxlanışda | Yellow | — |
| `approved` / `published` | Təsdiqləndi | Green | "Elanınız uğurla dərc edildi" |
| `rejected` | İmtina edildi | Red | Rejection reason + fix recommendation |

### Rejection Fix Recommendations

| Reason Contains | Suggestion (AZ) |
|-----------------|-----------------|
| şəkillər / image | "Yeni şəkillər yükləyin və ya mövcud elanınızı redaktə edin." |
| telefon / phone | "Mövcud elanınızı redaktə edin..." |
| oxşar / similar / duplicate | "Mövcud elanınızı redaktə edin və ya yeni məlumatlarla yenidən yaradın." |
| başlıq / title | "Başlığı düzəldin və yenidən göndərin." |
| təsvir / description | "Təsviri düzəldin və yenidən göndərin." |
| default | "Məlumatları yoxlayın və yenidən göndərin." |

### Navigation Links

| Status | Links To |
|--------|----------|
| `payment_pending` | `/cabinet?tab=listings&filter=payment_pending` |
| All others | `/listings/{id}` |

**Footer:** "Bütün elanları gör" → `/cabinet`

### Click Outside

Uses `ref` with `mousedown` listener to close dropdown when clicking outside.

### API Calls

| Function | Purpose |
|----------|---------|
| `getListingNotifications()` | Fetch all listing notifications |
| `getUnreadNotificationsCount(data)` | Calculate unread count |
| `markNotificationsAsViewed()` | Mark as viewed on dropdown open |

---

## 7. Language Switcher

**Component:** `shared/components/layouts/LanguageSwitcher.tsx`

### Supported Languages

| Code | Label |
|------|-------|
| `az` | AZ |
| `en` | EN |
| `ru` | RU |

### Implementation

- Uses `useI18n()` context for `language`, `setLanguage`, `t()`
- Renders `<Select>` dropdown (min-width 80px)
- Language persisted in localStorage via I18nProvider

---

## 8. Footer Component

**Component:** `shared/components/layouts/Footer/Footer.tsx`

### Architecture

```
Footer.tsx (orchestrator)
├── FooterStructuredData.tsx    ← JSON-LD Organization schema
├── FooterContactInfo.tsx       ← Phone, email, newsletter form
│   └── NewsletterForm.tsx      ← Email subscription with verification
├── FooterCompanyInfo.tsx       ← Logo, description, social links
├── FooterQuickLinks.tsx        ← 6 navigation links
├── FooterLocations.tsx (x2)    ← Baku districts + Major cities
├── FooterSupport.tsx           ← FAQ, contact, terms, privacy links
└── FooterBottom.tsx            ← Copyright, payment icons
```

### Visual Design

- Dark gradient background: `from-gray-900 via-gray-900 to-gray-950`
- Decorative blurred circles (green + blue, opacity 5%)
- 5-column grid layout (responsive)

### Sub-Components

#### FooterContactInfo

- Phone number with icon
- Email address with icon
- Location with icon
- `<NewsletterForm />` — email subscription

#### NewsletterForm

| State | UI |
|-------|-----|
| `idle` | Email input + "Abunə ol" button |
| `loading` | Disabled input + spinner |
| `success` | Green text: "Təşəkkürlər! Təsdiqləmə linki e-poçt ünvanınıza göndərildi." (3s auto-reset) |
| `error` | Red error message (5s auto-reset) |

**API:** `subscribeNewsletter(email, 'footer')`

#### FooterQuickLinks

| Link | URL |
|------|-----|
| Ana səhifə | `/` |
| Mənzillər | `/baki/alqi-satqi/menziller` |
| Evlər | `/baki/alqi-satqi/heyet-evleri` |
| Yeni tikililər | `/baki/alqi-satqi/menziller/yeni-tikili` |
| Elan yerləşdir | `/create` |
| Biznes üçün | `/business/apply` |

#### FooterLocations

Two instances: Baku districts + Major Azerbaijan cities (SEO-optimized links)

#### FooterStructuredData

JSON-LD `Organization` schema for search engine optimization.

---

## 9. Favorites Page

**Route:** `/favorites` — Client Component (no auth required)

### Hook: `useFavorites`

**File:** `shared/hooks/favorites/useFavorites.ts`

```typescript
Returns: {
  favorites: ListingResponse[]   // Stored listings
  isFavorite: (id) => boolean    // Check if favorited
  toggleFavorite: (listing) => void  // Add/remove
}
```

**Storage:** `localStorage` key `favorite_listings` — stores full listing snapshot (JSON)

### UI

| State | Display |
|-------|---------|
| Has favorites | Header with count badge + 4-column grid of `ListingCard` |
| Empty | EmptyState: "Hələ seçilmiş elan yoxdur" + "Bəyəndiyiniz elanları ürək ikonuna klikləyin" + "Elanlara bax" button |

### Header

- Title: "Seçilmiş elanlar" with count badge
- "Ana səhifəyə qayıt" button → `/`

---

## 10. FAQ Page

**Route:** `/faq` — Client Component

### State

```typescript
openIndex: number | null   // Currently open accordion item (single-open)
```

### Header

- Title: "Tez-tez verilən suallar"
- Subtitle: "Platformamız haqqında ən çox soruşulan sualların cavabları"

### 12 FAQ Items (Accordion)

| # | Question (AZ) | Topic |
|---|--------------|-------|
| 1 | Elan necə yerləşdirə bilərəm? | Listing creation |
| 2 | Elanın qiyməti nə qədərdir? | Pricing (free 60 days + premium) |
| 3 | Elanım nə vaxt dərc olunacaq? | Moderation timeline (2-24h) |
| 4 | Elanımı necə redaktə edə bilərəm? | Edit flow |
| 5 | Elanımı necə silə bilərəm? | Deletion (irreversible) |
| 6 | Promosyon xidmətləri nədir? | Promotion types and pricing |
| 7 | Ödəniş üsulları hansılardır? | Payment methods (Kapital Bank, Portmanat) |
| 8 | Agentlik hesabı necə yaradılır? | Agency registration |
| 9 | Elan müddəti bitdikdə nə olur? | 60-day expiration + renewal |
| 10 | Telefon nömrəmi necə gizlədə bilərəm? | Not available |
| 11 | Elanımda problem var, nə etməliyəm? | Contact support |
| 12 | Spam/yanlış elan necə şikayət edə bilərəm? | Report button (24h review) |

### Accordion Behavior

- Single-open: clicking one closes the previous
- Toggle: clicking open item closes it
- Chevron rotates 180deg when open
- Answer appears with gray-50 background

### Contact CTA

Blue info box at bottom: "Cavabını tapa bilmədiniz?" + "Bizimlə əlaqə saxlayın" button → `/contact`

---

## 11. Contact Page

**Route:** `/contact` — Client Component

### State

```typescript
formData: { name, email, subject, message }
submitted: boolean        // Success state (5s auto-reset)
submitting: boolean       // Loading state
error: string | null      // Error message
```

### Auto-Fill

If user is logged in (`isLoggedIn()`), pre-fills:
- `name` from `firstName + lastName`
- `email` from `profileData.email`

### Form Fields

| Field | Label (AZ) | Type | Required |
|-------|-----------|------|:--------:|
| Name | Ad Soyad | text | Yes |
| Email | Email | email | Yes |
| Subject | Mövzu | select | Yes |
| Message | Mesaj | textarea (6 rows) | Yes |

### Subject Options

| Value | Label (AZ) |
|-------|-----------|
| `general` | Ümumi sual |
| `listing` | Elan haqqında |
| `payment` | Ödəniş problemi |
| `technical` | Texniki problem |
| `partnership` | Əməkdaşlıq |
| `other` | Digər |

### API

`submitContactForm(formData)` → Returns `{ ticketNumber }` on success

### Success/Error

- Success: Green alert "Mesajınız uğurla göndərildi!" (auto-hides 5s)
- Error: Red alert with server message

### Contact Information Panel (right side)

| Item | Detail |
|------|--------|
| Email | support@apartments.az |
| Phone | +994 XX XXX XX XX (Mon-Fri 09:00-18:00) |
| Address | Bakı, Azərbaycan |
| Hours | Mon-Fri: 09:00-18:00, Sat: 10:00-16:00, Sun: Closed |

### Layout

2-column grid: form (left) + contact info (right)

---

## 12. About Page

**Route:** `/about` — Server Component (static)

### Sections

1. **Hero** — "Haqqımızda" + welcome text
2. **Mission** — Platform mission statement
3. **Vision** — Digital transformation leadership in AZ real estate
4. **Advantages** — 6 bullet points (wide selection, secure platform, search, verified listings, mobile app, support)
5. **Why Choose Us** — 3 info cards:
   - Green: Pulsuz elan yerləşdirmə (60-day free)
   - Purple: Yoxlanmış agentliklər (verified agencies)
   - Purple: Şəffaf qiymətlər (transparent pricing)
6. **Statistics** — 4-column grid: 10,000+ aktiv elan, 5,000+ istifadəçi, 200+ agentlik, 50+ şəhər
7. **Contact** — Email: info@apartments.az, Phone placeholder

---

## 13. Newsletter Verification

**Route:** `/newsletter/verify/[token]` — Client Component

### State

```typescript
status: 'loading' | 'success' | 'error'
message: string
```

### Flow

```
1. Extract token from URL params
2. Call verifyNewsletterEmail(token)
3. Success → show green check + message + auto-redirect to / after 3 seconds
4. Error → show red X + appropriate message
```

### Error Handling

| Error Type | Message (AZ) |
|------------|-------------|
| No token | "Təsdiqləmə linki tapılmadı" |
| Already verified | "Bu e-poçt ünvanı artıq təsdiqlənmişdir." |
| Invalid/expired | "Təsdiqləmə linki etibarsızdır və ya müddəti bitib..." |
| Generic error | Server error message |

### UI States

| State | Display |
|-------|---------|
| Loading | Pulse animation skeleton |
| Success | Green check circle + "Təsdiqləndi!" + redirect countdown |
| Error | Red X circle + "Xəta" + "Ana səhifəyə qayıt" button |

---

## 14. Auth Utilities

### Token Management

**Storage:** `localStorage`

| Key | Content |
|-----|---------|
| `authToken` | JWT access token |
| `user` | User object (JSON) |

### Key Functions

| Function | Purpose |
|----------|---------|
| `isLoggedIn()` | Checks if `authToken` exists in localStorage |
| `getCurrentUser()` | Parses user object from localStorage |
| `logout()` | Removes `authToken` and `user` from localStorage |
| `requestOtp(mobile)` | `POST /api/auth/request-otp` — sends SMS OTP |
| `verifyOtp(mobile, code)` | `POST /api/auth/verify-otp` — verifies and returns JWT |

### Auth Events

| Event | Trigger | Listeners |
|-------|---------|-----------|
| `StorageEvent` on `authToken`/`user` | Cross-tab login/logout | Header |
| `authStateChanged` | Same-tab login/logout | Header |
| `refreshNotifications` | After listing creation | NotificationBell |
| `REFRESH_BALANCE_EVENT` | After balance-changing operation | Balance hooks |

---

**Last Updated:** February 2026
