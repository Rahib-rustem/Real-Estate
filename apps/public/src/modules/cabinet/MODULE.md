# Cabinet (public)

## Routes

| `app/` | View |
|--------|------|
| `cabinet/page.tsx` | `views/CabinetPage` |

## Structure

```
views/CabinetPage.tsx       # tabs, auth, business entity, payment redirect
components/               # tab panels, skeletons, tables
hooks/                    # useListings, useTransactions, useAgentRequests
models/types.ts
```

## Business rules (do not change without review)

- Packages tab: only when `getMyBusinessApplications()` has `status === 'approved'`.
- `?payment=success|error` query: toast once, then strip params from URL.
- `?my-listings=true` / `?waiting-pay=true` open listings tab + filter.
