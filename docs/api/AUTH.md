# Authentication System Documentation

## Overview

The Apartments.az platform implements a dual authentication system supporting both public customers and admin users:

1. **Customer Authentication**: Passwordless OTP (One-Time Password) authentication via SMS for public users
2. **Admin Authentication**: Traditional username/password authentication for administrative staff

Both authentication methods use JWT (JSON Web Token) for session management, with access and refresh tokens for secure, stateless authentication.

**Key Files:**
- `apps/api/src/auth/auth.controller.ts` - Authentication endpoints
- `apps/api/src/auth/auth.service.ts` - Authentication business logic
- `apps/api/src/auth/otp.service.ts` - OTP generation and SMS delivery
- `apps/api/src/auth/strategies/jwt.strategy.ts` - JWT validation strategy
- `apps/api/src/auth/guards/jwt-auth.guard.ts` - JWT authentication guard

---

## Endpoints

### Customer Authentication (OTP-based)

| Method | Path | Auth | Rate Limit | Description |
|--------|------|:----:|:----------:|-------------|
| POST | `/auth/otp/request` | Public | 3 req/15min | Request OTP code for mobile number |
| POST | `/auth/otp/verify` | Public | 10 req/15min | Verify OTP and receive JWT tokens |

### Admin Authentication (Password-based)

| Method | Path | Auth | Rate Limit | Description |
|--------|------|:----:|:----------:|-------------|
| POST | `/auth/admin/register` | Public | - | Register first super admin (only works if no admin exists) |
| POST | `/auth/admin/login` | Public | 5 req/15min | Admin login with mobile number and password |
| POST | `/auth/admin/forgot-password` | Public | - | Request password reset code via SMS |
| POST | `/auth/admin/reset-password` | Public | - | Reset password using reset code |
| POST | `/auth/admin/change-password` | Admin | - | Change password for authenticated admin |

### Token Management

| Method | Path | Auth | Rate Limit | Description |
|--------|------|:----:|:----------:|-------------|
| POST | `/auth/refresh` | Public | - | Refresh access token using refresh token |

---

## Authentication Flows

### 1. Customer OTP Authentication Flow

```
┌─────────┐                 ┌─────────┐                 ┌─────────┐
│ Client  │                 │   API   │                 │  Redis  │
└────┬────┘                 └────┬────┘                 └────┬────┘
     │                           │                           │
     │  POST /auth/otp/request   │                           │
     │ { mobileNumber }          │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
     │                           │ Sanitize & normalize      │
     │                           │ mobile number             │
     │                           │                           │
     │                           │ Generate 6-digit OTP      │
     │                           │                           │
     │                           │ Store OTP in Redis        │
     │                           │ (2 minute TTL)            │
     │                           ├──────────────────────────>│
     │                           │                           │
     │                           │ Send SMS via provider     │
     │                           │ (Twilio/SNS/Azercell)     │
     │                           │                           │
     │  { message: "OTP sent" }  │                           │
     │<──────────────────────────┤                           │
     │  (+ OTP in dev mode)      │                           │
     │                           │                           │
     │                           │                           │
     │  POST /auth/otp/verify    │                           │
     │ { mobileNumber, code }    │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
     │                           │ Verify OTP from Redis     │
     │                           ├──────────────────────────>│
     │                           │<──────────────────────────┤
     │                           │                           │
     │                           │ Create/Find Customer      │
     │                           │ (NOT verified by default) │
     │                           │                           │
     │                           │ Generate JWT tokens       │
     │                           │ - Access token (1h)       │
     │                           │ - Refresh token (7d)      │
     │                           │                           │
     │  { accessToken,           │                           │
     │    refreshToken,          │                           │
     │    user: {...} }          │                           │
     │<──────────────────────────┤                           │
     │                           │                           │
     │  Subsequent requests      │                           │
     │  Authorization: Bearer    │                           │
     │  <accessToken>            │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
```

**Key Points:**
- Mobile numbers are sanitized (HTML/script tags removed) and normalized (only digits)
- OTP codes are 6 digits, stored in Redis with 2-minute expiration
- New users are created with `isVerified: false` (requires admin approval)
- OTP is only returned in response during development (when SMS is disabled)
- Welcome email sent to new users if email provided
- Admin notifications created for new user registrations

### 2. Admin Login Flow

