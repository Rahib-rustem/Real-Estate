/**
 * FileUpload Component
 * 
 * Advanced file upload component with drag & drop, sorting, and main image selection
 */

export { FileUploadView } from './views/FileUploadView';
export { SortableImageItem } from './components/SortableImageItem';
export { DropZone } from './components/DropZone';
export { useFileUpload } from './hooks/useFileUpload';
export * from './validation/fileValidation';
export * from './methods/uploadMethods';

// Re-export types
export type { UploadFile, UseFileUploadOptions } from './hooks/useFileUpload';
export type { FileUploadViewProps } from './views/FileUploadView';
export type { SortableImageItemProps } from './components/SortableImageItem';
export type { DropZoneProps } from './components/DropZone';
export type { FileValidationResult, FileValidationOptions } from './validation/fileValidation';
export type { UploadResult, UploadProgress } from './methods/uploadMethods';
