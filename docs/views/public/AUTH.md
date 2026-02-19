# View: Authentication

## Routes

| Route | Page | Description |
|-------|------|-------------|
| `/login` | `app/login/page.tsx` | Login with phone + OTP |
| `/register` | `app/register/page.tsx` | Register with phone + OTP |
| `/account` | `app/account/page.tsx` | Account settings |

## Login/Register Flow

1. User enters phone number
2. Click "Send OTP" → `POST /api/auth/request-otp`
3. 6-digit code sent via SMS
4. User enters code → `POST /api/auth/verify-otp`
5. JWT tokens stored in cookies/localStorage
6. Redirect to homepage or previous page

## Components

| Component | Location | Purpose |
|-----------|----------|---------|
| LoginForm | `modules/auth/components/` | Phone input + OTP verify |
| RegisterForm | `modules/auth/views/` | Registration form |
| OTPInput | `modules/auth/components/` | 6-digit OTP input |

## Other Pages

| Route | Description |
|-------|-------------|
| `/about` | About page |
| `/contact` | Contact form |
| `/faq` | FAQ page |
| `/terms` | Terms of service |
| `/privacy` | Privacy policy |
| `/favorites` | User's favorited listings |
| `/dashboard` | Dashboard (alias for cabinet) |
| `/newsletter/verify/:token` | Email newsletter verification |

## Status: COMPLETE

- Phone-based OTP login ✅
- Registration flow ✅
- JWT token management ✅
- Protected routes ✅
- Account settings ✅
- Static pages (about, contact, FAQ, terms, privacy) ✅
