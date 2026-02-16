# Email Setup Guide

## Overview

The platform sends transactional emails for key user actions (registration, purchases, trial events, etc.). By default, `EMAIL_PROVIDER=log` — emails are only printed to the console. To send real emails, configure one of the supported providers below.

## Supported Providers

| Provider | Env Value | Best For |
|----------|-----------|----------|
| SendGrid | `sendgrid` | Recommended. Simple setup, free tier (100 emails/day) |
| AWS SES | `ses` | Already on AWS infrastructure, high volume, lower cost |
| Log | `log` | Development/testing only (prints to console) |

---

## Option 1: SendGrid (Recommended)

### Step 1: Create SendGrid Account
1. Go to [https://sendgrid.com](https://sendgrid.com) and create an account
2. Navigate to **Settings → API Keys**
3. Click **Create API Key** with "Mail Send" permission
4. Copy the key (starts with `SG.`)

### Step 2: Verify Sender
1. Go to **Settings → Sender Authentication**
2. Either verify a **single sender** (quick, for testing) or **authenticate your domain** (required for production)
3. For production: authenticate `apartments.az` domain by adding DNS records (CNAME) that SendGrid provides

### Step 3: Configure Environment Variables
Update `apps/api/.env`:

```env
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.your_api_key_here
FROM_EMAIL=noreply@apartments.az
```

### Step 4: Restart API
```bash
# Development
npm run start:dev --filter=api

# Production
pm2 restart api
```

---

## Option 2: AWS SES

### Step 1: Enable SES in AWS Console
1. Go to AWS Console → **SES (Simple Email Service)**
2. Select your preferred region (e.g., `eu-west-1`)

### Step 2: Verify Sender Identity
1. Go to **Verified identities → Create identity**
2. Choose **Domain** and enter `apartments.az`
3. Add the DNS records (DKIM, SPF) that AWS provides
4. Wait for verification (usually 24-72 hours)

### Step 3: Move Out of Sandbox (Production)
- By default, SES is in **sandbox mode** (can only send to verified emails)
- Request production access: SES → **Account dashboard → Request production access**
- Describe your use case (transactional emails for real estate platform)

### Step 4: Create IAM Credentials
1. Go to **IAM → Users → Create user**
2. Attach policy: `AmazonSESFullAccess`
3. Create access key for the user
4. Copy Access Key ID and Secret Access Key

### Step 5: Configure Environment Variables
Update `apps/api/.env`:

```env
EMAIL_PROVIDER=ses
AWS_REGION=eu-west-1
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
FROM_EMAIL=noreply@apartments.az
```

### Step 6: Restart API
```bash
pm2 restart api
```

---

## All Email Notifications

The platform sends the following emails:

| # | Email | When It Triggers |
|---|-------|-----------------|
| 1 | Welcome | New user registers (OTP verified) |
| 2 | Listing approved | Admin approves a listing |
| 3 | Listing rejected | Admin rejects a listing |
| 4 | Listing payment required | Listing approved but needs payment |
| 5 | Listing expiring | Listing about to expire (3/1 day warning) |
| 6 | Listing expired | Listing expired via cron |
| 7 | Package purchased | User buys a package |
| 8 | Package activated | Package status set to ACTIVE |
| 9 | Package expiring | Package about to expire (7/3/1 day warning) |
| 10 | Promotion purchased | User buys premium promotion |
| 11 | Promotion expired | Promotion period ends |
| 12 | Balance top-up | User tops up personal account |
| 13 | Business application approved | Admin approves agency/complex |
| 14 | Business application rejected | Admin rejects application |
| 15 | Business application note | Admin sends note to applicant |
| 16 | Trial started | First listing published under trial |
| 17 | Trial expiring | Trial about to expire (3/1 day warning) |
| 18 | Trial expired | Trial ended, grace period started |
| 19 | Free promotion gift | Admin gifts free promotion |
| 20 | Agency join request | User requests to join agency |
| 21 | Agency join approved/rejected | Agency owner responds to request |
| 22 | Package auto-renewal success/failure | Recurring package renewal |
| 23 | Promotion auto-renewal success/failure | Recurring promotion renewal |

## Testing

### Verify in Development (log mode)
With `EMAIL_PROVIDER=log`, trigger any action (e.g., register a user) and check API console output:

```
[EMAIL] To: user@example.com
[EMAIL] Subject: Apartments.az-a xoş gəlmisiniz!
```

### Verify with Real Provider
1. Set `EMAIL_PROVIDER=sendgrid` (or `ses`)
2. Trigger an action
3. Check the recipient inbox (and spam folder)
4. Check API logs for `Email sent via SendGrid to: ...`

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Emails not sending | Check `EMAIL_PROVIDER` is set to `sendgrid` or `ses` (not `log`) |
| SendGrid 403 error | API key doesn't have "Mail Send" permission |
| SendGrid 403 sender | `FROM_EMAIL` domain not verified in SendGrid |
| SES "Email address not verified" | Still in sandbox mode, or sender domain not verified |
| SES "Throttling" | Request production access to increase sending limits |
| Emails going to spam | Authenticate domain (DKIM + SPF + DMARC) in your provider |
| No error but no email | Check spam folder; verify recipient email is correct |

## Production Checklist

- [ ] Choose provider (SendGrid or SES)
- [ ] Verify/authenticate `apartments.az` domain
- [ ] Set up DKIM, SPF, and DMARC DNS records
- [ ] Set environment variables on production server
- [ ] If SES: request production access (exit sandbox)
- [ ] Test by triggering a real action (e.g., register new user)
- [ ] Confirm email arrives in inbox (not spam)
- [ ] Monitor delivery rates in provider dashboard