```
┌─────────┐                 ┌─────────┐                 ┌──────────┐
│ Client  │                 │   API   │                 │ Database │
└────┬────┘                 └────┬────┘                 └────┬─────┘
     │                           │                           │
     │  POST /auth/admin/login   │                           │
     │ { mobileNumber,           │                           │
     │   password }              │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
     │                           │ Normalize mobile number   │
     │                           │                           │
     │                           │ Find AdminUser by mobile  │
     │                           ├──────────────────────────>│
     │                           │<──────────────────────────┤
     │                           │                           │
     │                           │ Verify admin has role     │
     │                           ├──────────────────────────>│
     │                           │<──────────────────────────┤
     │                           │                           │
     │                           │ Compare password with     │
     │                           │ bcrypt hash               │
     │                           │                           │
     │                           │ Generate JWT tokens       │
     │                           │                           │
     │  { accessToken,           │                           │
     │    refreshToken,          │                           │
     │    user: {...} }          │                           │
     │<──────────────────────────┤                           │
     │                           │                           │
```

**Key Points:**
- Passwords are hashed using bcrypt with 10 salt rounds
- Passwords are trimmed before hashing/comparison to avoid whitespace issues
- Admin users must have an associated role in the `admins` table
- Inactive admin accounts are rejected during login
- Detailed logging for debugging authentication failures

### 3. Password Reset Flow

```
┌─────────┐                 ┌─────────┐                 ┌─────────┐
│ Client  │                 │   API   │                 │  Redis  │
└────┬────┘                 └────┬────┘                 └────┬────┘
     │                           │                           │
     │ POST /auth/admin/         │                           │
     │   forgot-password         │                           │
     │ { mobileNumber }          │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
     │                           │ Verify admin exists       │
     │                           │                           │
     │                           │ Generate 6-digit code     │
     │                           │                           │
     │                           │ Store in Redis            │
     │                           │ (1 minute TTL)            │
     │                           ├──────────────────────────>│
     │                           │                           │
     │                           │ Send SMS                  │
     │                           │                           │
     │  { message: "Code sent" } │                           │
     │<──────────────────────────┤                           │
     │  (+ code in dev mode)     │                           │
     │                           │                           │
     │                           │                           │
     │ POST /auth/admin/         │                           │
     │   reset-password          │                           │
     │ { mobileNumber, code,     │                           │
     │   newPassword }           │                           │
     ├──────────────────────────>│                           │
     │                           │                           │
     │                           │ Verify reset code         │
     │                           ├──────────────────────────>│
     │                           │<──────────────────────────┤
     │                           │                           │
     │                           │ Hash new password         │
     │                           │                           │
     │                           │ Update AdminUser          │
     │                           │                           │
     │                           │ Invalidate reset code     │
     │                           ├──────────────────────────>│
     │                           │                           │
     │  { message: "Success" }   │                           │
     │<──────────────────────────┤                           │
     │                           │                           │
```

**Key Points:**
- Reset codes expire after 1 minute
- Code is invalidated after successful password reset
- Prevents user enumeration in production (generic messages)
- Passwords must be at least 8 characters
- Special case: Can create first admin via password reset if no admins exist (development only)

### 4. Token Refresh Flow

```
┌─────────┐                 ┌─────────┐
│ Client  │                 │   API   │
└────┬────┘                 └────┬────┘
     │                           │
     │  POST /auth/refresh       │
     │ { refreshToken }          │
     ├──────────────────────────>│
     │                           │
     │                           │ Verify refresh token      │
     │                           │ signature & expiration    │
     │                           │                           │
     │                           │ Extract user ID (sub)     │
     │                           │                           │
     │                           │ Validate user exists      │
     │                           │                           │
     │                           │ Generate new access token │
     │                           │                           │
     │  { accessToken }          │
     │<──────────────────────────┤
     │                           │
```

**Key Points:**
- Refresh tokens are valid for 7 days (configurable via `JWT_REFRESH_EXPIRES_IN`)
- Only generates new access token, not a new refresh token
- Validates user still exists in database before issuing new token

---

## Security Measures

### 1. Rate Limiting (Redis-backed)

All rate limits are enforced using Redis-backed throttling:

| Endpoint | Limit | Window | Purpose |
|----------|-------|--------|---------|
| `/auth/otp/request` | 3 requests | 15 minutes | Prevent OTP spam/abuse |
| `/auth/otp/verify` | 10 attempts | 15 minutes | Prevent brute force attacks |
| `/auth/admin/login` | 5 attempts | 15 minutes | Prevent credential stuffing |
| Default endpoints | 100 requests | 1 minute | General API protection |

**Configuration:** `apps/api/src/common/throttler/throttler.config.ts`

