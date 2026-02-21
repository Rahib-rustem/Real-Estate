# API: Payment System

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Payment Provider Interface](#payment-provider-interface)
4. [Payment Providers](#payment-providers)
5. [Personal Account Top-Up Flow](#personal-account-top-up-flow)
6. [Listing Payment Flow](#listing-payment-flow)
7. [Transaction Management](#transaction-management)
8. [Security & Concurrency](#security--concurrency)
9. [Receipt Generation](#receipt-generation)
10. [Environment Variables](#environment-variables)
11. [Error Handling](#error-handling)
12. [Adding New Providers](#adding-new-providers)

---

## Overview

The payment system handles all financial transactions on the platform:
- **Personal account top-ups** (via external payment gateway)
- **Listing payment processing** (from personal balance or free quota)
- **Package purchases** (balance deductions)
- **Refunds** (admin-initiated or automated)

**Key Files:**
- `apps/api/src/payments/payment-provider.interface.ts` - Payment abstraction
- `apps/api/src/payments/providers/kapitalbank.provider.ts` - Production gateway
- `apps/api/src/payments/providers/mock.provider.ts` - Development gateway
- `apps/api/src/packages/personal-account.service.ts` - Balance management
- `apps/api/src/listings/services/listing-payment.service.ts` - Listing payments
- `packages/database/src/entities/personal-account.entity.ts` - Data models

---

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Payment System                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────┐    ┌──────────────────────────┐  │
│  │ PaymentProvider      │◄───│ PaymentsModule           │  │
│  │ (Interface)          │    │ - Factory pattern        │  │
│  └──────────────────────┘    │ - Global module          │  │
│            △                 └──────────────────────────┘  │
│            │                                                │
│  ┌─────────┴──────────┐                                    │
│  │                    │                                    │
│  │                    │                                    │
│  ▼                    ▼                                    │
│ ┌──────────────┐  ┌──────────────┐                        │
│ │ Kapital Bank │  │ Mock Provider│                        │
│ │ Provider     │  │              │                        │
│ └──────────────┘  └──────────────┘                        │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                   Service Layer                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────┐    ┌──────────────────────────┐  │
│  │ PersonalAccount      │    │ ListingPayment           │  │
│  │ Service              │    │ Service                  │  │
│  │ - Top-up             │    │ - Payment checks         │  │
│  │ - Deduct             │    │ - Free listings          │  │
│  │ - Refund             │    │ - Package quotas         │  │
│  │ - Receipts           │    │ - Balance deductions     │  │
│  └──────────────────────┘    └──────────────────────────┘  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Payment Provider Interface

All payment gateways implement the `PaymentProvider` interface for consistent behavior across different providers.

### Interface Definition

```typescript
export interface PaymentProvider {
  readonly name: string;

  createOrder(request: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse>;
  getOrderStatus(orderId: string, orderSecret: string): Promise<PaymentOrderStatusResponse>;
  refund(orderId: string, amount: number): Promise<RefundResponse>;
  reverse(orderId: string): Promise<RefundResponse>;
}
```

### Order Creation Request

```typescript
interface CreatePaymentOrderRequest {
  amount: number;              // Amount in AZN (e.g. 10.50)
  description: string;         // Human-readable description
  redirectUrl: string;         // Callback URL after payment
  referenceId: string;         // Internal transaction ID
  language?: 'AZ' | 'EN' | 'RU';
  metadata?: Record<string, string>;
}
```

### Order Creation Response

```typescript
interface CreatePaymentOrderResponse {
  orderId: string;             // Provider's order ID
  orderSecret: string;         // Secret for status queries
  paymentUrl: string;          // URL to redirect user for payment
  provider: string;            // Provider name
  raw?: any;                   // Raw provider response
}
```

### Order Status Response

```typescript
interface PaymentOrderStatusResponse {
  orderId: string;
  status: PaymentOrderStatus;  // CREATED, FULLY_PAID, APPROVED, etc.
  amount: number;              // Amount in AZN
  currency: string;            // Currency code
  description: string;
  isPaid: boolean;             // Payment successful
  isPending: boolean;          // Payment pending
  isFailed: boolean;           // Payment failed/canceled/declined
  raw?: any;
}
```

### Order Status Enum

```typescript
enum PaymentOrderStatus {
  CREATED = 'CREATED',
  FULLY_PAID = 'FULLY_PAID',
  APPROVED = 'APPROVED',
  CANCELED = 'CANCELED',
  DECLINED = 'DECLINED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
}
```

---

## Payment Providers

### Kapital Bank Provider

Production payment gateway using Kapital Bank REST API.

**Configuration:**
```env
PAYMENT_PROVIDER=kapitalbank
KAPITALBANK_BASE_URL=https://txpgtst.kapitalbank.az/api  # Test
KAPITALBANK_BASE_URL=https://txpg.kapitalbank.az/api     # Production
KAPITALBANK_USERNAME=your_merchant_username
KAPITALBANK_PASSWORD=your_merchant_password
KAPITALBANK_HPP_REDIRECT_URL=http://txpgtst.kapitalbank.az  # Optional
```

**Features:**
- HTTP Basic Authentication
- Hosted Payment Page (HPP) - user redirected to bank page
- Amounts in minor units (1 AZN = 100 tiyin)
- Language support: AZ, EN, RU
- Full refund and reversal support

**API Endpoints:**
- `POST /order` - Create payment order
- `GET /order/{id}?password=xxx` - Check order status
- `POST /order/{id}/refund` - Refund order (full or partial)
- `POST /order/{id}/reverse` - Reverse/void pending order

**Payment URL Format:**
```
{HPP_REDIRECT_URL}?id={order_id}&password={password}
```

**Status Mapping:**
| Kapital Bank Status | System Status | isPaid | isFailed |
|---------------------|---------------|--------|----------|
| CREATED             | CREATED       | false  | false    |
| FULLY_PAID          | FULLY_PAID    | true   | false    |
| APPROVED            | APPROVED      | true   | false    |
| CANCELED            | CANCELED      | false  | true     |
| DECLINED            | DECLINED      | false  | true     |
| EXPIRED             | EXPIRED       | false  | true     |
| REFUNDED            | REFUNDED      | false  | false    |
| PARTIALLY_REFUNDED  | PARTIALLY_REFUNDED | false | false |

### Mock Payment Provider

Development-only provider that auto-approves all payments.

**Configuration:**
```env
PAYMENT_PROVIDER=mock
```

**Behavior:**
- Auto-generates mock order IDs: `mock_{uuid}`
- All orders immediately marked as FULLY_PAID
- Payment URL redirects back with success status
- Logs warning messages for all operations
- No external API calls

**Warning:** Never use in production. All payments are fake.

---

## Personal Account Top-Up Flow

### Flow Diagram

```
┌────────┐                                ┌─────────┐
│ Client │                                │   API   │
└───┬────┘                                └────┬────┘
    │                                          │
    │ 1. POST /personal-account/top-up/intent │
    │    { amount: 50, paymentMethod: 'bank_card' }
    ├─────────────────────────────────────────>│
    │                                          │
    │                  2. Create PENDING transaction
    │                  3. Call paymentGateway.createOrder()
    │                                          │
    │           4. Return { paymentUrl, ... } │
    │<─────────────────────────────────────────┤
    │                                          │
    │ 5. Redirect user to paymentUrl           │
    │                                          │
    ▼                                          │
┌─────────────┐                               │
│ Kapital Bank│                               │
│   HPP Page  │                               │
└─────┬───────┘                               │
      │                                       │
      │ User enters card details & pays       │
      │                                       │
      │ 6. Redirect to /payment-callback      │
      │    ?orderId=xxx&password=yyy          │
      ├──────────────────────────────────────>│
      │                                       │
      │          7. Call getOrderStatus()     │
      │          8. Verify payment with bank  │
      │          9. Lock transaction (pessimistic)
      │         10. Update status = COMPLETED │
      │         11. Update balance atomically │
      │         12. Send email notification   │
      │                                       │
      │     13. Redirect to /cabinet?payment=success
      │<──────────────────────────────────────┤
      │                                       │
```

### Step-by-Step Process

#### 1. Create Top-Up Intent

**Endpoint:** `POST /api/v1/personal-account/top-up/intent`

**Request:**
```json
{
  "amount": 50.00,
  "paymentMethod": "bank_card"
}
```

**Response:**
```json
{
  "transaction": {
    "id": "tx_uuid",
    "userId": "user_uuid",
    "type": "top_up",
    "amount": 50.00,
    "status": "pending"
  },
  "paymentUrl": "https://txpg.kapitalbank.az?id=order_123&password=secret",
  "orderId": "order_123",
  "orderSecret": "secret",
  "paymentProvider": "kapitalbank"
}
```

**Backend Logic:**
```typescript
// 1. Validate amount (0 < amount <= 10,000)
if (amount <= 0 || amount > 10000) {
  throw new BadRequestException('Invalid amount');
}

// 2. Create PENDING transaction
const transaction = await transactionRepository.save({
  userId,
  type: TransactionType.TOP_UP,
  amount,
  status: TransactionStatus.PENDING,
  paymentMethod,
  description: `Şəxsi hesabın balansının artırılması - ${amount} AZN`,
});

// 3. Create payment order with gateway
const order = await paymentGateway.createOrder({
  amount,
  description: `Apartments.az balans artırma - ${amount} AZN`,
  redirectUrl: `${API_URL}/api/v1/personal-account/payment-callback`,
  referenceId: transaction.id,
  language: 'AZ',
  metadata: { userId, transactionId: transaction.id },
});

// 4. Store order ID in transaction
await transactionRepository.update(transaction.id, {
  paymentRef: order.orderId,
});

// 5. Return payment URL to client
return { transaction, ...order };
```

#### 2. User Redirected to Payment Gateway

Frontend redirects user to `paymentUrl` (Kapital Bank Hosted Payment Page).

User enters card details and completes payment on bank's secure page.

#### 3. Payment Callback

After payment, bank redirects user back to:
```
GET /api/v1/personal-account/payment-callback?orderId=xxx&password=yyy&status=success
```

**Backend Logic:**
```typescript
// 1. Find transaction by order ID
const transaction = await transactionRepository.findOne({
  where: { paymentRef: orderId },
});

// 2. Check if already completed (idempotent)
if (transaction.status === TransactionStatus.COMPLETED) {
  return redirectToSuccess();
}

// 3. Verify payment with gateway
const orderStatus = await paymentGateway.getOrderStatus(orderId, password);

// 4. If paid, complete transaction
if (orderStatus.isPaid) {
  await completeTransaction(transaction.id);
  return redirectToSuccess();
}

// 5. If failed, mark as failed
if (orderStatus.isFailed) {
  await failTransaction(transaction.id);
  return redirectToError();
}

// 6. Still pending
throw new BadRequestException('Payment still pending');
```

#### 4. Complete Transaction (Atomic)

```typescript
async completeTransaction(transactionId: string) {
  return dataSource.transaction(async (manager) => {
    // PESSIMISTIC LOCK on transaction
    const transaction = await manager.findOne(PersonalAccountTransaction, {
      where: { id: transactionId },
      lock: { mode: 'pessimistic_write' },
    });

    // Idempotent check
    if (transaction.status === TransactionStatus.COMPLETED) {
      return transaction;
    }

    // PESSIMISTIC LOCK on account
    const account = await manager.findOne(PersonalAccount, {
      where: { userId: transaction.userId },
      lock: { mode: 'pessimistic_write' },
    });

    // Update transaction
    transaction.status = TransactionStatus.COMPLETED;
    transaction.completedAt = new Date();
    await manager.save(transaction);

    // Update balance (based on type)
    if (transaction.type === TransactionType.TOP_UP) {
      account.balance += transaction.amount;
    } else if (transaction.type === TransactionType.REFUND) {
      account.balance += transaction.amount;
    } else if (transaction.type === TransactionType.PURCHASE) {
      account.balance -= transaction.amount;
    }

    account.lastUpdated = new Date();
    await manager.save(account);

    // Send email (non-blocking)
    setImmediate(() => {
      notificationService?.sendBalanceTopUpConfirmation(...)
        .catch(err => logger.warn(`Email failed: ${err.message}`));
    });

    return transaction;
  });
}
```

---

## Listing Payment Flow

### Payment Hierarchy

When a user creates a listing, the system checks payment options in this order:

1. **Agency Package Quota** - If user is agency member with listing quota → FREE
2. **Agency Trial** - If agency has active trial with remaining quota → FREE
3. **Individual Agent Package Quota** - If user has individual agent package → FREE
4. **Free Listing** - 1 per user per 30 days → FREE
5. **Personal Balance** - 3 AZN per listing
6. **Blocked** - When trial expired without package, or trial quota exhausted

### Check Payment Required

**Endpoint:** `GET /api/v1/listings/payment-check`

**Response:**
```json
{
  "requiresPayment": false,
  "reason": "agency_package",
  "agencyListingQuota": 50,
  "currentBalance": 100.00
}
```

**Reasons:**
- `free_listing` - User has free listing available
- `agency_package` - Agency package quota available
- `individual_agent_package` - Individual agent package quota
- `trial` - Agency/complex trial quota available
- `payment_required` - Must pay 3 AZN
- `blocked` - Trial expired or not started

### Process Listing Payment

**Endpoint:** `POST /api/v1/listings/{id}/payment`

**Request:**
```json
{
  "paymentMethod": "personal_balance"
}
```

**Payment Methods:**
- `free` - Use free listing quota
- `agency_package` - Deduct from agency quota
- `individual_agent_package` - Deduct from individual quota
- `personal_balance` - Pay 3 AZN from balance

**Backend Logic:**

```typescript
async processListingPayment(userId: string, paymentMethod: string) {
  // 1. Check payment eligibility
  const check = await checkPaymentRequired(userId);

  if (paymentMethod === 'free') {
    if (check.requiresPayment) {
      throw new BadRequestException('No free listing available');
    }

    if (check.reason === 'free_listing') {
      // Mark free listing as used
      await customersRepository.update(userId, {
        lastFreeListingAt: new Date(),
      });
    }

    return { success: true, paymentMethod: 'free' };
  }

  if (paymentMethod === 'agency_package') {
    await balanceService.useListingQuota(agencyId);
    return { success: true, paymentMethod: 'agency_package' };
  }

  if (paymentMethod === 'individual_agent_package') {
    await balanceService.useIndividualAgentListingQuota(userId);
    return { success: true, paymentMethod: 'individual_agent_package' };
  }

  if (paymentMethod === 'personal_balance') {
    // Deduct 3 AZN from balance
    const transaction = await personalAccountService.deduct(
      userId,
      3.00,
      'Elan yerləşdirmə haqqı',
      'listing',
    );

    await customersRepository.increment({ id: userId }, 'paidListingsCount', 1);

    return {
      success: true,
      paymentMethod: 'personal_balance',
      amountPaid: 3.00,
      transactionId: transaction.id,
    };
  }
}
```

### Pay for PAYMENT_PENDING Listing

When a listing is approved by admin but awaiting payment:

**Endpoint:** `POST /api/v1/listings/{listingId}/pay`

```typescript
async payForListing(listingId: string, userId: string) {
  // 1. Find listing
  const listing = await listingsRepository.findOne({ where: { id: listingId } });

  // 2. Verify ownership
  if (listing.ownerId !== userId) {
    throw new BadRequestException('Only owner can pay');
  }

  // 3. Verify status
  if (listing.status !== ListingStatus.PAYMENT_PENDING) {
    throw new BadRequestException('Listing not awaiting payment');
  }

  // 4. Check balance
  const account = await personalAccountService.getOrCreateAccount(userId);
  if (account.balance < 3.00) {
    throw new BadRequestException('Insufficient balance');
  }

  // 5. Deduct payment
  await personalAccountService.deduct(
    userId,
    3.00,
    `Elan yerləşdirmə haqqı (${listingId.substring(0, 8)}...)`,
    'listing',
    listingId,
  );

  // 6. Update listing status
  listing.status = ListingStatus.PUBLISHED;
  listing.publishedAt = new Date();
  await listingsRepository.save(listing);

  return listing;
}
```

---

## Transaction Management

### Transaction Types

```typescript
enum TransactionType {
  TOP_UP = 'top_up',       // Adding money to account
  PURCHASE = 'purchase',   // Spending money (listings, packages, promotions)
  REFUND = 'refund',       // Money returned to account
}
```

### Transaction Status

```typescript
enum TransactionStatus {
  PENDING = 'pending',       // Awaiting payment confirmation
  COMPLETED = 'completed',   // Successfully completed
  FAILED = 'failed',         // Payment failed
  CANCELLED = 'cancelled',   // User cancelled
  REFUNDED = 'refunded',     // Refunded by admin
  DISPUTED = 'disputed',     // Under dispute
}
```

### Payment Methods

```typescript
enum PaymentMethod {
  BANK_CARD = 'bank_card',   // "Bank kartı"
  TERMINAL = 'terminal',     // "Terminal"
  PORTMANAT = 'portmanat',   // "Portmanat" (e-wallet)
}
```

### Get Transactions

**Endpoint:** `GET /api/v1/personal-account/transactions?type=top_up&limit=50&offset=0`

**Response:**
```json
{
  "transactions": [
    {
      "id": "tx_uuid",
      "userId": "user_uuid",
      "type": "top_up",
      "amount": 50.00,
      "status": "completed",
      "paymentMethod": "bank_card",
      "paymentRef": "order_123",
      "description": "Şəxsi hesabın balansının artırılması - 50 AZN",
      "completedAt": "2026-02-20T10:30:00Z",
      "createdAt": "2026-02-20T10:25:00Z"
    }
  ],
  "total": 42
}
```

### Deduct from Balance

Used internally for purchases (listings, packages, promotions).

```typescript
async deduct(
  userId: string,
  amount: number,
  description: string,
  relatedEntityType?: string,
  relatedEntityId?: string,
): Promise<PersonalAccountTransaction> {
  return dataSource.transaction(async (manager) => {
    // PESSIMISTIC LOCK on account
    const account = await manager.findOne(PersonalAccount, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });

    // Check balance
    if (account.balance < amount) {
      throw new BadRequestException({
        message: `Insufficient balance. Available: ${account.balance} AZN, Required: ${amount} AZN`,
        messageAz: `Balans kifayət deyil. Mövcud: ${account.balance} AZN, Tələb olunan: ${amount} AZN`,
      });
    }

    // Create transaction
    const transaction = manager.create(PersonalAccountTransaction, {
      userId,
      type: TransactionType.PURCHASE,
      amount,
      status: TransactionStatus.COMPLETED,
      description,
      relatedEntityType,
      relatedEntityId,
      completedAt: new Date(),
    });
    await manager.save(transaction);

    // Deduct balance atomically
    account.balance -= amount;
    account.lastUpdated = new Date();
    await manager.save(account);

    return transaction;
  });
}
```

### Refund to Balance

Admin operation to refund money to user's account.

```typescript
async refund(
  userId: string,
  amount: number,
  description: string,
  relatedEntityType?: string,
  relatedEntityId?: string,
): Promise<PersonalAccountTransaction> {
  // Validate amount
  if (amount <= 0 || amount > 50000) {
    throw new BadRequestException('Invalid refund amount');
  }

  return dataSource.transaction(async (manager) => {
    // PESSIMISTIC LOCK
    const account = await manager.findOne(PersonalAccount, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });

    // Create refund transaction
    const transaction = manager.create(PersonalAccountTransaction, {
      userId,
      type: TransactionType.REFUND,
      amount,
      status: TransactionStatus.COMPLETED,
      description,
      relatedEntityType,
      relatedEntityId,
      completedAt: new Date(),
    });
    await manager.save(transaction);

    // Add to balance
    account.balance += amount;
    account.lastUpdated = new Date();
    await manager.save(account);

    return transaction;
  });
}
```

---

## Security & Concurrency

### Pessimistic Locking

All financial operations use `pessimistic_write` locks to prevent race conditions.

```typescript
// Lock both transaction AND account to prevent:
// - Double completion
// - Race conditions on balance updates
// - Concurrent deductions

const transaction = await manager.findOne(PersonalAccountTransaction, {
  where: { id: transactionId },
  lock: { mode: 'pessimistic_write' },
});

const account = await manager.findOne(PersonalAccount, {
  where: { userId },
  lock: { mode: 'pessimistic_write' },
});
```

### Idempotent Operations

All completion operations are idempotent - safe to call multiple times.

```typescript
// Check if already completed
if (transaction.status === TransactionStatus.COMPLETED) {
  return transaction; // Return existing, don't double-process
}
```

### Database Constraints

Balance constraints prevent negative balances:

```sql
ALTER TABLE personal_accounts
ADD CONSTRAINT check_balance_non_negative
CHECK (balance >= 0);
```

### Amount Validation

```typescript
// Top-up limits
if (amount <= 0) throw new BadRequestException('Amount must be positive');
if (amount > 10000) throw new BadRequestException('Max top-up: 10,000 AZN');

// Refund limits
if (amount > 50000) throw new BadRequestException('Max refund: 50,000 AZN');

// Deduction check
if (account.balance < amount) {
  throw new BadRequestException('Insufficient balance');
}
```

### Transaction Isolation

All financial operations wrapped in transactions with proper isolation:

```typescript
return dataSource.transaction(async (manager) => {
  // All operations here are atomic
  // Either all succeed or all rollback
});
```

---

## Receipt Generation

### Generate Receipt

**Endpoint:** `GET /api/v1/personal-account/transactions/{id}/receipt`

**Response:**
```json
{
  "receiptNumber": "QBZ-20260220-ABC123",
  "transactionId": "tx_uuid",
  "date": "20.02.2026",
  "time": "10:30",
  "type": "top_up",
  "typeAz": "Balansın artırılması",
  "amount": 50.00,
  "status": "completed",
  "statusAz": "Tamamlandı",
  "paymentMethod": "bank_card",
  "paymentMethodAz": "Bank kartı",
  "description": "Şəxsi hesabın balansının artırılması - 50 AZN",
  "userName": "Əli Məmmədov",
  "userPhone": "+994501234567",
  "userEmail": "ali@example.com",
  "html": "<!DOCTYPE html>..."
}
```

### Receipt Number Format

```
QBZ-YYYYMMDD-XXXXXX
```

Where:
- `QBZ` - Platform identifier (Qəbz - Receipt in Azerbaijani)
- `YYYYMMDD` - Transaction date
- `XXXXXX` - Last 6 characters of transaction UUID (uppercase)

Example: `QBZ-20260220-A3F89B`

### HTML Receipt

Printable, responsive HTML receipt with:
- Company branding (Apartments.az)
- Transaction details (type, amount, date, time)
- Customer information (name, phone, email)
- Payment method
- Status badge (color-coded)
- Print-friendly styles

**Color Coding:**
- Green (+) for credits: TOP_UP, REFUND
- Red (-) for debits: PURCHASE

---

## Environment Variables

### Production Configuration

```env
# Payment Provider
PAYMENT_PROVIDER=kapitalbank

# Kapital Bank Credentials
KAPITALBANK_BASE_URL=https://txpg.kapitalbank.az/api
KAPITALBANK_USERNAME=merchant_username
KAPITALBANK_PASSWORD=merchant_password
KAPITALBANK_HPP_REDIRECT_URL=https://txpg.kapitalbank.az

# API URL (for callbacks)
API_URL=https://api.apartments.az

# Public URL (for frontend redirects)
PUBLIC_URL=https://apartments.az
```

### Test Configuration

```env
PAYMENT_PROVIDER=kapitalbank
KAPITALBANK_BASE_URL=https://txpgtst.kapitalbank.az/api
KAPITALBANK_USERNAME=test_username
KAPITALBANK_PASSWORD=test_password
KAPITALBANK_HPP_REDIRECT_URL=http://txpgtst.kapitalbank.az
API_URL=https://api-test.apartments.az
PUBLIC_URL=https://test.apartments.az
```

### Development Configuration

```env
PAYMENT_PROVIDER=mock
API_URL=http://localhost:9002
PUBLIC_URL=http://localhost:9000
```

---

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `Payment gateway error: 401` | Invalid credentials | Check KAPITALBANK_USERNAME/PASSWORD |
| `Payment gateway error: 404` | Order not found | Verify orderId is correct |
| `Insufficient balance` | Balance too low | Top up account |
| `Maximum top-up amount is 10,000 AZN` | Amount too high | Split into multiple top-ups |
| `Transaction not found` | Invalid transaction ID | Verify transaction exists |
| `Only completed transactions can be refunded` | Trying to refund pending | Wait for completion |
| `Ödəniş hələ tamamlanmayıb` | Payment still pending | User hasn't completed payment |

### Error Response Format

```json
{
  "statusCode": 400,
  "message": "Insufficient balance. Available: 10.00 AZN, Required: 50.00 AZN",
  "messageAz": "Balans kifayət deyil. Mövcud: 10.00 AZN, Tələb olunan: 50.00 AZN",
  "messageRu": "Недостаточно средств. Доступно: 10.00 AZN, Требуется: 50.00 AZN"
}
```

### Payment Callback Errors

When payment callback fails, user is redirected to:

```
{PUBLIC_URL}/cabinet?tab=cabinet&payment=error&reason={error_message}
```

Success redirect:
```
{PUBLIC_URL}/cabinet?tab=cabinet&payment=success
```

---

## Adding New Providers

To add a new payment provider (e.g., Epoint, AzeriCard, Portmanat):

### Step 1: Create Provider Class

Create `apps/api/src/payments/providers/epoint.provider.ts`:

```typescript
import { Logger } from '@nestjs/common';
import {
  PaymentProvider,
  CreatePaymentOrderRequest,
  CreatePaymentOrderResponse,
  PaymentOrderStatusResponse,
  PaymentOrderStatus,
  RefundResponse,
} from '../payment-provider.interface';

export class EpointProvider implements PaymentProvider {
  readonly name = 'epoint';
  private readonly logger = new Logger(EpointProvider.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor() {
    this.apiKey = process.env.EPOINT_API_KEY || '';
    this.baseUrl = process.env.EPOINT_BASE_URL || 'https://api.epoint.az';
  }

  async createOrder(request: CreatePaymentOrderRequest): Promise<CreatePaymentOrderResponse> {
    // Implement Epoint order creation
    const response = await fetch(`${this.baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: request.amount * 100, // Convert to cents if needed
        description: request.description,
        callback_url: request.redirectUrl,
        // ... other Epoint-specific fields
      }),
    });

    const data = await response.json();

    return {
      orderId: data.order_id,
      orderSecret: data.secret,
      paymentUrl: data.payment_url,
      provider: this.name,
      raw: data,
    };
  }

  async getOrderStatus(orderId: string, orderSecret: string): Promise<PaymentOrderStatusResponse> {
    // Implement Epoint status check
    const response = await fetch(`${this.baseUrl}/orders/${orderId}`, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
      },
    });

    const data = await response.json();

    return {
      orderId,
      status: this.mapStatus(data.status),
      amount: data.amount / 100,
      currency: 'AZN',
      description: data.description,
      isPaid: data.status === 'paid',
      isPending: data.status === 'pending',
      isFailed: ['failed', 'cancelled'].includes(data.status),
      raw: data,
    };
  }

  async refund(orderId: string, amount: number): Promise<RefundResponse> {
    // Implement Epoint refund
    const response = await fetch(`${this.baseUrl}/orders/${orderId}/refund`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: amount * 100 }),
    });

    const data = await response.json();
    return { success: true, refundId: data.refund_id, raw: data };
  }

  async reverse(orderId: string): Promise<RefundResponse> {
    // Implement Epoint reversal
    // ...
  }

  private mapStatus(epointStatus: string): PaymentOrderStatus {
    const map: Record<string, PaymentOrderStatus> = {
      'pending': PaymentOrderStatus.CREATED,
      'paid': PaymentOrderStatus.FULLY_PAID,
      'failed': PaymentOrderStatus.DECLINED,
      'cancelled': PaymentOrderStatus.CANCELED,
      // ... map all statuses
    };
    return map[epointStatus] || PaymentOrderStatus.CREATED;
  }
}
```

### Step 2: Register in Module

Update `apps/api/src/payments/payments.module.ts`:

```typescript
import { EpointProvider } from './providers/epoint.provider';

