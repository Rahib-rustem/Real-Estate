# Homepage (public)

Server-rendered home with JSON-LD; client wrapper loads `listings/HomeView` for filters and sections.

| `app/` | View |
|--------|------|
| `page.tsx` | `views/HomePage` |
| `[location]/[...slug]/page.tsx` | `views/HomePage` |

Methods: `getHomeJsonLdSchemas`. Components: `HomeClientWrapper`.
