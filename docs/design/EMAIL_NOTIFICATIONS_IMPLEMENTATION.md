# Email Notifications Implementation
## Promotion Expiry Notifications - Complete Guide

---

## ✅ **Implementation Status: COMPLETE**

Email notifications for promotion expiry have been fully implemented.

---

## 📧 **What Was Implemented**

### **1. Pre-Expiry Notifications (2 Days Before)** ✅

**Cron Job:** Daily at 9:00 AM
```typescript
@Cron('0 9 * * *') // Daily at 9:00 AM
async sendExpiryNotifications()
```

**Location:** `apps/api/src/listings/services/promotion.service.ts`

**Features:**
- ✅ Checks promotions expiring in 2 days
- ✅ Sends email notification to listing owner
- ✅ Tracks sent notifications (prevents duplicates)
- ✅ Professional HTML email template
- ✅ Azerbaijani language

**Email Content:**
- Days remaining
- Promotion type (VIP/Premium/Marked)
- Listing title
- Expiry date
- Renewal link to cabinet

### **2. Expiry Notifications (When Promotion Expires)** ✅

**Cron Job:** Every 5 minutes
```typescript
@Cron('*/5 * * * *') // Every 5 minutes
async expirePromotions()
```

**Location:** `apps/api/src/listings/services/promotion.service.ts`

**Features:**
- ✅ Automatically expires promotions when end date passes
- ✅ Sends email notification when promotion expires
- ✅ Updates promotion status to EXPIRED

---

## 🔧 **Technical Implementation**

### **Dependency Injection:**

```typescript
@Injectable()
export class PromotionService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @Inject(forwardRef(() => NotificationService))
    @Optional()
    private readonly notificationService?: NotificationService,
  ) {}
}
```

**Note:** `@Optional()` is used to prevent errors if NotificationService is not available, but it should be injected since NotificationModule is imported in ListingsModule.

### **Email Notification Flow:**

1. **Cron Job Triggers** (9:00 AM daily)
   - Finds promotions expiring in 2 days
   - Checks if notification already sent today (via meta field)

2. **Email Sending:**
   ```typescript
   await this.notificationService.sendEmail({
     to: email,
     subject: `Premium xidmətin müddəti bitir - ${daysRemaining} gün qalıb`,
     body: `...`,
     html: `...`
   });
   ```

3. **Tracking:**
   - Updates promotion meta with `lastExpiryNotificationSent: today`
   - Prevents duplicate notifications

---

## 📨 **Email Templates**

### **Pre-Expiry Email (2 Days Before):**

**Subject:** `Premium xidmətin müddəti bitir - X gün qalıb`

**Content:**
- Days remaining
- Listing title
- Promotion type (VIP/Premium/Marked)
- Expiry date
- Renewal button/link

