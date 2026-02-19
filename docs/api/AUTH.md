# API: Authentication System

## Overview

Phone-based OTP authentication with JWT tokens. No password — users verify via SMS code.

**Files:** `auth/auth.service.ts`, `auth/auth.controller.ts`, `auth/otp.service.ts`

## Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/auth/request-otp` | No | Send OTP to phone number |
| POST | `/api/auth/verify-otp` | No | Verify OTP, return JWT tokens |
| POST | `/api/auth/refresh` | No | Refresh access token |
| GET | `/api/auth/me` | Yes | Get current user profile |
| PATCH | `/api/auth/profile` | Yes | Update profile (name, email, avatar) |

## OTP Flow

```
1. User enters phone number → POST /auth/request-otp
2. Server generates 6-digit code → stores in Redis (5 min TTL)
3. SMS sent via provider (Twilio prod, console dev)
4. User enters code → POST /auth/verify-otp
5. Server verifies code → creates/finds Customer → returns JWT tokens
6. Access token: 15 min, Refresh token: 7 days
```

## Rate Limiting

- OTP requests: max 3 per phone per 5 minutes
- OTP verify: max 5 attempts per code
- Stored in Redis with TTL

## SMS Providers

| Provider | Env Value | Status |
|----------|-----------|--------|
| Twilio | `SMS_PROVIDER=twilio` | Production ready |
| Console log | `SMS_PROVIDER=log` | Development only |

**Config:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`

## JWT Guards

| Guard | Usage |
|-------|-------|
| `JwtAuthGuard` | Requires valid access token |
| `AdminAuthGuard` | Requires admin JWT |
| `@Public()` | Skips auth for endpoint |
| `@CurrentUser()` | Injects authenticated user |

## Customer Entity (created on first OTP verify)

| Field | Description |
|-------|-------------|
| phone | Unique, required |
| profileData | JSONB: name, email, avatar |
| userType | `customer` / `agent` |
| ownerType | `individual` / `agent` |
| isVerified | true after first OTP |
| isSuspended | Admin can suspend |

## Status: COMPLETE

- OTP request/verify ✅
- JWT access + refresh tokens ✅
- Profile update ✅
- Rate limiting ✅
- SMS providers (Twilio + log) ✅
- Guards and decorators ✅
