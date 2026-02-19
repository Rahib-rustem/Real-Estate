# TODO: API — Auth & Payments

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Phone-based OTP authentication | DONE | Redis-stored, 5-min TTL |
| 2 | JWT access + refresh tokens | DONE | 15min / 7 days |
| 3 | Rate limiting (OTP requests) | DONE | 3/phone/5min |
| 4 | SMS providers (Twilio + log) | DONE | Dynamic import |
| 5 | Kapital Bank payment integration | DONE | REST API, HPP |
| 6 | Payment webhook processing | DONE | Idempotent |
| 7 | Mock payment provider for dev | DONE | |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Test Kapital Bank end-to-end in production | P1 | `payments/providers/kapitalbank.provider.ts` | Test with real bank credentials, verify callback flow works |
| 2 | Test Twilio SMS delivery in production | P1 | `auth/otp.service.ts` | Test with real Twilio credentials, verify OTP delivery |
| 3 | Add additional payment providers (Epoint, AzeriCard) | P3 | `payments/providers/` | Optional expansion. Interface already supports it |
