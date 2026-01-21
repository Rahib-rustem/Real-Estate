# Public App - Need To Do Tasks

**Priority:** IMPORTANT (Not Critical)
**Last Updated:** January 21, 2026

---

## Overview
These are important Public App tasks that should be completed after critical tasks.

---

## Tasks

### 1. Real-time Notifications
**Status:** NOT IMPLEMENTED
**Impact:** Users miss important updates

**Problem:**
- No WebSocket connection for real-time updates
- Users must refresh to see new notifications
- Listing status changes not pushed

**Location:**
- Need to implement across app

**Action Required:**
- [ ] Connect Socket.IO client
- [ ] Subscribe to user-specific notifications
- [ ] Show notification badge updates
- [ ] Display toast for new notifications
- [ ] Handle listing status changes

**Implementation:**
```typescript
// useNotifications hook
const useNotifications = () => {
  useEffect(() => {
    socket.on('notification', (data) => {
      addNotification(data);
      showToast(data.message);
    });

    return () => socket.off('notification');
  }, []);
};
```

---

### 2. Advanced Search Features
**Status:** BASIC
**Impact:** Users cannot find specific listings

**Problem:**
- Search may be limited
- No saved searches
- No search suggestions

**Action Required:**
- [ ] Add autocomplete suggestions
- [ ] Save recent searches
- [ ] Save search filters as alerts
- [ ] Add "similar to" search

**Features:**
- [ ] Location autocomplete
- [ ] Price range suggestions
- [ ] Recent search history
- [ ] "Notify me" for saved searches

---

### 3. Image Gallery Enhancement
**Status:** BASIC
**Impact:** Poor listing viewing experience

**Problem:**
- Basic image gallery
- No zoom functionality
- No fullscreen mode
- No virtual tour support

**Location:**
- `apps/public/src/app/listings/[id]/`

**Action Required:**
- [ ] Add image zoom on hover
- [ ] Implement fullscreen gallery
- [ ] Add keyboard navigation (arrows)
- [ ] Support 360 photos (future)
- [ ] Add image lazy loading

---

### 4. Map Integration Enhancement
**Status:** BASIC/UNKNOWN
**Impact:** Location visualization limited

**Problem:**
- Map may be basic
- No interactive features
- No nearby points of interest

**Action Required:**
- [ ] Add interactive map to listing detail
- [ ] Show nearby amenities (metro, schools)
- [ ] Add street view integration
- [ ] Map view for search results
- [ ] Draw search area on map

---

### 5. Comparison Feature
**Status:** NOT IMPLEMENTED
**Impact:** Users cannot compare listings

**Problem:**
- No way to compare multiple listings
- Users open multiple tabs
- Decision making difficult

**Action Required:**
- [ ] Add "Compare" button to listings
- [ ] Create comparison page
- [ ] Show side-by-side comparison
- [ ] Highlight differences
- [ ] Maximum 4 listings comparison

**Comparison Table:**
```
| Feature    | Listing 1 | Listing 2 | Listing 3 |
|------------|-----------|-----------|-----------|
| Price      | $50,000   | $55,000   | $48,000   |
| Area       | 80m²      | 85m²      | 75m²      |
| Rooms      | 3         | 3         | 2         |
| Floor      | 5/9       | 3/12      | 7/16      |
```

---

### 6. Share Functionality
**Status:** BASIC
**Impact:** Limited viral potential

**Problem:**
- Basic share options
- No social media previews
- Cannot share search results

**Action Required:**
- [ ] Add share to WhatsApp, Telegram
- [ ] Implement Open Graph tags
- [ ] Add "Copy link" button
- [ ] Share search results
- [ ] Track share analytics

---

### 7. Print-Friendly View
**Status:** NOT IMPLEMENTED
**Impact:** Cannot print listing details

**Problem:**
- Printing listing page shows navigation
- No dedicated print layout
- Cannot generate PDF

**Action Required:**
- [ ] Create print stylesheet
- [ ] Add "Print" button
- [ ] Generate PDF option
- [ ] Include QR code with listing link

---

### 8. Accessibility Improvements
**Status:** PARTIAL
**Impact:** Excludes users with disabilities

**Problem:**
- May not be fully accessible
- Screen reader support unknown
- Keyboard navigation limited

**Action Required:**
- [ ] Add ARIA labels
- [ ] Ensure keyboard navigation
- [ ] Add skip links
- [ ] Test with screen reader
- [ ] Check color contrast

**WCAG Checklist:**
- [ ] Images have alt text
- [ ] Forms have labels
- [ ] Focus visible
- [ ] No keyboard traps
- [ ] Color not only indicator

---

### 9. Performance Optimization
**Status:** NEEDS REVIEW
**Impact:** Slow page loads

**Problem:**
- May have performance issues
- Large images not optimized
- Bundle size unknown

**Action Required:**
- [ ] Audit with Lighthouse
- [ ] Implement image lazy loading
- [ ] Optimize bundle size
- [ ] Add loading skeletons
- [ ] Implement service worker

**Performance Targets:**
- [ ] LCP < 2.5s
- [ ] FID < 100ms
- [ ] CLS < 0.1
- [ ] TTI < 3.5s

---

### 10. Contact Form Enhancement
**Status:** BASIC
**Impact:** Lost leads

**Problem:**
- Basic contact form
- No tracking
- No auto-response

**Action Required:**
- [ ] Add contact form to listing page
- [ ] Track form submissions
- [ ] Send auto-response email
- [ ] Show phone after login
- [ ] Add "Call" button for mobile

---

### 11. User Onboarding
**Status:** NOT IMPLEMENTED
**Impact:** New users confused

**Problem:**
- No guidance for new users
- Features not discoverable
- High bounce rate possible

**Action Required:**
- [ ] Add welcome tour for new users
- [ ] Highlight key features
- [ ] Show tips on first visit
- [ ] Progress indicator for profile

---

### 12. Listing Draft Auto-save
**Status:** UNKNOWN
**Impact:** Users lose progress

**Problem:**
- If user navigates away, draft may be lost
- Long forms frustrating

**Action Required:**
- [ ] Auto-save draft every 30 seconds
- [ ] Save to localStorage as backup
- [ ] Show "Draft saved" indicator
- [ ] Restore draft on return

---

## Completion Checklist

- [ ] Real-time notifications
- [ ] Advanced search
- [ ] Image gallery enhanced
- [ ] Map integration improved
- [ ] Comparison feature
- [ ] Share functionality
- [ ] Print-friendly view
- [ ] Accessibility improvements
- [ ] Performance optimized
- [ ] Contact form enhanced
- [ ] User onboarding
- [ ] Draft auto-save

---

**Estimated Effort:** 15-20 days
**Assigned To:** Frontend Developer
**Review By:** Tech Lead
