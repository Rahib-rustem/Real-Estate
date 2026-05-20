# ResidentialComplexes module (admin)

Admin CRUD for residential complexes. **Same module layout as public** — see `apps-unified-architecture.mdc` and `apps/public/src/modules/ResidentialComplexes/MODULE.md`.

## Routes

| Admin shell | Module view |
|-------------|-------------|
| `pages/ResidentialComplexes.tsx` | `views/ResidentialComplexesListPage` |

## Structure

```
ResidentialComplexes/
  views/ResidentialComplexesListPage.tsx     # thin composer (~95 lines)
  components/
    ResidentialComplexesTable.tsx
    ComplexModal/
      ComplexModal.tsx                         # shell + footer (~120 lines)
      buildComplexModalAccordion.tsx
      sectionProps.ts
      sections/                                # one accordion panel per file
  hooks/
    useResidentialComplexesList.ts
    useResidentialComplexesColumns.tsx
    useComplexModalForm.ts
    useComplexModalLinking.ts
  methods/hasComplexFormLangContent.ts
  models/complex-form.types.ts
  mappers/buildComplexSubmitPayload.ts
```

## Business rules

### Two status fields

- **`status`** (catalog): `active` | `inactive` | `upcoming` | `completed` — table dropdown + form; `PATCH .../status`
- **`entityStatus`** (onboarding): `draft` | `pending_review` | … — **not** sent on admin save; `setEntityStatus` API only

### Save flow (`ComplexModal` → `useComplexModalForm.handleSubmit`)

1. `prepareResidentialComplexImages` — upload `File`, import external URLs
2. `buildComplexSubmitPayload` — amenities/features arrays, cover fallback, coerce numbers, filter plans `bedrooms > 0`
3. `POST` or `PUT` via RTK (`residentialApi`)

### Business linking (edit only)

- Accordion `linking` when `complex.id` exists (`LinkingSection.tsx`)
- Apps filtered: `serviceType === 'residential_complex'`
- `linkApplicationToEntity` / `setEntityStatus` for send-to-owner

## Tech debt

- `sections/BasicInfoSection.tsx` and `PlansSection.tsx` still exceed component line targets — split further if they grow
- Inline accordion SVG icons in `buildComplexModalAccordion.tsx` — migrate to `@/shared/components` icons
- API still via RTK `@/api/residentialApi` — target `services/endpoints/` per `src-structure.mdc`
