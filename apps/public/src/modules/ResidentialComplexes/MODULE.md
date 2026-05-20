# ResidentialComplexes (public)

Same module architecture as admin — see `.cursor/rules/apps-unified-architecture.mdc` and `apps/admin/src/modules/ResidentialComplexes/MODULE.md`.

## Routes → views (app/ is import-only)

| `app/` file | Module export |
|-------------|----------------|
| `complexes/page.tsx` | `ComplexesListPage` |
| `complexes/[id]/page.tsx` | `ComplexDetailRoutePage` (server fetch) |
| `complexes/layout.tsx` | `complexesListMetadata` |
| `complexes/[id]/layout.tsx` | `generateComplexDetailMetadata` + `ComplexDetailPageShell` (JSON-LD) |
| `complexes/loading.tsx` | `ComplexesListLoading` |
| `complexes/[id]/loading.tsx` | `ComplexDetailLoading` |
| `complexes/[id]/error.tsx` | `ComplexDetailError` |

## Structure

```
methods/          # metadata, fetch, structured data, price formatting
mappers/          # apartmentTypes → PlanItem
hooks/            # one concern per file (see code-size-and-patterns.mdc)
  useComplexDetail.ts          # facade (~55 lines)
  useComplexDetailData.ts      # fetch + loading
  useComplexDetailGallery.ts   # images + selected index
  useComplexDetailPlans.ts     # plan filter + pagination
  useComplexDetailListings.ts  # listing filter + sort + pagination
  useComplexDetailUi.ts        # map, phone, preview banner state
  useComplexesList.ts
components/
  ui/JsonLd.tsx
  ComplexDetailPageShell.tsx
  detail/         # detail page sections
  list/           # list page + route loading/error
views/            # thin page composers only
```
