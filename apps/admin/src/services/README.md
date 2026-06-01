# Admin HTTP layer (`src/services`)

Aligned with workspace `services/` conventions: API **origin/client**, **interceptors**, **RTK `baseApi`**, **`models/`** (shared cross-slice types), and **`endpoints/<domain>/`** slices.

## Endpoint folder layout (each domain)

Prefer **no implementation in `index.ts`** — only **re-exports**:

| File | Responsibility |
|------|----------------|
| **`model.ts`** | Interfaces, enums, and DTOs **for this slice** (omit if there are no local types). |
| **`<scope>-api.ts`** | `baseApi.injectEndpoints`, then `export const { use… } = …Api` generated hooks. Naming: match the domain, e.g. `user-api.ts`, `promotion-api.ts`, `agency-api.ts`, otherwise **`<folder>-api.ts`** (`locations-api.ts`, `transactions-api.ts`). |
| **`queries.ts` / `mutations.ts`** | *(Optional)* Split reads/writes when the slice grows (see **`agencies/`**). |
| **`index.ts`** | `export { …Api }` + hook exports `export { use… }` + `export type … from './model'` (and **`export type` from `@/services/models`** when the slice only reuses global types). |

## Top-level layout

```
services/
├── baseApi.ts
├── rtk-types.ts
├── models/
│   └── … # shared shapes used by multiple slices
├── client/
├── interceptors/
└── endpoints/
    ├── index.ts
    └── <domain>/
```

## Imports

- **Store:** `@/services/baseApi`
- **Hooks / api slice:** `@/services/endpoints/<domain>` or `@/api/*` shims.
- **Shared DTOs:** `@/services/models`

## Deprecated

`src/api/*` is re-export glue only — prefer **`@/services/endpoints/<domain>`** for new code.