@Global()
@Module({
  providers: [
    {
      provide: PAYMENT_PROVIDER,
      useFactory: (): PaymentProvider => {
        const provider = (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase();

        switch (provider) {
          case 'kapitalbank':
            return new KapitalBankProvider();

          case 'epoint':
            logger.log('Payment provider: Epoint');
            return new EpointProvider();

          case 'mock':
          default:
            return new MockPaymentProvider();
        }
      },
    },
  ],
  exports: [PAYMENT_PROVIDER],
})
export class PaymentsModule {}
```

### Step 3: Configure Environment

Add to `.env`:

```env
PAYMENT_PROVIDER=epoint
EPOINT_API_KEY=your_api_key
EPOINT_BASE_URL=https://api.epoint.az
```

### Step 4: Test

```bash
# Test order creation
curl -X POST http://localhost:9002/api/v1/personal-account/top-up/intent \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount": 10, "paymentMethod": "bank_card"}'

# Verify provider logs
# Should see: "Payment provider: Epoint"
```

---

## Implementation Checklist

### Payment Provider Features

- [x] Abstract payment provider interface
- [x] Kapital Bank REST API integration
- [x] Mock provider for development
- [x] Hosted Payment Page (HPP) flow
- [x] Order creation
- [x] Order status verification
- [x] Refund support
- [x] Reverse/void support
- [x] Multi-language support (AZ, EN, RU)
- [x] Amount conversion (AZN to minor units)
- [ ] Webhook support (optional for Kapital Bank)
- [ ] Epoint provider
- [ ] AzeriCard provider

### Personal Account Features

- [x] Account creation (auto-create on first access)
- [x] Balance management
- [x] Top-up via payment gateway
- [x] Payment intent creation
- [x] Payment verification
- [x] Transaction completion (pessimistic locks)
- [x] Balance deduction
- [x] Refund processing
- [x] Transaction history
- [x] Receipt generation (HTML)
- [x] Email notifications
- [x] Idempotent operations
- [x] Concurrent transaction safety

### Listing Payment Features

- [x] Payment requirement check
- [x] Free listing quota (1 per 30 days)
- [x] Agency package quota
- [x] Individual agent package quota
- [x] Trial quota support
- [x] Balance payment (3 AZN)
- [x] PAYMENT_PENDING listing payment
- [x] Payment statistics
- [x] Block expired trials

### Security Features

- [x] Pessimistic locking on all financial operations
- [x] Database balance constraints (>= 0)
- [x] Amount validation (min/max)
- [x] Transaction isolation
- [x] Idempotent completion
- [x] Payment verification before completion
- [x] HTTP Basic Auth for Kapital Bank
- [x] HTTPS enforcement (production)
- [ ] Payment webhook signature verification
- [ ] Rate limiting on payment endpoints
- [ ] Fraud detection

---

## Status: PRODUCTION READY

The payment system is fully implemented and tested with:

- Production Kapital Bank integration
- Mock provider for development
- Full transaction lifecycle management
- Pessimistic locking for race condition prevention
- Idempotent operations
- Comprehensive error handling
- Multi-language support
- Receipt generation
- Email notifications

**Next Steps:**
1. Add webhook support for async payment notifications
2. Implement additional payment providers (Epoint, AzeriCard)
3. Add fraud detection and risk scoring
4. Implement payment analytics dashboard
5. Add automated refund workflows
