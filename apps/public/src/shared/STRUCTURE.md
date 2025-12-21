# Shared Directory Structure

## Components (`/shared/components/`)
Organized by feature/domain:

- **layouts/** - Layout components (Header, Footer, LanguageSwitcher)
- **listings/** - Listing-related components (ListingCard, ListingDetail, PropertyCategoryFilter)
- **notifications/** - Notification components (Toast, ToastContainer)
- **profiles/** - Profile components (AgencyProfile, OwnerProfile)
- **agencies/** - Agency-specific components (future)

## Hooks (`/shared/hooks/`)
Organized by feature:

- **favorites/** - Favorites hooks (useFavorites)
- **auth/** - Authentication hooks (future)
- **listings/** - Listing hooks (future)

## Utils (`/shared/utils/`)
Organized by purpose:

- **formatting/** - Formatting utilities (future)
- **validation/** - Validation utilities (future)
- **helpers/** - Helper functions (future)

## Models (`/shared/models/`)
Organized by domain:

- **listings/** - Listing models/types (future)
- **users/** - User models/types (future)
- **agencies/** - Agency models/types (future)

## Libs (`/shared/libs/`)
Third-party integrations and API clients:

- **api/** - API client functions (index.ts)

## Constants (`/shared/constants/`)
Shared constants organized by domain (future)

## Styles (`/shared/styles/`)
Shared styles (global.scss, variables.scss, mixins.scss)
