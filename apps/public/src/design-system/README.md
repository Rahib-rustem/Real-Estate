# Apartments.az Design System

A professional, accessible, and responsive design system built with React, TypeScript, and Tailwind CSS.

## ✨ Features

- **🎨 Complete Component Library** - Button, Input, Select, Card, Badge, Alert, and more
- **♿ Fully Accessible** - WCAG 2.1 AA compliant with ARIA support
- **📱 Responsive** - Mobile-first design that works on all screen sizes
- **⚡ Performance** - Optimized for fast loading and minimal bundle size
- **🎯 TypeScript** - Full type safety with TypeScript
- **🎭 Variants** - Multiple variants for each component using class-variance-authority
- **🔧 Customizable** - Easy to customize with Tailwind CSS

---

## 📦 Installation

The design system is already installed in this project. To use it:

```tsx
import { Button, Input, Card } from '@/design-system';
```

---

## 🚀 Quick Start

### Form Components

#### Button

```tsx
import { Button } from '@/design-system';

// Primary button
<Button variant="primary" size="md">
  Submit
</Button>

// Button with loading state
<Button variant="primary" isLoading>
  Saving...
</Button>

// Button with icon
<Button variant="secondary" leftIcon={<SearchIcon />}>
  Search
</Button>

// Full width button
<Button variant="primary" fullWidth>
  Continue
</Button>
```

**Props:**
- `variant`: 'primary' | 'secondary' | 'outline' | 'ghost' | 'link' | 'danger' | 'success'
- `size`: 'sm' | 'md' | 'lg' | 'xl'
- `href`: string - When provided, renders as Next.js Link (for navigation). Use instead of styled `<Link>`.
- `isLoading`: boolean
- `fullWidth`: boolean
- `leftIcon`, `rightIcon`: ReactNode

**Rule:** Use Button for ALL clickable actions. Never use raw `<button>` or styled `<Link>`.

---

#### Input

```tsx
import { Input } from '@/design-system';

// Basic input
<Input
  label="Email"
  type="email"
  placeholder="Enter your email"
/>

// Input with error
<Input
  label="Password"
  type="password"
  error="Password is required"
  required
/>

// Input with helper text
<Input
  label="Phone"
  helperText="+994 XX XXX XX XX"
/>

// Input with icon
<Input
  label="Search"
  leftElement={<SearchIcon />}
  placeholder="Search listings..."
/>

// Password input (auto eye icon)
<Input
  label="Password"
  type="password"
/>
```

**Props:**
- `label`: string
- `error`: string
- `helperText`: string
- `leftElement`, `rightElement`: ReactNode
- `required`: boolean
- All standard HTML input props

---

#### Select

```tsx
import { Select } from '@/design-system';

const cities = [
  { value: 'baku', label: 'Baku' },
  { value: 'ganja', label: 'Ganja' },
  { value: 'sumqayit', label: 'Sumqayit' },
];

<Select
  label="City"
  options={cities}
  placeholder="Select a city"
/>

// With error
<Select
  label="Category"
  options={categories}
  error="Category is required"
  required
/>
```

**Props:**
- `label`: string
- `options`: SelectOption[]
- `placeholder`: string
- `error`: string
- `helperText`: string
- `required`: boolean

---

#### Checkbox

```tsx
import { Checkbox } from '@/design-system';

<Checkbox label="I agree to terms and conditions" />

// With description
<Checkbox
  label="Email notifications"
  description="Receive updates about new listings"
/>

// With error
<Checkbox
  label="Required field"
  error="You must accept this"
/>
```

---

#### Radio

```tsx
import { Radio } from '@/design-system';

<div>
  <Radio
    name="plan"
    value="basic"
    label="Basic Plan"
    description="$10/month"
  />
  <Radio
    name="plan"
    value="pro"
    label="Pro Plan"
    description="$25/month"
  />
</div>
```

---

### Data Display Components

#### Card

```tsx
import { Card, CardHeader, CardBody, CardFooter } from '@/design-system';

// Basic card
<Card>
  <CardHeader>
    <h3 className="text-h4">Card Title</h3>
  </CardHeader>
  <CardBody>
    <p>Card content goes here...</p>
  </CardBody>
  <CardFooter>
    <Button>View Details</Button>
  </CardFooter>
</Card>

// Elevated card with hover
<Card variant="elevated" hover>
  Content
</Card>

// No padding card (for images)
<Card padding="none">
  <img src="..." alt="..." className="w-full" />
  <div className="p-4">
    <h3>Title</h3>
  </div>
</Card>
```

