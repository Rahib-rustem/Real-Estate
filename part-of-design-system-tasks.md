# Part of Design System Tasks

Goal: align every admin page with the shared design system components and remove ad-hoc UI patterns.

## Missing or incomplete design system pieces
- Checkbox + Radio components (used directly in multiple pages).
- Segmented control / filter tabs (used as raw button groups).
- Inline link-style button (for text links in error pages).
- Alert/Notice component (error banners repeated with custom markup).
- Accordion/Section toggle component (used as custom collapsible panels).

## Page-level gaps and tasks
- `apps/admin/src/pages/Login.tsx`: replace native inputs/buttons with `Input` and `Button`; wrap form in `Card`; replace error banner with Alert component.
- `apps/admin/src/pages/Register.tsx`: same as Login (Input/Button/Card + Alert).
- `apps/admin/src/pages/NotFound.tsx`: replace quick-link `<button>` elements with LinkButton/ghost `Button` to keep consistent typography and focus states.
- `apps/admin/src/pages/ErrorPage.tsx`: replace support link `<button>` with LinkButton/ghost `Button` and use Alert component for error details.
- `apps/admin/src/pages/ServerError.tsx`: same as ErrorPage for support link.
- `apps/admin/src/pages/AllNotifications.tsx`: replace filter pill `<button>` group with `Tabs` or new SegmentedControl component.
- `apps/admin/src/pages/Statistics.tsx`: replace view mode `<button>` nav with `Tabs` component.
- `apps/admin/src/pages/Locations.tsx`: replace tab `<button>` nav with `Tabs` component.
- `apps/admin/src/pages/Agencies.tsx`: replace custom overlay modal with `Modal`; use `Input`/`Button` for search + join request form; replace members/pending tabs with `Tabs`; replace checkbox with new Checkbox component.
- `apps/admin/src/pages/AdminUsers.tsx`: replace radio/checkbox inputs with new Radio/Checkbox components (role selection + permissions); align permission list styling with shared component.
- `apps/admin/src/pages/RolesPermissions.tsx`: replace permission checkbox grid with Checkbox component; use a reusable PermissionGroup component if needed.
- `apps/admin/src/pages/Transactions.tsx`: replace filter `<select>`/`<input>` with `Select`/`Input`; replace custom table with `DataTable`; replace status pills with `Badge`; replace refund/dispute `<textarea>` with `Input` type="textarea"; use Modal/ConfirmModal for actions.
- `apps/admin/src/pages/SupportTickets.tsx`: replace ticket list `<button>` rows with Card/ListItem component; replace reply `<textarea>` with `Input` type="textarea"; use Alert for empty/error states.
- `apps/admin/src/pages/ModerationQueue.tsx`: replace custom reject/validation history overlays with `Modal`; replace reject `<textarea>` with `Input` type="textarea"; replace status pills with `Badge`; replace close `<button>` with `Button`.
- `apps/admin/src/pages/CMS.tsx`: replace native inputs/selects/textarea/buttons with `Input`/`Select`/`Button`; use Alert for error state.
- `apps/admin/src/pages/ResidentialComplexes.tsx`: replace all native inputs/selects/textarea/checkbox/radio with design system components; swap custom collapsible sections for Accordion component; use `ImageUpload` for plan images; replace action bars with `Button`.
- `apps/admin/src/pages/NewsletterSubscribers.tsx`: replace search `<input>` with `Input` and checkbox with new Checkbox; convert error banner to Alert component.
- `apps/admin/src/pages/UserManagement.tsx`: replace search result `<button>` rows with Card/ListItem component and consistent Button usage.
- `apps/admin/src/pages/Listings.tsx`: replace table selection checkbox with Checkbox component.
