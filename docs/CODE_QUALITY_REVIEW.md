# Code Quality & Professional Structure Review

> Assessment of the shared packages and implementation. Recommendations for professional code structure.

**Last Updated:** March 2026

---

## 1. What's Done Well ✅

| Area | Status | Notes |
|------|--------|-------|
| **Package separation** | ✅ | Clear split: `shared` (types, utils, i18n), `ui` (components, hooks), `design-system` (primitives), `api-client` |
| **TypeScript** | ✅ | Interfaces exported, strict types on props |
| **displayName** | ✅ | Components set `displayName` for debugging |
| **Controlled components** | ✅ | `ImageUploadControlled` follows React patterns |
| **Barrel exports** | ✅ | Clean public API via index.ts |
| **Framework-agnostic UI** | ✅ | `ListingCard` uses `<a>`/`<img>`, optional Link/Image injection |
| **Composition** | ✅ | `renderFavoriteButton`, `LinkComponent`, `ImageComponent` slots |

---

## 2. Issues & Improvements

### 2.1 Critical (Should Fix)

| Issue | Location | Fix |
|-------|----------|-----|
| **usePagedQuery useEffect deps** | `packages/ui/usePagedQuery.ts` | `resetOn ?? [search, pageSize, filters]` creates new array every render → effect runs every render. Use `useMemo` or stable ref. |
| **Hardcoded i18n in ListingCard** | `packages/ui/ListingCard.tsx` | "otaqlı", "mərtəbə", "m²" are Azerbaijani-only. Add to `ListingCardLabels`. |
| **PromotionBadge inside component** | `packages/ui/ListingCard.tsx` | `PromotionBadge` defined inside `ListingCard` → recreated every render. Extract to file scope. |

### 2.2 Medium (Best Practice)

| Issue | Location | Recommendation |
|-------|----------|----------------|
| **No JSDoc on public APIs** | All packages | Add `/** @example */` and brief descriptions for exported functions/components. |
| **useConfirmModal lacks `confirm` fn** | `packages/ui/useConfirmModal.ts` | Consider returning `{ openWithCallback: (onConfirm) => ... }` for delete flows. |
| **Tailwind preset** | `packages/design-system` | Publish `tailwind.preset.js` so apps extend it (primary, error, success, etc.) instead of duplicating. |
| **Package READMEs** | All packages | Add usage examples, peer deps, and "Consuming app must..." notes. |
| **Admin ImageUpload label prop** | `apps/admin/.../ImageUpload.tsx` | Interface has `label: string` but old usage may pass different. Verify all call sites. |

### 2.3 Low (Nice to Have)

| Issue | Recommendation |
|-------|-----------------|
| **ListingCard features format** | Support `labels.roomCountTemplate`, `labels.floorTemplate` for full i18n. |
| **ImageUploadControlled btn helper** | `btn(onClick, children, className)` is inline; extract to small util or named fn. |
| **Unit tests** | Add Vitest/Jest for `usePagedQuery`, `useConfirmModal`, `formatLabel`, `getPromotionDisplay`. |
| **Path aliases in packages** | Use `#utils` or `#components` in package tsconfig for cleaner imports. |

---

## 3. Recommended Package Structure

```
packages/
├── shared/           # Types, DTOs, i18n, utils, validation
│   └── src/
│       ├── index.ts
│       ├── constants/
│       ├── i18n/
│       ├── utils/
│       └── validation/
├── design-system/    # Button, Input, Badge, Modal, cn
│   └── src/
│       ├── index.ts
│       ├── Button.tsx
│       └── tailwind.preset.js  ← ADD
├── ui/              # Composite components, hooks
│   └── src/
│       ├── index.ts
│       ├── components/
│       │   ├── ListingCard.tsx
│       │   ├── ImageUploadControlled.tsx
│       │   └── index.ts
│       └── hooks/
│           ├── usePagedQuery.ts
│           ├── useConfirmModal.ts
│           └── index.ts
└── api-client/      # Axios, getApiBaseUrl, error parsing
```

---

## 4. Professional Patterns to Adopt

### 4.1 Hook return shapes
```ts
// Good: named, stable
return { page, setPage, search, setSearch, debouncedSearch, filters, setFilters };

// Better: grouped for clarity
return {
  pagination: { page, setPage, pageSize, setPageSize },
  search: { search, setSearch, debouncedSearch },
  filters: { filters, setFilters },
};
```

### 4.2 Component composition
Prefer render props/slots over heavy prop drilling:
```tsx
// Good (current)
renderFavoriteButton={({ onClick, isFavorite, ariaLabel }) => <Button ... />}

// Also document slot contracts
/** @slot renderFavoriteButton - Receives { onClick, isFavorite, ariaLabel } */
```

### 4.3 Constants extraction
Move magic strings to constants:
```ts
// packages/ui/src/ListingCard.tsx
const INTERSECTION_THRESHOLD = 0.5;
const INTERSECTION_ROOT_MARGIN = '50px';
```

---

## 5. Next Steps Checklist

- [ ] Fix `usePagedQuery` useEffect dependency
- [ ] Add `roomsLabel`, `floorLabel`, `areaSuffix` to `ListingCardLabels`
- [ ] Extract `PromotionBadge` from ListingCard to module scope
- [ ] Add JSDoc to exported hooks and components
- [ ] Add `tailwind.preset.js` to design-system
- [ ] Add README with usage to each package
- [ ] Consider Vitest for packages/ui and packages/shared