**Variants:**
- `default` - White background with border
- `elevated` - White background with shadow
- `outlined` - White background with thicker border
- `ghost` - Transparent background

---

#### Badge

```tsx
import { Badge } from '@/design-system';

// Status badges
<Badge variant="success">Active</Badge>
<Badge variant="error">Expired</Badge>
<Badge variant="warning">Pending</Badge>

// Promotion badges
<Badge variant="vip" icon={<CrownIcon />}>
  VIP
</Badge>

<Badge variant="premium" icon={<DiamondIcon />}>
  Premium
</Badge>

// Dismissible badge
<Badge
  variant="primary"
  dismissible
  onDismiss={() => console.log('dismissed')}
>
  New Feature
</Badge>

// Outlined badge
<Badge variant="primary" outlined>
  Category
</Badge>
```

**Variants:**
- `default`, `primary`, `success`, `error`, `warning`, `info`
- `vip`, `premium`, `marked` (promotion variants)

---

#### Alert

```tsx
import { Alert } from '@/design-system';

// Success alert
<Alert variant="success">
  Profile updated successfully!
</Alert>

// Alert with title
<Alert variant="error" title="Error">
  Failed to save changes. Please try again.
</Alert>

// Dismissible alert
<Alert
  variant="info"
  dismissible
  onDismiss={() => console.log('dismissed')}
>
  New features available!
</Alert>
```

**Variants:** success, error, warning, info

---

### Feedback Components

#### Loading

```tsx
import { Loading } from '@/design-system';

// Basic loading spinner
<Loading />

// With text
<Loading size="lg">Loading data...</Loading>

// Fullscreen overlay
<Loading fullscreen>Processing...</Loading>

// Different variants
<Loading variant="primary" />
<Loading variant="white" />
```

---

#### Skeleton

```tsx
import { Skeleton } from '@/design-system';

// Text skeleton
<Skeleton variant="text" className="w-full" />
<Skeleton variant="text" className="w-3/4" />

// Circle skeleton (avatar)
<Skeleton variant="circle" className="h-12 w-12" />

// Card skeleton
<Card>
  <CardBody>
    <Skeleton className="h-4 w-3/4 mb-2" />
    <Skeleton className="h-4 w-1/2 mb-4" />
    <Skeleton className="h-32 w-full" />
  </CardBody>
</Card>
```

---

### Layout Components

#### Container

```tsx
import { Container } from '@/design-system';

// Standard container (max-w-7xl)
<Container>
  <h1>Page Title</h1>
  <p>Content</p>
</Container>

// Small container (forms, articles)
<Container size="sm">
  <form>...</form>
</Container>

// Full width
<Container size="full">
  <div>Wide content</div>
</Container>

// No padding
<Container padding="none">
  <div>Custom padding</div>
</Container>
```

**Sizes:**
- `sm` - 768px (forms, articles)
- `md` - 1024px
- `lg` - 1280px (default)
- `xl` - 1536px
- `full` - No max width

---

#### Grid

```tsx
import { Grid } from '@/design-system';

// 4-column responsive grid
<Grid cols={4} gap={6}>
  {items.map(item => (
    <Card key={item.id}>
      {item.content}
    </Card>
  ))}
</Grid>

// 3-column grid
<Grid cols={3} gap={4}>
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Grid>
```

**Responsive behavior:**
- `cols={4}`: 1 col mobile, 2 cols tablet, 4 cols desktop
- `cols={3}`: 1 col mobile, 2 cols tablet, 3 cols desktop
- `cols={2}`: 1 col mobile, 2 cols tablet+

---

#### Stack

```tsx
import { Stack, HStack, VStack } from '@/design-system';

// Vertical stack (default)
<Stack gap={4}>
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Stack>

// Horizontal stack
<HStack gap={2} align="center">
  <Button variant="secondary">Cancel</Button>
  <Button variant="primary">Save</Button>
</HStack>

// Stack with custom alignment
<Stack
  direction="horizontal"
  gap={4}
  align="center"
  justify="between"
>
  <h2>Title</h2>
  <Button>Action</Button>
</Stack>
```