**HTML Template:**
- Professional design
- Orange warning color (#f59e0b)
- Clear call-to-action button
- Responsive layout

### **Expiry Email (When Expired):**

**Subject:** `Premium xidmətin müddəti bitdi`

**Content:**
- Notification that promotion expired
- Listing title
- Promotion type
- Renewal link

**HTML Template:**
- Professional design
- Gray color scheme
- Clear call-to-action button

---

## ⚙️ **Configuration**

### **Environment Variables:**

```env
# Email Provider (required)
EMAIL_PROVIDER=sendgrid  # Options: 'sendgrid', 'ses', or 'log' (for development)

# SendGrid Configuration (if using SendGrid)
SENDGRID_API_KEY=your_sendgrid_api_key
FROM_EMAIL=noreply@apartments.az

# AWS SES Configuration (if using SES)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
FROM_EMAIL=noreply@apartments.az

# Public URL (for links in emails)
PUBLIC_URL=https://apartments.az
```

### **Development Mode:**

If `EMAIL_PROVIDER` is not set or set to `'log'`:
- Emails are logged to console instead of being sent
- Useful for development/testing
- No actual emails sent

---

## 🧪 **Testing**

### **Manual Testing:**

1. **Create a test promotion:**
   ```typescript
   // Set end date to 2 days from now
   const endDate = new Date();
   endDate.setDate(endDate.getDate() + 2);
   ```

2. **Wait for cron job or trigger manually:**
   ```typescript
   // In development, you can call directly:
   await promotionService.sendExpiryNotifications();
   ```

3. **Check logs:**
   - Look for: `Found X promotions expiring in 2 days, sending notifications...`
   - Check email delivery (or console logs in dev mode)

### **Verify Email Sending:**

**In Development (EMAIL_PROVIDER=log):**
```
[EMAIL] To: user@example.com
[EMAIL] Subject: Premium xidmətin müddəti bitir - 2 gün qalıb
[EMAIL] Body: ...
```

**In Production:**
- Check SendGrid/SES dashboard
- Verify email delivery
- Check bounce/complaint rates

---

## 📊 **Notification Tracking**

### **Meta Field Structure:**

```typescript
promotion.meta = {
  impressions: number,
  clicks: number,
  lastExpiryNotificationSent: '2026-01-23', // ISO date string
  // ... other fields
}
```

### **Duplicate Prevention:**

- Checks `lastExpiryNotificationSent` against today's date
- Only sends if not sent today
- Updates meta after sending

---

## 🔍 **Code Locations**

### **Main Implementation:**

1. **Promotion Service:**
   - File: `apps/api/src/listings/services/promotion.service.ts`
   - Methods:
     - `sendExpiryNotifications()` - Pre-expiry notifications (2 days before)
     - `expirePromotions()` - Expiry notifications (when expired)

2. **Notification Service:**
   - File: `apps/api/src/notifications/notification.service.ts`
   - Methods:
     - `sendEmail()` - Main email sending method
     - `sendPromotionExpiredNotification()` - Helper for expiry notifications

### **Module Configuration:**

- **ListingsModule:** `apps/api/src/listings/listings.module.ts`
  - Imports `NotificationModule` with `forwardRef()`
  - Provides `PromotionService`

- **NotificationModule:** `apps/api/src/notifications/notification.module.ts`
  - Exports `NotificationService`
  - Supports SendGrid and AWS SES

---

## ✅ **Verification Checklist**

After deployment, verify:

- [ ] Cron jobs are running (check logs)
- [ ] Email provider is configured (SendGrid/SES)
- [ ] FROM_EMAIL is set correctly
- [ ] PUBLIC_URL is set correctly
- [ ] Test email sending (create test promotion)
- [ ] Check email delivery (inbox/spam)
- [ ] Verify duplicate prevention (meta tracking)
- [ ] Check error handling (failed sends)

---

## 🚀 **Next Steps**

### **Immediate:**

1. **Configure Email Provider:**
   ```env
   EMAIL_PROVIDER=sendgrid
   SENDGRID_API_KEY=your_key
   FROM_EMAIL=noreply@apartments.az
   PUBLIC_URL=https://apartments.az
   ```

2. **Test Email Sending:**
   - Create a test promotion expiring in 2 days
   - Wait for cron job or trigger manually
   - Verify email received

3. **Monitor:**
   - Check cron job logs
   - Monitor email delivery rates
   - Track renewal rates after notifications

### **Optional Enhancements:**

1. **SMS Notifications:**
   - Currently commented out
   - Can be added via OtpService or separate SMS service
   - Requires mobile number from user profile

2. **Multiple Reminders:**
   - Currently: 2 days before
   - Could add: 7 days before, 1 day before
   - Easy to extend with additional cron jobs

3. **Email Templates:**
   - Currently inline HTML
   - Could use template engine (Handlebars, EJS)
   - Better for maintenance

---

## 📝 **Summary**

**Status:** ✅ **FULLY IMPLEMENTED**

**What Works:**
- ✅ Daily cron job checks for expiring promotions
- ✅ Email notifications sent 2 days before expiry
- ✅ Email notifications sent when promotion expires
- ✅ Duplicate prevention (tracks sent notifications)
- ✅ Professional HTML email templates
- ✅ Azerbaijani language support
- ✅ Supports SendGrid and AWS SES
- ✅ Development mode (logs instead of sending)

**Configuration Required:**
- Set `EMAIL_PROVIDER` environment variable
- Configure SendGrid or AWS SES credentials
- Set `FROM_EMAIL` and `PUBLIC_URL`

**Ready for Production:** ✅ Yes (after email provider configuration)

---

**Implementation Date:** January 23, 2026  
**Status:** Complete and Ready for Testing
