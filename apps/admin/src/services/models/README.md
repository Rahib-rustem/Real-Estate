# Admin `services/models`

Cross-cutting **DTOs and view-model types** for the admin RTK slice layer (`services/endpoints/...`).

- Prefer **domain-specific** request/response types under `services/endpoints/<domain>/types.ts` when they are only used by that slice (see `endpoints/agencies/`).
- Add a file here when the **same shape** is shared across multiple domains or modules.

Legacy axios `apps/admin/src/lib/api.ts` has been **removed**; API access is **`baseApi` + endpoints** only.
