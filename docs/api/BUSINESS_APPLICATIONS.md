# API: Business Applications

## Overview

Users apply to become agencies, residential complexes, or individual agents. Admin reviews. On approval, entities are created. Users publish brand pages and get trial periods.

**Files:** `business-applications/business-applications.service.ts`, `business-applications/business-applications.controller.ts`

## Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/business/apply` | Yes | Submit application |
| GET | `/api/business/my-applications` | Yes | My applications |
| PATCH | `/api/business/my-agency/publish` | Yes | Publish agency page |
| PATCH | `/api/business/my-complex/publish` | Yes | Publish complex page |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/business-applications` | List all applications |
| PATCH | `/api/admin/business-applications/:id/approve` | Approve |
| PATCH | `/api/admin/business-applications/:id/reject` | Reject (reason required) |
| PATCH | `/api/admin/business-applications/:id/note` | Send note to applicant |
| POST | `/api/admin/business-applications/:id/link-entity` | Link to existing entity |

## Application Flow

See [BUSINESS_FLOWS.md](../BUSINESS_FLOWS.md#1-business-application-lifecycle) for full details.

## Trial System

See [BUSINESS_FLOWS.md](../BUSINESS_FLOWS.md#2-trial-system) for full details.

- 10-day free trial on first publish
- 3-day grace period after expiry
- Agency: 15 listings, Complex: 20 listings
- Admin-configurable via AdminSettings

## Entity Types

| Type | Entity Created | Has Trial | Has Listing Balance | Has Service Balance |
|------|---------------|:---------:|:------------------:|:------------------:|
| Agency | Agency + AgencyMember | Yes | Yes (from packages) | Yes |
| Complex | ResidentialComplex | Yes | No | Yes |
| Individual | None (userId) | No | Yes (individual) | No |

## Status: COMPLETE

- Application submission ✅
- Admin approve/reject/note ✅
- Entity auto-creation ✅
- Link to existing entity ✅
- Trial system (10-day + 3-day grace) ✅
- Entity publish with checks ✅
- Pending package activation on publish ✅
- Trial expiry notifications ✅
