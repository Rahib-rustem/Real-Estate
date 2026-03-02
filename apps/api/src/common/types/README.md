# API Types

Professional TypeScript typing for the backend. No business logic changes—types only.

## Structure

```
common/types/
├── api.types.ts      # Pagination, branded IDs, base interfaces
├── errors.types.ts   # Error handling, type guards
└── index.ts          # Barrel export

admin/
├── dto/
│   └── background-music.dto.ts  # Request DTOs (class-validator)
└── types/
    └── background-music.types.ts  # Service layer types

media/types/
└── media.types.ts    # Media-specific interfaces

packages/dto/
├── purchase-package.dto.ts
├── personal-account.dto.ts
└── index.ts
```

## Principles

1. **No `any`** – Use `unknown` and type guards for error handling.
2. **DTOs for request bodies** – Use class-validator + ApiProperty for Swagger.
3. **Interfaces for service contracts** – `findAll(options)`, `update(id, payload)`.
4. **Branded types** – `EntityId`, `ListingId` for ID safety (optional).
5. **Re-export shared/database** – Use `@apartments/database` entities and enums.

## Usage

```ts
import { PaginatedResponse, asEntityId } from '../common/types';
import type { BackgroundMusicFindAllOptions } from '../admin/types';
```