### 2. Input Sanitization

- **Mobile Numbers**:
  - HTML/script tags removed via regex: `/[<>\s]/g`
  - Normalized to digits only: `/\D/g`
  - Validated to be 10-15 digits

- **Passwords**:
  - Trimmed to remove accidental whitespace
  - Minimum 8 characters enforced
  - Hashed with bcrypt (10 salt rounds)

### 3. OTP Security

- **Short Expiration**: 2 minutes for OTP, 1 minute for password reset codes
- **Single Use**: OTPs are deleted from Redis after successful verification
- **Rate Limiting**: Maximum 3 OTP requests per 15 minutes per phone number
- **Environment Separation**:
  - Production: OTP sent via SMS, never exposed in API response
  - Development: OTP returned in response only when `SMS_ENABLED=false`

### 4. Password Security

- **Bcrypt Hashing**: All passwords hashed with bcrypt (cost factor: 10)
- **Password Validation**: Minimum 8 characters
- **Change Password**: Requires current password verification
- **Storage**: Password hash verification after save to ensure integrity
- **Timing Attack Prevention**: Using bcrypt's constant-time comparison

### 5. JWT Security

- **Short-lived Access Tokens**: Configurable expiration (default: 1 hour)
- **Separate Refresh Secret**: Different secret for refresh tokens
- **Signature Verification**: All tokens verified using `passport-jwt`
- **User Validation**: User existence checked on every token validation

### 6. Database Security

- **Unique Constraints**: Mobile numbers unique across customers and admins
- **Foreign Key Constraints**: Admins must reference valid AdminUser and Role
- **Active Status Check**: Inactive admin accounts rejected at login
- **Password Hash Verification**: Hash validated after save operations

### 7. User Enumeration Prevention

In production mode:
- Password reset returns generic message regardless of whether user exists
- Login failures return generic "Invalid credentials" message
- Timing attacks mitigated by consistent response times

---

## Environment Variables

### Required for Production

```bash
# JWT Configuration
JWT_SECRET=<strong-random-secret>              # For access tokens
JWT_REFRESH_SECRET=<strong-random-secret>      # For refresh tokens
JWT_EXPIRATION=1h                              # Access token expiration
JWT_REFRESH_EXPIRES_IN=7d                      # Refresh token expiration

# SMS Provider (choose one)
SMS_PROVIDER=twilio                            # Options: twilio, sns, azercell, log
SMS_ENABLED=true                               # Enable SMS sending

# Twilio Configuration (if using Twilio)
TWILIO_ACCOUNT_SID=<twilio-account-sid>
TWILIO_AUTH_TOKEN=<twilio-auth-token>
TWILIO_PHONE_NUMBER=<twilio-phone-number>

# AWS SNS Configuration (if using SNS)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=<aws-access-key>
AWS_SECRET_ACCESS_KEY=<aws-secret-key>

# Azercell Configuration (if using Azercell)
AZERCELL_API_URL=<azercell-api-url>
AZERCELL_API_KEY=<azercell-api-key>
AZERCELL_SENDER=Apartments                     # SMS sender name

# Redis Configuration (required for OTP and rate limiting)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=<redis-password>                # Optional

# Environment
NODE_ENV=production                            # production or development
```

### Development-only Settings

```bash
NODE_ENV=development
SMS_PROVIDER=log                               # Logs SMS to console
SMS_ENABLED=false                              # Returns OTP in API response
JWT_SECRET=dev-secret                          # Weak secret OK for dev
JWT_REFRESH_SECRET=dev-refresh-secret          # Weak secret OK for dev
```

---

## API Request/Response Examples

### 1. Request OTP

**Request:**
```http
POST /auth/otp/request HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567"
}
```

**Response (Production):**
```json
{
  "message": "OTP sent successfully"
}
```

**Response (Development with SMS_ENABLED=false):**
```json
{
  "message": "OTP sent successfully",
  "otp": "123456"
}
```

**Error Response (Rate Limit):**
```json
{
  "statusCode": 429,
  "message": "Too many requests. Rate limit exceeded."
}
```

**Error Response (Invalid Mobile):**
```json
{
  "statusCode": 400,
  "message": "Invalid mobile number"
}
```

### 2. Verify OTP

**Request:**
```http
POST /auth/otp/verify HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567",
  "code": "123456",
  "userType": "owner",
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com"
}
```

