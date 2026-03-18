# @apartments/design-system

Shared design system components: Button, Input, Badge, Modal.

## Usage

Consuming apps must extend their Tailwind config with the theme tokens (primary, error, success, warning, info, vip, premium, marked colors; gradient-vip, gradient-premium, gradient-marked; shadow-vip, shadow-premium, shadow-marked). See `apps/public/tailwind.config.js` for reference.

## Button with Next.js Link

For client-side navigation, pass `LinkComponent`:

```tsx
import Link from 'next/link';
import { Button } from '@apartments/design-system';

<Button href="/create" LinkComponent={(props) => <Link {...props} />}>
  Create
</Button>
```

## Admin

Admin panel has its own Button/Input/Badge/Modal with different APIs and styling. Migration to this package is documented in `docs/REUSABILITY_AND_BEST_PRACTICES_AUDIT.md`.
