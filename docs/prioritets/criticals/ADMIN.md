# Admin Panel - Critical Tasks

**Priority:** CRITICAL
**Last Updated:** January 21, 2026

---

## Overview
These are critical Admin Panel tasks that must be completed for production readiness.

---

## Tasks

### 1. Statistics Dashboard - Real Data
**Status:** SHOWS PLACEHOLDERS
**Impact:** Admins cannot see real metrics

**Problem:**
- Statistics page shows placeholder values ("—")
- Charts may not display real data
- Key metrics not calculated

**Location:**
- `apps/admin/src/pages/Statistics.tsx`

**Action Required:**
- [ ] Connect to real API endpoints for statistics
- [ ] Implement date range filtering with real data
- [ ] Display actual counts for:
  - Total listings
  - Pending moderation
  - Active users
  - Revenue/transactions
  - New registrations

**API Endpoints Needed:**
```
GET /api/admin/statistics/overview
GET /api/admin/statistics/listings
GET /api/admin/statistics/users
GET /api/admin/statistics/revenue
GET /api/admin/statistics/chart-data?from=&to=
```

**Acceptance Criteria:**
- [ ] All statistic cards show real numbers
- [ ] Charts display actual trends
- [ ] Date filtering works correctly
- [ ] Data refreshes on page load
- [ ] Loading states while fetching

---

### 2. Transaction Data Verification
**Status:** NEEDS VERIFICATION
**Impact:** Financial reporting inaccurate

**Problem:**
- Transactions page exists but data accuracy unknown
- Refund functionality not tested
- Revenue calculations may be incorrect

**Location:**
- `apps/admin/src/pages/Transactions.tsx`

**Action Required:**
- [ ] Verify transaction list shows all payments
- [ ] Test refund processing
- [ ] Verify revenue totals are accurate
- [ ] Check dispute resolution workflow

**Acceptance Criteria:**
- [ ] All Stripe transactions appear in list
- [ ] Refunds process correctly
- [ ] Transaction status updates in real-time
- [ ] Export includes all transaction details

---

### 3. Moderation Queue Performance
**Status:** FUNCTIONAL BUT NEEDS OPTIMIZATION
**Impact:** Slow moderation during high volume

**Problem:**
- Moderation queue may slow down with many pending listings
- Bulk operations need verification

**Location:**
- `apps/admin/src/pages/ModerationQueue.tsx`

**Action Required:**
- [ ] Test with 100+ pending listings
- [ ] Verify bulk approve/reject works
- [ ] Check validation score accuracy
- [ ] Optimize data fetching

**Acceptance Criteria:**
- [ ] Page loads in < 2 seconds with 100 items
- [ ] Bulk operations complete successfully
- [ ] Validation scores display correctly
- [ ] Rejection reasons save properly

---

### 4. Audit Log Completeness
**Status:** FUNCTIONAL
**Impact:** Compliance and security tracking

**Problem:**
- Need to verify all admin actions are logged
- Ensure logs cannot be tampered with

**Location:**
- `apps/admin/src/pages/AuditLogs.tsx`
- `apps/api/src/audit/`

**Action Required:**
- [ ] Verify all CRUD operations logged
- [ ] Check user identification in logs
- [ ] Test log filtering and search
- [ ] Verify export functionality

**Actions to Log:**
- [ ] Listing approve/reject
- [ ] User status changes
- [ ] Admin user creation/modification
- [ ] Role/permission changes
- [ ] Settings modifications
- [ ] Bulk operations

---

### 5. Role-Based Access Control Testing
**Status:** IMPLEMENTED
**Impact:** Security vulnerability if broken

**Problem:**
- RBAC implemented but needs comprehensive testing
- Super admin protection must be verified

**Location:**
- `apps/admin/src/pages/RolesPermissions.tsx`
- `apps/admin/src/contexts/AuthContext.tsx`

**Action Required:**
- [ ] Test each role's access restrictions
- [ ] Verify super admin cannot be deleted
- [ ] Test permission inheritance
- [ ] Verify API-level permission checks

**Acceptance Criteria:**
- [ ] Moderator cannot access admin settings
- [ ] Viewer cannot perform write operations
- [ ] Super admin has full access
- [ ] Invalid permissions show 403 error

---

## Completion Checklist

- [ ] Statistics dashboard shows real data
- [ ] Transaction data verified accurate
- [ ] Moderation queue optimized
- [ ] Audit logs complete
- [ ] RBAC fully tested

---

**Estimated Effort:** 4-5 days
**Assigned To:** Frontend Developer + Backend Developer
**Review By:** Tech Lead