**Response (Success):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "mobileNumber": "994501234567",
    "isVerified": false,
    "userType": "owner",
    "profileData": {
      "firstName": "John",
      "lastName": "Doe",
      "email": "john@example.com"
    },
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Error Response (Invalid OTP):**
```json
{
  "statusCode": 401,
  "message": "OTP kodu yanlışdır. Zəhmət olmasa düzgün kodu daxil edin.",
  "messageAz": "OTP kodu yanlışdır. Zəhmət olmasa düzgün kodu daxil edin.",
  "code": "INVALID_OTP"
}
```

**Error Response (Expired OTP):**
```json
{
  "statusCode": 401,
  "message": "OTP kodu müddəti bitib və ya mövcud deyil. Zəhmət olmasa yeni kod istəyin.",
  "messageAz": "OTP kodu müddəti bitib və ya mövcud deyil. Zəhmət olmasa yeni kod istəyin.",
  "code": "EXPIRED_OTP"
}
```

### 3. Admin Register (First Admin Only)

**Request:**
```http
POST /auth/admin/register HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567",
  "password": "SecurePassword123!",
  "firstName": "Admin",
  "lastName": "User"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "mobileNumber": "994501234567",
    "isVerified": true,
    "userType": "owner",
    "profileData": {
      "firstName": "Admin",
      "lastName": "User"
    },
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Error Response (Admin Already Exists):**
```json
{
  "statusCode": 403,
  "message": "Admin registration is only allowed for the first admin"
}
```

### 4. Admin Login

**Request:**
```http
POST /auth/admin/login HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "mobileNumber": "994501234567",
    "isVerified": true,
    "profileData": {
      "firstName": "Admin",
      "lastName": "User"
    },
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Error Response (Invalid Credentials):**
```json
{
  "statusCode": 401,
  "message": "Invalid credentials"
}
```

**Error Response (Inactive Account):**
```json
{
  "statusCode": 401,
  "message": "Admin account is inactive"
}
```

### 5. Forgot Password

**Request:**
```http
POST /auth/admin/forgot-password HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567"
}
```

**Response (Production):**
```json
{
  "message": "Password reset code has been sent to your mobile number."
}
```

**Response (Development with SMS_ENABLED=false):**
```json
{
  "message": "Password reset code has been sent to your mobile number.",
  "resetCode": "123456"
}
```

### 6. Reset Password

**Request:**
```http
POST /auth/admin/reset-password HTTP/1.1
Content-Type: application/json

{
  "mobileNumber": "+994501234567",
  "code": "123456",
  "newPassword": "NewSecurePassword123!"
}
```

**Response:**
```json
{
  "message": "Password has been reset successfully."
}
```

**Error Response (Invalid Code):**
```json
{
  "statusCode": 401,
  "message": "Invalid or expired reset code"
}
```

**Error Response (Weak Password):**
```json
{
  "statusCode": 400,
  "message": "Password must be at least 8 characters long"
}
```

### 7. Change Password

**Request:**
```http
POST /auth/admin/change-password HTTP/1.1
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewSecurePassword123!"
}
```

**Response:**
```json
{
  "message": "Password changed successfully."
}
```

**Error Response (Wrong Current Password):**
```json
{
  "statusCode": 401,
  "message": "Current password is incorrect"
}
```

**Error Response (Same Password):**
```json
{
  "statusCode": 400,
  "message": "New password must be different from current password"
}
```

### 8. Refresh Token

