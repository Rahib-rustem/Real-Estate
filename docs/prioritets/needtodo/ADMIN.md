# Admin Panel - Need To Do Tasks

**Priority:** IMPORTANT (Not Critical)
**Last Updated:** January 21, 2026

---

## Overview
These are important Admin Panel tasks that should be completed after critical tasks.

---

## Tasks

### 1. Export Functionality Enhancement
**Status:** CSV ONLY
**Impact:** Limited reporting capabilities

**Problem:**
- Only CSV export available
- Business may need PDF/Excel reports
- No scheduled report generation

**Location:**
- `apps/admin/src/pages/Listings.tsx`
- `apps/admin/src/pages/Transactions.tsx`

**Action Required:**
- [ ] Add PDF export for transactions
- [ ] Add Excel export for listings
- [ ] Include charts in PDF reports
- [ ] Add date range to exports

**Export Options:**
```typescript
const exportOptions = [
  { label: 'CSV', format: 'csv' },
  { label: 'Excel', format: 'xlsx' },
  { label: 'PDF Report', format: 'pdf' },
];
```

---

### 2. Bulk Email/SMS Notifications
**Status:** NOT IMPLEMENTED
**Impact:** Cannot mass communicate with users

**Problem:**
- No way to send bulk notifications
- Cannot notify users of system updates
- Cannot send promotional messages

**Action Required:**
- [ ] Create bulk notification page
- [ ] Add recipient filtering (by tier, status, etc.)
- [ ] Preview before sending
- [ ] Track delivery status
- [ ] Add scheduling option

**UI Components:**
- [ ] Recipient selector with filters
- [ ] Message composer with templates
- [ ] Preview panel
- [ ] Send confirmation modal
- [ ] Delivery status tracker

---

### 3. Advanced Search/Filtering
**Status:** BASIC
**Impact:** Finding specific records difficult

**Problem:**
- Search may be limited to basic fields
- No saved search filters
- No advanced query builder

**Location:**
- All listing pages in admin

**Action Required:**
- [ ] Add multi-field search
- [ ] Save filter presets
- [ ] Add date range filters everywhere
- [ ] Add "contains/equals/starts with" options

**Filter Enhancements:**
```typescript
const advancedFilters = {
  search: {
    field: 'title' | 'description' | 'address',
    operator: 'contains' | 'equals' | 'startsWith',
    value: string
  },
  dateRange: {
    field: 'createdAt' | 'updatedAt',
    from: Date,
    to: Date
  },
  // ... more filters
};
```

---

### 4. Dashboard Customization
**Status:** FIXED LAYOUT
**Impact:** Different admins need different views

**Problem:**
- Dashboard shows same widgets for everyone
- Cannot rearrange or hide widgets
- No personal preferences

**Action Required:**
- [ ] Add drag-and-drop widget arrangement
- [ ] Allow hiding/showing widgets
- [ ] Save layout preferences per user
- [ ] Add widget resize option

---

### 5. Keyboard Shortcuts
**Status:** NOT IMPLEMENTED
**Impact:** Power users less efficient

**Problem:**
- No keyboard navigation
- Must use mouse for everything
- Slower workflow

**Action Required:**
- [ ] Add global keyboard shortcuts
- [ ] Navigate between pages (g+l = listings)
- [ ] Quick actions (a = approve, r = reject)
- [ ] Search shortcut (/)
- [ ] Display shortcut help (?)

**Shortcuts to Implement:**
```
/        - Focus search
g + d    - Go to Dashboard
g + l    - Go to Listings
g + m    - Go to Moderation
g + u    - Go to Users
a        - Approve selected
r        - Reject selected
?        - Show shortcuts help
```

---

### 6. Activity Log in Real-time
**Status:** STATIC
**Impact:** Miss important actions

**Problem:**
- Audit logs need manual refresh
- No real-time activity feed
- Cannot see what other admins are doing

**Action Required:**
- [ ] Add WebSocket for real-time updates
- [ ] Show live activity feed
- [ ] Notification for important actions
- [ ] "Currently editing" indicators

---

### 7. Batch Action Improvements
**Status:** BASIC
**Impact:** Risky bulk operations

**Problem:**
- Batch actions need better confirmation
- No preview of affected items
- No undo option

**Action Required:**
- [ ] Show preview of affected items
- [ ] Add two-step confirmation for destructive actions
- [ ] Implement soft delete with undo
- [ ] Show progress for large batches

**Batch Confirmation:**
```typescript
// Before
"Are you sure you want to delete 50 items?"

// After
"You are about to delete 50 listings:
- 30 pending listings
- 15 rejected listings
- 5 expired listings

This action cannot be undone. Type 'DELETE' to confirm."
```

---

### 8. Performance Monitoring Widget
**Status:** NOT IMPLEMENTED
**Impact:** Cannot monitor system health

**Problem:**
- No visibility into system performance
- Cannot see API response times
- No error rate monitoring

**Action Required:**
- [ ] Add performance dashboard widget
- [ ] Show API response time averages
- [ ] Display error rates
- [ ] Show active users count
- [ ] Memory/CPU usage (if available)

---

### 9. User Impersonation
**Status:** NOT IMPLEMENTED
**Impact:** Cannot debug user issues

**Problem:**
- Cannot see what user sees
- Debugging user issues difficult
- Must ask for screenshots

**Action Required:**
- [ ] Add "View as User" feature
- [ ] Log all impersonation sessions
- [ ] Restrict to super admin only
- [ ] Show clear indicator when impersonating

---

### 10. Notification Preferences
**Status:** NOT IMPLEMENTED
**Impact:** Admin notification overload

**Problem:**
- Admins receive all notifications
- Cannot filter by importance
- No email/push notification settings

**Action Required:**
- [ ] Add notification preferences page
- [ ] Filter by notification type
- [ ] Set email notification frequency
- [ ] Enable/disable push notifications

---

## Completion Checklist

- [ ] Export to PDF/Excel added
- [ ] Bulk notifications implemented
- [ ] Advanced search added
- [ ] Dashboard customization
- [ ] Keyboard shortcuts
- [ ] Real-time activity log
- [ ] Batch action improvements
- [ ] Performance monitoring
- [ ] User impersonation
- [ ] Notification preferences

---

**Estimated Effort:** 10-15 days
**Assigned To:** Frontend Developer
**Review By:** Tech Lead