**Props:**
- `direction`: 'vertical' | 'horizontal'
- `gap`: 0 | 1 | 2 | 3 | 4 | 6 | 8 | 12
- `align`: 'start' | 'center' | 'end' | 'stretch' | 'baseline'
- `justify`: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
- `wrap`: boolean

---

## 🎨 Design Tokens

Design tokens are available via Tailwind CSS classes:

### Typography

```tsx
// Display sizes (hero sections)
<h1 className="text-display-lg">Hero Title</h1>

// Heading sizes
<h2 className="text-h2">Section Header</h2>
<h3 className="text-h3">Subsection</h3>

// Body text
<p className="text-body-md text-gray-700">Regular text</p>
<p className="text-body-sm text-gray-500">Small text</p>

// Labels
<span className="text-label-lg">Button Label</span>
```

### Colors

```tsx
// Gray scale
<div className="text-gray-900 bg-gray-50">

// Primary brand
<button className="bg-primary-500 hover:bg-primary-600 text-white">

// Semantic colors
<div className="bg-success-50 text-success-700">  // Success
<div className="bg-error-50 text-error-700">      // Error
<div className="bg-warning-50 text-warning-700">  // Warning

// Promotion colors
<div className="bg-gradient-vip">                 // VIP
<div className="bg-gradient-premium">             // Premium
```

### Shadows

```tsx
// Card shadows
<div className="shadow-card hover:shadow-card-hover">

// Promotion shadows
<div className="shadow-vip">
<div className="shadow-premium">

// Focus rings (accessibility)
<button className="focus:shadow-focus">
```

---

## 🛠️ Utilities

### cn() - Class Name Merger

```tsx
import { cn } from '@/design-system/utils';

// Merge classes intelligently
const buttonClass = cn(
  'px-4 py-2',       // Base classes
  'px-6',            // This overrides px-4
  isActive && 'bg-primary-500',  // Conditional
  className          // User's className prop
);

// Example in component
<button className={cn('base-class', className)}>
  {children}
</button>
```

---

## ♿ Accessibility

All components follow WCAG 2.1 AA guidelines:

- **Keyboard Navigation** - Full keyboard support
- **Screen Readers** - ARIA labels and roles
- **Focus Management** - Visible focus indicators
- **Color Contrast** - Minimum 4.5:1 ratio for text
- **Touch Targets** - Minimum 44×44px tap areas
- **Error States** - Screen reader announcements

---

## 📱 Responsive Design

All components are mobile-first and responsive:

- **Mobile** - < 640px (sm)
- **Tablet** - 640px - 1024px (md - lg)
- **Desktop** - > 1024px (xl)

---

## 🎯 Best Practices

### DO's ✅

```tsx
// ✅ Use semantic color names
<Badge variant="success">Active</Badge>

// ✅ Use design tokens via Tailwind
<h2 className="text-h2 text-gray-900">

// ✅ Compose components
<Card>
  <CardHeader>Title</CardHeader>
  <CardBody>Content</CardBody>
</Card>

// ✅ Use TypeScript types
const handleSubmit = (data: FormData) => { }
```

### DON'Ts ❌

```tsx
// ❌ Don't use arbitrary values
<div className="text-[18px] text-[#374151]">

// ❌ Don't skip accessibility
<div onClick={handleClick}>  // Use <button> instead

// ❌ Don't create one-off components
// Use existing components with variants instead
```

---

## 📚 More Documentation

- **[Design System Guide](/docs/frontend/DESIGN_SYSTEM_GUIDE.md)** - Complete design system documentation
- **[SEO Guide](/docs/frontend/SEO_OPTIMIZATION_GUIDE.md)** - SEO implementation guide
- **[Quick Start](/docs/frontend/QUICK_START_GUIDE.md)** - Quick reference guide

---

## 🎉 All Components Complete!

**Form Components:** Button, Input, Select, Checkbox, Radio
**Data Display:** Card, Badge
**Feedback:** Alert, Loading, Skeleton
**Layout:** Container, Grid, Stack (HStack, VStack)

**Ready to use in production!** 🚀