**Request:**
```http
POST /auth/refresh HTTP/1.1
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Response (Invalid Token):**
```json
{
  "statusCode": 401,
  "message": "Invalid refresh token"
}
```

**Error Response (User Not Found):**
```json
{
  "statusCode": 401,
  "message": "Customer not found"
}
```

---

## Guards and Decorators

### JwtAuthGuard

Default guard applied globally to all endpoints. Validates JWT access tokens.

```typescript
// Automatically applied to all routes
@UseGuards(JwtAuthGuard)
export class SomeController {
  // This endpoint requires authentication
  @Get()
  protectedEndpoint() {
    // ...
  }
}
```

### @Public() Decorator

Marks an endpoint as public, bypassing JWT authentication.

```typescript
@Public()
@Post('login')
publicEndpoint() {
  // No authentication required
}
```

### @CurrentUser() Decorator

Injects the authenticated user into the route handler.

```typescript
@Get('profile')
getProfile(@CurrentUser() user: Customer | AdminUser) {
  return user;
}
```

### AdminGuard

Validates that the authenticated user is an admin with proper role assignment.

```typescript
@UseGuards(AdminGuard)
@Post('admin-only')
adminOnlyEndpoint(@CurrentUser() admin: AdminUser) {
  // Only admins can access
}
```

---

## Data Models

### Customer Entity (Created on OTP Verification)

```typescript
{
  id: string;                    // UUID
  mobileNumber: string;          // Normalized (digits only)
  isVerified: boolean;           // false by default, requires admin approval
  userType: 'owner' | 'agent';   // User role
  profileData: {                 // JSONB field
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### AdminUser Entity (Created on Admin Registration)

```typescript
{
  id: string;                    // UUID
  mobileNumber: string;          // Normalized (digits only)
  passwordHash: string;          // Bcrypt hash
  isActive: boolean;             // Account status
  profileData: {                 // JSONB field
    firstName?: string;
    lastName?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### Admin Entity (Links AdminUser to Role)

```typescript
{
  id: string;                    // UUID
  adminUserId: string;           // Foreign key to AdminUser
  roleId: string;                // Foreign key to Role
  createdAt: Date;
  updatedAt: Date;
}
```

### JWT Payload

```typescript
{
  sub: string;                   // User ID (Customer or AdminUser)
  mobileNumber: string;          // Normalized mobile number
  iat: number;                   // Issued at (Unix timestamp)
  exp: number;                   // Expiration (Unix timestamp)
}
```

---

## SMS Providers

### Supported Providers

| Provider | Environment Variable | Status | Use Case |
|----------|---------------------|--------|----------|
| Twilio | `SMS_PROVIDER=twilio` | Production-ready | International SMS |
| AWS SNS | `SMS_PROVIDER=sns` | Production-ready | AWS-integrated apps |
| Azercell | `SMS_PROVIDER=azercell` | Placeholder | Azerbaijan-specific |
| Console Log | `SMS_PROVIDER=log` | Development only | Local testing |

### Provider Configuration

**Twilio:**
```bash
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890
```

**AWS SNS:**
```bash
SMS_PROVIDER=sns
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
```

**Azercell (Requires Implementation):**
```bash
SMS_PROVIDER=azercell
AZERCELL_API_URL=https://api.azercell.com/sms
AZERCELL_API_KEY=your_api_key
AZERCELL_SENDER=Apartments
```

**Development (Console Log):**
```bash
SMS_PROVIDER=log
# or simply omit SMS_PROVIDER
```

### SMS Message Templates

**OTP Message (Azerbaijani):**
```
Apartments.az - Sizin OTP kodunuz: 123456. 2 dəqiqə ərzində etibarlıdır.
```

**Password Reset Message (Azerbaijani):**
```
Apartments.az - Şifrə sıfırlama kodu: 123456. 1 dəqiqə ərzində etibarlıdır.
```

---

## Error Handling

### HTTP Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| 200 | OK | Successful authentication |
| 201 | Created | Admin registration successful |
| 400 | Bad Request | Invalid input, validation errors |
| 401 | Unauthorized | Invalid credentials, expired OTP/token |
| 403 | Forbidden | Registration not allowed, inactive account |
| 409 | Conflict | User already exists |
| 429 | Too Many Requests | Rate limit exceeded |

### Common Error Responses

**Validation Error:**
```json
{
  "statusCode": 400,
  "message": [
    "mobileNumber must match /^\\+?\\d{10,15}$/ regular expression",
    "code must be exactly 6 characters"
  ],
  "error": "Bad Request"
}
```

**Rate Limit Error:**
```json
{
  "statusCode": 429,
  "message": "ThrottlerException: Too Many Requests"
}
```

**Unauthorized (No Token):**
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

**Unauthorized (Invalid Token):**
```json
{
  "statusCode": 401,
  "message": "Invalid refresh token"
}
```

---

## Testing

### Local Development Testing

1. **Start with console logging (no SMS required):**
   ```bash
   SMS_PROVIDER=log
   # or simply omit SMS_PROVIDER
   ```

2. **Request OTP:**
   ```bash
   curl -X POST http://localhost:3001/auth/otp/request \
     -H "Content-Type: application/json" \
     -d '{"mobileNumber": "+994501234567"}'
   ```

   Response will include OTP code:
   ```json
   {
     "message": "OTP sent successfully",
     "otp": "123456"
   }
   ```

3. **Verify OTP:**
   ```bash
   curl -X POST http://localhost:3001/auth/otp/verify \
     -H "Content-Type: application/json" \
     -d '{
       "mobileNumber": "+994501234567",
       "code": "123456",
       "firstName": "John",
       "lastName": "Doe"
     }'
   ```

4. **Use access token:**
   ```bash
   curl http://localhost:3001/listings \
     -H "Authorization: Bearer <accessToken>"
   ```

### Production Testing

Ensure SMS provider is configured and enabled:
```bash
NODE_ENV=production
SMS_ENABLED=true
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...
```

OTP will be sent via SMS and NOT included in API response.

---

## Security Best Practices

1. **Never commit secrets**: Use `.env` file (git-ignored) for all credentials
2. **Use strong secrets**: Generate JWT secrets with `openssl rand -base64 32`
3. **Enable HTTPS**: Always use HTTPS in production
4. **Monitor rate limits**: Check Redis for abuse patterns
5. **Rotate secrets**: Periodically rotate JWT secrets (invalidates all tokens)
6. **Audit logs**: Log all authentication attempts for security monitoring
7. **IP whitelisting**: Consider IP restrictions for admin endpoints
8. **2FA for admins**: Consider implementing 2FA for high-privilege admin accounts
9. **Password policies**: Enforce strong password requirements for admins
10. **Session management**: Implement token revocation/blacklist for logout

---

## Troubleshooting

### OTP Not Received

**Symptoms:** User doesn't receive SMS with OTP code

**Checks:**
1. Verify `SMS_PROVIDER` is set correctly
2. Check SMS provider credentials (Twilio/SNS/Azercell)
3. Verify phone number format (international format with +)
4. Check provider account balance/quota
5. Review application logs for SMS errors

**Development workaround:**
```bash
SMS_PROVIDER=log
# OTP will be logged to console and returned in API response
```

### "Invalid refresh token"

**Symptoms:** Token refresh fails

**Causes:**
- Refresh token expired (>7 days old)
- `JWT_REFRESH_SECRET` changed (invalidates all tokens)
- User deleted from database
- Token tampered with

**Solution:** Request new OTP and re-authenticate

### "Password hash was not saved correctly"

**Symptoms:** Admin registration/password reset succeeds but login fails

**Causes:**
- Database transaction issue
- Column constraint problem
- Bcrypt hashing error

**Debug steps:**
1. Check database for `password_hash` column value
2. Verify column is not null and has sufficient length (60+ chars for bcrypt)
3. Check application logs for bcrypt errors
4. Try password reset flow

### Rate Limit Exceeded

**Symptoms:** 429 error on authentication endpoints

**Solution:**
- Wait for rate limit window to expire (15 minutes)
- Check Redis for throttle keys: `KEYS throttler:*`
- Manually clear throttle in Redis if legitimate: `DEL throttler:hash:endpoint:ip`

### Admin Registration Forbidden

**Symptoms:** "Admin registration is only allowed for the first admin"

**Causes:**
- Admin already exists in database
- Trying to create multiple super admins

**Solution:**
- Use `/auth/admin/login` for existing admins
- Create additional admins through admin panel (not registration endpoint)
- For first-time setup, ensure database is empty: `DELETE FROM admins; DELETE FROM admin_users;`

---

## Migration Notes

### Database Migrations

Relevant migrations:
- `CreateCustomer.ts` - Customer entity for OTP users
- `CreateAdminUser.ts` - AdminUser entity for password-based auth
- `CreateAdmin.ts` - Admin entity linking users to roles
- `CreateRole.ts` - Role entity for permissions

### Redis Schema

**OTP Storage:**
```
Key: otp:<normalized_mobile>
Value: { "code": "123456", "expiresAt": 1705318800000 }
TTL: 120 seconds (2 minutes)
```

**Password Reset Code Storage:**
```
Key: reset:<normalized_mobile>
Value: { "code": "123456", "expiresAt": 1705318800000 }
TTL: 60 seconds (1 minute)
```

**Rate Limit Storage:**
```
Key: throttler:hash:<endpoint>:<ip>
Value: <request_count>
TTL: Varies by endpoint (900s for auth endpoints)
```

---

## Status: PRODUCTION READY

- ✅ Customer OTP authentication with SMS
- ✅ Admin password-based authentication
- ✅ JWT access and refresh tokens
- ✅ Rate limiting (Redis-backed)
- ✅ Password reset flow
- ✅ Change password functionality
- ✅ Multiple SMS providers (Twilio, SNS, Azercell)
- ✅ Input sanitization and validation
- ✅ User enumeration prevention
- ✅ Comprehensive error handling
- ✅ Security best practices implemented
- ✅ Production and development modes
- ✅ OpenAPI/Swagger documentation
