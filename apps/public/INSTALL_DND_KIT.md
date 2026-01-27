# Install @dnd-kit for Drag and Drop

## Required Packages

The FileUpload component requires `@dnd-kit` packages for drag and drop functionality.

## Installation

```bash
cd apps/public
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

## Why @dnd-kit?

- ✅ **Safe & Secure**: 0 known vulnerabilities (as of 2024)
- ✅ **Actively Maintained**: Latest version 6.3.1 (December 2024)
- ✅ **TypeScript Support**: Full type safety
- ✅ **Accessible**: WCAG compliant, keyboard navigation
- ✅ **Lightweight**: Smaller bundle size than alternatives
- ✅ **Modern**: Built for React 18+

## Alternative Libraries (Not Recommended)

- **react-beautiful-dnd**: Deprecated, no longer maintained
- **react-dnd**: More complex, larger bundle size
- **react-sortable-hoc**: Older API, less maintained

## After Installation

Once installed, the FileUpload component will work with:
- Drag and drop file upload
- Sortable image reordering
- Main image selection
- Professional UI/UX

The component is already integrated into `ImagesSection.tsx` in the create listing form.
