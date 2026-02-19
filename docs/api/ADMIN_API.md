# API: Admin Endpoints

## Overview

All admin operations. Admin panel (React + Vite) calls these endpoints. Protected by `AdminAuthGuard`.

## Admin Controllers

### Main Admin (`admin/admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/dashboard` | Dashboard statistics |
| GET | `/api/admin/stats` | Platform statistics |

### Users (`admin/controllers/users-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/users` | List all users (paginated, filterable) |
| GET | `/api/admin/users/:id` | User detail |
| PATCH | `/api/admin/users/:id/suspend` | Suspend user |
| PATCH | `/api/admin/users/:id/unsuspend` | Unsuspend user |
| PATCH | `/api/admin/users/:id/type` | Change user type |

### Listings (`admin/controllers/listings-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/listings` | All listings (filterable) |
| PATCH | `/api/admin/listings/:id/approve` | Approve listing |
| PATCH | `/api/admin/listings/:id/reject` | Reject (reason required) |
| PATCH | `/api/admin/listings/:id/status` | Change status |
| DELETE | `/api/admin/listings/:id` | Delete listing |

### Balance (`admin/controllers/balance-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/personal-account/:userId/top-up` | Admin top-up |
| POST | `/api/admin/personal-account/:userId/refund` | Issue refund |
| PATCH | `/api/admin/balance/service/adjust` | Adjust service balance |
| PATCH | `/api/admin/balance/listing/adjust` | Adjust listing balance |

### Promotions (`admin/controllers/promotions-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/promotions` | All promotions |
| POST | `/api/admin/promotions/gift` | Gift free promotion |
| PATCH | `/api/admin/promotions/:id/extend` | Extend duration |
| PATCH | `/api/admin/promotions/:id/deactivate` | Deactivate |
| POST | `/api/admin/promotions/:id/refund` | Refund |
| PUT | `/api/admin/promotions/pricing` | Update pricing |
| GET | `/api/admin/promotions/stats` | Statistics |

### Transactions (`admin/controllers/transactions-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/transactions` | All transactions |
| GET | `/api/admin/transactions/stats` | Transaction analytics |
| GET | `/api/admin/transactions/:id` | Transaction detail |

### Payments (`admin/controllers/payments-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/payments/webhook-events` | Webhook event log |
| GET | `/api/admin/payments/intents` | Payment intents |

### Trials (`admin/controllers/trials-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/trials` | All trials |
| PATCH | `/api/admin/trials/:id/extend` | Extend trial |
| PATCH | `/api/admin/trials/config` | Update trial config |

### Taxonomy (`admin/controllers/taxonomy-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/taxonomy` | List taxonomy items |
| POST | `/api/admin/taxonomy` | Create item |
| PATCH | `/api/admin/taxonomy/:id` | Update item |
| DELETE | `/api/admin/taxonomy/:id` | Delete item |

### CMS (`admin/controllers/cms-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/cms/pages` | CMS pages |
| POST | `/api/admin/cms/pages` | Create page |
| PUT | `/api/admin/cms/pages/:id` | Update page |
| DELETE | `/api/admin/cms/pages/:id` | Delete page |
| GET | `/api/admin/cms/banners` | Banners |
| POST | `/api/admin/cms/banners` | Create banner |

### Settings (`admin/controllers/settings-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/settings` | All settings |
| PATCH | `/api/admin/settings` | Update settings |

### Notifications (`admin/controllers/notifications-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/notifications` | Admin notifications |
| PATCH | `/api/admin/notifications/:id/read` | Mark read |

### Support Tickets (`admin/controllers/support-tickets-admin.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/support-tickets` | All tickets |
| GET | `/api/admin/support-tickets/:id` | Ticket detail + messages |
| PATCH | `/api/admin/support-tickets/:id/status` | Update status |
| POST | `/api/admin/support-tickets/:id/reply` | Reply to ticket |

### Contact (`admin/controllers/contact.controller.ts`)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/contacts` | Contact form submissions |

## Status: COMPLETE

- All admin CRUD operations ✅
- Balance management ✅
- Promotion management ✅
- User management ✅
- CMS and settings ✅
- Support tickets ✅
- Taxonomy management ✅
- Trial management ✅
