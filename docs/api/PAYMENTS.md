# API: Payment Gateway

## Overview

Abstract payment provider interface. Kapital Bank for production, mock for development.

**Files:** `payments/payment-provider.interface.ts`, `payments/providers/kapitalbank.provider.ts`, `payments/providers/mock.provider.ts`, `payments/payment.module.ts`

## Architecture

```
PaymentProvider (interface)
  ├── KapitalBankProvider   (PAYMENT_PROVIDER=kapitalbank)
  └── MockPaymentProvider   (PAYMENT_PROVIDER=mock)
```

## Interface Methods

| Method | Description |
|--------|-------------|
| `createOrder(amount, description, returnUrl)` | Create payment → returns `{ orderId, paymentUrl }` |
| `getOrderStatus(orderId)` | Check if paid → returns `{ isPaid, amount, ... }` |
| `refundOrder(orderId, amount?)` | Refund full or partial |

## Kapital Bank Integration

- REST API based (not SOAP)
- Hosted Payment Page (HPP) — user redirected to bank's page
- Callback URL: `/api/personal-account/payment-callback`
- Order status check after redirect
- Credentials: `KAPITALBANK_BASE_URL`, `KAPITALBANK_USERNAME`, `KAPITALBANK_PASSWORD`

## Payment Flow

```
1. User clicks "Top Up" → POST /personal-account/top-up { amount }
2. Backend creates PENDING transaction
3. Backend calls PaymentProvider.createOrder() → get paymentUrl
4. Frontend redirects user to paymentUrl (Kapital Bank HPP)
5. User pays on bank page
6. Bank redirects to /payment-callback?orderId=...
7. Backend calls getOrderStatus() → verify isPaid
8. If paid → completeTransaction() (pessimistic lock, atomic)
9. Redirect to frontend with success/error
```

## Webhook Processing

**Files:** `listings/webhooks.controller.ts`, `listings/services/payment-webhook.service.ts`

- POST `/api/webhooks/payment` — receives payment notifications
- Idempotent processing (checks if already processed)
- Stores events in `PaymentWebhookEvent` entity for audit

## Environment Variables

```env
# Production
PAYMENT_PROVIDER=kapitalbank
KAPITALBANK_BASE_URL=https://e-commerce.kapitalbank.az
KAPITALBANK_USERNAME=your_username
KAPITALBANK_PASSWORD=your_password

# Development
PAYMENT_PROVIDER=mock
```

## Adding New Providers

1. Create new file in `payments/providers/`
2. Implement `PaymentProvider` interface
3. Add case to factory in `payment.module.ts`
4. Set `PAYMENT_PROVIDER=new_provider` in env

Candidates: Epoint, AzeriCard, Portmanat

## Status: COMPLETE

- Kapital Bank REST API ✅
- Mock provider for dev ✅
- Abstract interface (easy to add providers) ✅
- Webhook processing ✅
- Idempotent completion ✅
- Pessimistic locking ✅
