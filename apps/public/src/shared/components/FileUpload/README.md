# FileUpload Component

Advanced, professional file upload component with drag & drop, sorting, and main image selection.

## Features

- ✅ Drag and drop file upload
- ✅ Sortable images (drag to reorder)
- ✅ Main image selection (first image is main, can be changed)
- ✅ Main image displayed larger than others
- ✅ Individual loading states per image
- ✅ Professional UI/UX with smooth animations
- ✅ File validation (size, type, dimensions)
- ✅ Progress tracking for each upload
- ✅ Error handling with user-friendly messages

## Installation

Before using this component, install the required dependencies:

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

## Usage

### Basic Example

```tsx
import { FileUploadView } from '@/shared/components';

function MyComponent() {
  const [files, setFiles] = useState([]);

  return (
    <FileUploadView
      maxFiles={30}
      minFiles={1}
      onFilesChange={(files) => setFiles(files)}
    />
  );
}
```

### With Auto Upload

```tsx
<FileUploadView
  listingId="listing-id-123"
  autoUpload={true}
  maxFiles={30}
  minFiles={4}
  onUploadComplete={(results) => {
    console.log('Upload complete:', results);
  }}
  onUploadError={(error) => {
    console.error('Upload error:', error);
  }}
/>
```

### With Custom Validation

```tsx
<FileUploadView
  maxFiles={10}
  minFiles={3}
  validationOptions={{
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png'],
    maxWidth: 2048,
    maxHeight: 2048,
  }}
  onFilesChange={(files) => {
    // Handle files change
  }}
/>
```

## Component Structure

```
FileUpload/
├── views/
│   └── FileUploadView.tsx      # Main view component
├── components/
│   ├── SortableImageItem.tsx   # Individual image item
│   └── DropZone.tsx            # Drag & drop zone
├── hooks/
│   └── useFileUpload.ts        # Main hook for upload logic
├── methods/
│   └── uploadMethods.ts        # Upload functions
├── validation/
│   └── fileValidation.ts      # File validation utilities
└── index.ts                    # Exports
```

## Props

### FileUploadView

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `listingId` | `string?` | - | Listing ID for auto-upload |
| `maxFiles` | `number` | `30` | Maximum number of files |
| `minFiles` | `number` | `1` | Minimum number of files |
| `validationOptions` | `FileValidationOptions?` | - | Custom validation options |
| `autoUpload` | `boolean` | `false` | Auto-upload files when added |
| `onFilesChange` | `(files: UploadFile[]) => void` | - | Callback when files change |
| `onUploadComplete` | `(results: UploadResult[]) => void` | - | Callback when upload completes |
| `onUploadError` | `(error: string) => void` | - | Callback on upload error |
| `disabled` | `boolean` | `false` | Disable the component |
| `className` | `string?` | - | Additional CSS classes |

## File States

Each file can be in one of these states:

- `pending` - File added but not yet uploaded
- `uploading` - Currently uploading (shows progress)
- `processing` - Upload complete, processing on server
- `completed` - Upload and processing complete
- `error` - Upload or processing failed

## Main Image

The first image in the array is considered the "main image" and is displayed larger. Users can:

1. Reorder images by dragging (first becomes main)
2. Click "Set as main" button on any image
3. Main image has a blue border and "Əsas" badge

## Integration with Listing Form

To integrate with the listing create form:

```tsx
import { FileUploadView } from '@/shared/components';
import { useFileUpload } from '@/shared/components/FileUpload';

function ImagesSection() {
  const { files, ...uploadProps } = useFileUpload({
    maxFiles: 30,
    minFiles: 1,
  });

  // Convert to form data format
  const formImages = files.map(f => f.file);

  return (
    <FileUploadView
      {...uploadProps}
      onFilesChange={(files) => {
        // Update form data
      }}
    />
  );
}
```

## Styling

The component uses Tailwind CSS and follows the design system. Main image uses `aspect-[4/3]` while other images use `aspect-square`.

## Accessibility

- Keyboard navigation support
- ARIA labels for screen readers
- Focus management
- Error announcements

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)
