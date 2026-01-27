# Drag & Drop File Upload - Setup & Integration

## ✅ Status

**FileUpload component is created and integrated into ImagesSection!**

## 📦 Step 1: Install Dependencies

**REQUIRED** - Install @dnd-kit packages:

```bash
cd apps/public
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

### Why @dnd-kit?

- ✅ **Safe**: 0 known vulnerabilities (verified 2024)
- ✅ **Actively Maintained**: Latest version 6.3.1 (December 2024)
- ✅ **TypeScript**: Full type safety
- ✅ **Accessible**: WCAG compliant, keyboard navigation
- ✅ **Lightweight**: Smaller bundle than alternatives

**NOT using Radix UI** - You have a custom design system (Tailwind + CVA), which is safe and gives you full control.

## 🎯 Step 2: Verify Integration

The FileUpload component is already integrated in:
- `apps/public/src/modules/listings/components/create/sections/ImagesSection.tsx`

## ✨ Features Available

Once @dnd-kit is installed, you'll have:

1. **Drag & Drop Upload**
   - Drag files from desktop into the drop zone
   - Click to browse files

2. **Sortable Images**
   - Drag images to reorder them
   - First image is automatically the main image

3. **Main Image Selection**
   - Main image displayed larger (4:3 aspect ratio)
   - Other images in grid (square)
   - Click "Set as main" button on any image

4. **Individual Loading States**
   - Each image shows its own upload progress
   - Progress bar overlay during upload
   - Success/error indicators

5. **Professional UI/UX**
   - Smooth animations
   - Hover effects
   - Visual feedback
   - Error handling

## 🔧 How It Works

1. **User adds files** → FileUpload component manages them
2. **Files synced to formData.images** → Via `handleFilesChange` callback
3. **User reorders** → Drag & drop updates order
4. **User removes** → File removed from both FileUpload and formData
5. **On submit** → Files in formData.images are uploaded

## 🐛 Troubleshooting

### Drag & drop not working?

1. **Check if @dnd-kit is installed:**
   ```bash
   npm list @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
   ```

2. **Check browser console for errors**

3. **Verify imports in FileUploadView.tsx:**
   ```tsx
   import { DndContext, closestCenter, ... } from '@dnd-kit/core';
   import { SortableContext, ... } from '@dnd-kit/sortable';
   ```

### Files not syncing to form?

- The `handleFilesChange` callback converts UploadFile[] to File[]
- Files are added via the existing `handleImageChange` handler
- Check that `formData.images` is updating

## 📝 Component Structure

```
FileUpload/
├── views/
│   └── FileUploadView.tsx      # Main component (uses @dnd-kit)
├── components/
│   ├── SortableImageItem.tsx   # Draggable image item
│   └── DropZone.tsx            # Drop zone
├── hooks/
│   └── useFileUpload.ts        # Upload logic
├── methods/
│   └── uploadMethods.ts       # S3 upload
└── validation/
    └── fileValidation.ts      # File validation
```

## 🚀 Next Steps

1. **Install @dnd-kit** (see Step 1 above)
2. **Test the component** in the create listing form
3. **Verify drag & drop works** for both:
   - Adding files (drag into drop zone)
   - Reordering images (drag image items)

## 📚 Documentation

- Full component docs: `apps/public/src/shared/components/FileUpload/README.md`
- Integration example: `apps/public/src/shared/components/FileUpload/INTEGRATION_EXAMPLE.md`
