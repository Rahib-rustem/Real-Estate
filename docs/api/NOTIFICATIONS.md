# API: Notifications System

## Overview

Three notification channels: email (SendGrid/SES), SMS (Twilio), in-app (database + API).

**Files:** `notifications/notification.service.ts` (23 email methods, 1300+ lines), `notifications/customer-notification.service.ts`, `notifications/admin-notification.service.ts`

## Email Notifications (23 types)

| # | Email | Trigger |
|---|-------|---------|
| 1 | Welcome | New user registers (OTP verified) |
| 2 | Listing approved | Admin approves listing |
| 3 | Listing rejected | Admin rejects listing |
| 4 | Listing payment required | Listing approved, needs payment |
| 5 | Listing expiring | 3/1 day warning |
| 6 | Listing expired | Cron expires listing |
| 7 | Package purchased | User buys package |
| 8 | Package activated | Package status → ACTIVE |
| 9 | Package expiring | 7/3/1 day warning |
| 10 | Promotion purchased | User buys promotion |
| 11 | Promotion expired | Promotion period ends |
| 12 | Balance top-up | User tops up personal account |
| 13 | Business app approved | Admin approves agency/complex |
| 14 | Business app rejected | Admin rejects application |
| 15 | Business app note | Admin sends note |
| 16 | Trial started | First publish under trial |
| 17 | Trial expiring | 3/1 day warning |
| 18 | Trial expired | Trial ended, grace started |
| 19 | Free promotion gift | Admin gifts free promotion |
| 20 | Agency join request | User requests to join agency |
| 21 | Agency join response | Agency owner responds |
| 22 | Package auto-renewal | Success/failure notification |
| 23 | Promotion auto-renewal | Success/failure notification |

## Email Providers

| Provider | Env Value | Status |
|----------|-----------|--------|
| SendGrid | `EMAIL_PROVIDER=sendgrid` | Production (recommended) |
| AWS SES | `EMAIL_PROVIDER=ses` | Production (alternative) |
| Console | `EMAIL_PROVIDER=log` | Development only |

## In-App Notifications

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/notifications` | Yes | Get user's notifications (paginated) |
| PATCH | `/api/notifications/:id/read` | Yes | Mark as read |
| PATCH | `/api/notifications/read-all` | Yes | Mark all as read |
| GET | `/api/notifications/unread-count` | Yes | Unread count |

Stored in `CustomerNotification` entity. Admin notifications in `AdminNotification`.

## SMS (OTP only)

- Only used for OTP verification
- Provider: Twilio (prod), console (dev)
- See [AUTH.md](./AUTH.md) for details

## Status: COMPLETE

- 23 email types ✅
- SendGrid provider ✅
- AWS SES provider ✅
- Console log provider ✅
- In-app notifications ✅
- Admin notifications ✅
- Dynamic imports (no required deps in dev) ✅
