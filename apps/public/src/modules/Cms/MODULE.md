# Cms (public)

Catch-all: CMS single-slug pages or homepage filter routes (`[...slug]`, reserved slugs fall through to home).

| `app/` | View |
|--------|------|
| `[...slug]/page.tsx` | `views/CmsSlugRoutePage` |

Exports `generateCmsSlugMetadata` for route metadata.
