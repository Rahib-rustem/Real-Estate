# Public App - Critical Tasks

**Priority:** CRITICAL
**Last Updated:** January 21, 2026

---

## Overview
These are critical Public App tasks that must be completed for production readiness.

---

## Tasks

### 1. Password Change Functionality
**Status:** NOT WORKING
**Impact:** Users cannot change/update passwords

**Problem:**
- Password change form exists in cabinet page
- Form shows TODO comment - backend not connected
- Security risk if users cannot change compromised passwords

**Location:**
- `apps/public/src/app/cabinet/page.tsx`

**Current Code (needs fix):**
```typescript
// TODO: Password change API call when backend endpoint is ready
```

**Action Required:**
- [ ] Create API function for password change
- [ ] Connect form submission to API
- [ ] Add proper error handling
- [ ] Show success/failure feedback

**Implementation:**
```typescript
// In lib/api.ts or similar
export const changePassword = async (currentPassword: string, newPassword: string) => {
  return api.post('/auth/change-password', { currentPassword, newPassword });
};

// In cabinet page
const handlePasswordChange = async () => {
  try {
    await changePassword(currentPassword, newPassword);
    toast.success('Password changed successfully');
  } catch (error) {
    toast.error('Failed to change password');
  }
};
```

**Acceptance Criteria:**
- [ ] User can enter current and new password
- [ ] Validation for password strength
- [ ] Success message on completion
- [ ] Error message on failure
- [ ] User remains logged in after change

---

### 2. Transaction History Display
**Status:** SHOWS PLACEHOLDER
**Impact:** Users cannot see their payment history

**Problem:**
- Transaction history section shows placeholder data
- Users need to verify their purchases

**Location:**
- `apps/public/src/app/cabinet/page.tsx`
- `apps/public/src/app/promotions/page.tsx`

**Action Required:**
- [ ] Fetch real transaction data from API
- [ ] Display transaction list with details
- [ ] Show transaction status (completed, pending, refunded)
- [ ] Add pagination for many transactions

**API Endpoint:**
```
GET /api/users/me/transactions
```

**Acceptance Criteria:**
- [ ] All user transactions displayed
- [ ] Transaction date, amount, status shown
- [ ] Promotion details visible
- [ ] Receipt/invoice downloadable (optional)

---

### 3. Error Boundary Implementation
**Status:** BASIC
**Impact:** App crashes show ugly errors

**Problem:**
- Some pages may crash without graceful handling
- Users see React error screens

**Location:**
- `apps/public/src/app/` - all pages

**Action Required:**
- [ ] Add global error boundary
- [ ] Create user-friendly error page
- [ ] Log errors for debugging
- [ ] Add retry functionality

**Implementation:**
```tsx
// Error boundary component
export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="error-page">
      <h2>Something went wrong</h2>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
```

**Acceptance Criteria:**
- [ ] Crashes show friendly error page
- [ ] Retry button works
- [ ] Errors logged to monitoring
- [ ] User can navigate away from error

---

### 4. Authentication Flow Robustness
**Status:** FUNCTIONAL
**Impact:** Users may get logged out unexpectedly

**Problem:**
- Token refresh logic needs verification
- Session handling needs testing

**Location:**
- `apps/public/src/` - auth context/hooks

**Action Required:**
- [ ] Test token expiration handling
- [ ] Verify automatic token refresh
- [ ] Test "remember me" functionality
- [ ] Handle concurrent session scenarios

**Acceptance Criteria:**
- [ ] User stays logged in for expected duration
- [ ] Token refreshes before expiration
- [ ] Expired sessions redirect to login
- [ ] Auth state persists on page refresh

---

### 5. Form Validation Enhancement
**Status:** BASIC
**Impact:** Bad data submitted, poor UX

**Problem:**
- Some forms have basic or no validation
- Error messages not user-friendly
- Missing field validation (phone, email format)

**Location:**
- `apps/public/src/app/create/` - listing creation
- `apps/public/src/app/cabinet/` - profile editing
- `apps/public/src/app/register/` - registration

**Action Required:**
- [ ] Add comprehensive validation rules
- [ ] Show inline error messages
- [ ] Validate on blur and submit
- [ ] Sanitize inputs for XSS prevention

**Fields to Validate:**
- [ ] Phone number format
- [ ] Email format
- [ ] Required fields
- [ ] Number ranges (price, area, rooms)
- [ ] Image file types and sizes
- [ ] Text length limits

---

## Completion Checklist

- [ ] Password change working end-to-end
- [ ] Transaction history shows real data
- [ ] Error boundaries implemented
- [ ] Auth flow tested thoroughly
- [ ] Form validation comprehensive

---

**Estimated Effort:** 4-5 days
**Assigned To:** Frontend Developer
**Review By:** Tech Lead
