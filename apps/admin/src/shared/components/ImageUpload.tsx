import { useState, useRef, useEffect, useMemo } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { SegmentedControl, type SegmentedControlOption } from './SegmentedControl';
import { DeleteIcon } from './icons/DeleteIcon';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useToast } from '@/shared/contexts/ToastContext';

/** Image item: platform URL (string) or pending upload (File) or external URL (string) */
export type ImageItem = string | File;

function isFile(item: ImageItem): item is File {
  return item instanceof File;
}

/** Build preview URLs for Files (cached), revoke on unmount */
function usePreviewUrls(items: ImageItem[]): string[] {
  const urlsRef = useRef<Map<File, string>>(new Map());

  const previewUrls = useMemo(() => {
    const result: string[] = [];
    const newMap = new Map<File, string>();
    for (const item of items) {
      if (isFile(item)) {
        let url = urlsRef.current.get(item);
        if (!url) {
          url = URL.createObjectURL(item);
          newMap.set(item, url);
        } else {
          newMap.set(item, url);
        }
        result.push(url);
      } else {
        result.push(item);
      }
    }
    // Revoke URLs for Files no longer in items
    urlsRef.current.forEach((url, file) => {
      if (!newMap.has(file)) URL.revokeObjectURL(url);
    });
    urlsRef.current = newMap;
    return result;
  }, [items]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current.clear();
    };
  }, []);

  return previewUrls;
}

interface ImageUploadProps {
  label: string;
  value: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  multiple?: boolean;
  maxImages?: number;
  /** Compact mode for single image (e.g. plan image): preview-first, collapsible URL/File controls */
  compact?: boolean;
}

/**
 * ImageUpload: preview only, no API until form submit.
 * - File: store File, preview via createObjectURL.
 * - URL: store URL string, preview via the URL.
 * Parent form must call prepareEntityImagesForSubmit before submit.
 */
const ERROR_PLACEHOLDER = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="150"%3E%3Crect fill="%23e5e7eb" width="200" height="150"/%3E%3Ctext fill="%239ca3af" font-family="sans-serif" font-size="12" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EXəta%3C/text%3E%3C/svg%3E';

export function ImageUpload({ label, value = [], onChange, multiple = true, maxImages = 20, compact = false }: ImageUploadProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [urlInput, setUrlInput] = useState('');
  const [uploadMode, setUploadMode] = useState<'url' | 'file'>('url');
  const [showControls, setShowControls] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = usePreviewUrls(value);

  const isCompactSingle = compact && !multiple;
  const hasImage = value.length > 0;

  const uploadModeOptions: SegmentedControlOption[] = [
    {
      value: 'url',
      label: t('common.imageUpload.url'),
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
        </svg>
      ),
    },
    {
      value: 'file',
      label: t('common.imageUpload.file'),
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),
    },
  ];

  const handleAddUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (multiple && value.length >= maxImages) {
      showToast(t('common.imageUpload.maxImages', { count: maxImages }), 'warning');
      return;
    }
    // Store URL string; no API call until form submit
    if (multiple) {
      onChange([...value, url]);
    } else {
      onChange([url]);
      if (compact) setShowControls(false);
    }
    setUrlInput('');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (!multiple && files.length > 1) {
      showToast(t('common.imageUpload.singleOnly'), 'warning');
      return;
    }

    if (value.length + files.length > maxImages) {
      showToast(t('common.imageUpload.maxImages', { count: maxImages }), 'warning');
      return;
    }

    // Store File objects; no API call until form submit
    const filesToAdd = multiple ? files : [files[0]];
    const valid: File[] = [];
    for (const file of filesToAdd) {
      if (!file.type.startsWith('image/')) {
        showToast(t('common.imageUpload.fileNotImage', { name: file.name }), 'error');
        continue;
      }
      valid.push(file);
    }
    if (valid.length > 0) {
      onChange(multiple ? [...value, ...valid] : valid);
      if (compact && !multiple) setShowControls(false);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const newValue = [...value];
    const [removed] = newValue.splice(fromIndex, 1);
    newValue.splice(toIndex, 0, removed);
    onChange(newValue);
  };

  // Compact single-image layout: preview-first, collapsible URL/File controls
  if (isCompactSingle) {
    return (
      <div className="space-y-2">
        {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}

        <div className="flex flex-col sm:flex-row gap-3">
          {/* Preview - object-contain for floor plans, hover actions */}
          {hasImage && (
            <div className="flex-shrink-0 relative group">
              <div className="w-full max-w-[200px] aspect-[4/3] bg-gray-50 rounded-xl border border-gray-200 overflow-hidden shadow-sm ring-1 ring-black/5">
                <img
                  src={previewUrls[0]}
                  alt={label || t('common.image')}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ERROR_PLACEHOLDER;
                  }}
                />
              </div>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all rounded-xl flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowControls(!showControls)}
                  className="!bg-white !text-gray-800 shadow-md"
                >
                  {t('common.imageUpload.change')}
                </Button>
                <Button
                  type="button"
                  onClick={() => handleRemove(0)}
                  variant="danger"
                  size="sm"
                  iconOnly
                    icon={<DeleteIcon className="w-4 h-4" />}
                  ariaLabel={t('common.imageUpload.remove')}
                />
              </div>
            </div>
          )}

          {/* URL/File controls - always when no image, or when Change clicked */}
          {(!hasImage || showControls) && (
            <div className="flex-1 min-w-0 space-y-2 rounded-xl border border-gray-200 bg-gray-50/80 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {hasImage ? t('common.imageUpload.change') : t('common.imageUpload.add')}
                </span>
                {hasImage && (
                  <button
                    type="button"
                    onClick={() => setShowControls(false)}
                    className="text-gray-400 hover:text-gray-600 text-lg leading-none"
                  >
                    ×
                  </button>
                )}
              </div>
              <SegmentedControl options={uploadModeOptions} value={uploadMode} onChange={(v) => setUploadMode(v as 'url' | 'file')} size="sm" />
              {uploadMode === 'url' && (
                <div className="flex gap-2">
                  <Input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddUrl())}
                    placeholder={t('common.imageUpload.urlPlaceholder')}
                    className="text-sm py-1.5"
                  />
                  <Button type="button" onClick={handleAddUrl} disabled={!urlInput.trim()} variant="primary" size="sm" icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>} aria-label={t('common.imageUpload.add')} />
                </div>
              )}
              {uploadMode === 'file' && (
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border-2 border-dashed border-gray-300 bg-white cursor-pointer hover:bg-gray-50 hover:border-cyan-400 text-sm text-gray-600 transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  <span>{t('common.imageUpload.file')}</span>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {label && <label className="block text-sm font-medium mb-2">{label}</label>}

      <SegmentedControl
        options={uploadModeOptions}
        value={uploadMode}
        onChange={(value) => setUploadMode(value as 'url' | 'file')}
        size="sm"
      />

      {uploadMode === 'url' && (
        <div className="flex gap-2">
          <Input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddUrl())}
            placeholder={t('common.imageUpload.urlPlaceholder')}
          />
          <Button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim()}
            variant="primary"
            size="sm"
            className="w-10 h-10 p-0 flex-shrink-0"
            aria-label={t('common.imageUpload.add')}
            icon={(
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            )}
          />
        </div>
      )}

      {uploadMode === 'file' && (
        <div className="relative">
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={multiple}
            onChange={handleFileSelect}
            className="p-0 text-sm text-gray-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer cursor-pointer border-gray-300 bg-white"
          />
        </div>
      )}

      {value.length > 0 && (
        <div className="mt-1.5">
          {multiple ? (
            <div className="flex flex-wrap gap-1.5">
              {value.map((_, index) => (
                <div key={index} className="relative group">
                  <div className="w-24 h-24 bg-gray-100 rounded overflow-hidden border border-gray-200 flex-shrink-0">
                    <img
                      src={previewUrls[index]}
                        alt={`${label || t('common.image')} ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect fill="%23ddd" width="96" height="96"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="48" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EXəta%3C/text%3E%3C/svg%3E';
                        }}
                      />
                    </div>
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-opacity rounded flex items-center justify-center">
                      <Button
                        type="button"
                        onClick={() => handleRemove(index)}
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 p-1 h-auto bg-red-600 text-white hover:bg-red-700"
                        aria-label={t('common.imageUpload.remove')}
                        icon={(
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                      />
                    </div>
                    {index === 0 && (
                      <div className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs px-1 py-0.5 rounded-full text-[10px]">
                        1
                      </div>
                    )}
                    {index > 0 && multiple && (
                      <Button
                        type="button"
                        onClick={() => handleReorder(index, index - 1)}
                        variant="ghost"
                        size="sm"
                        className="absolute -left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 h-auto bg-blue-600 text-white hover:bg-blue-700"
                        aria-label={t('common.imageUpload.moveUp')}
                        icon={(
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                          </svg>
                        )}
                      />
                    )}
                    {index < value.length - 1 && multiple && (
                      <Button
                        type="button"
                        onClick={() => handleReorder(index, index + 1)}
                        variant="ghost"
                        size="sm"
                        className="absolute -right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 h-auto bg-blue-600 text-white hover:bg-blue-700"
                        aria-label={t('common.imageUpload.moveDown')}
                        icon={(
                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        )}
                      />
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <div className="relative group inline-block">
              <div className="w-24 h-24 bg-gray-100 rounded overflow-hidden border border-gray-200">
                <img
                  src={previewUrls[0]}
                  alt={label || t('common.image')}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect fill="%23ddd" width="96" height="96"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="48" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EXəta%3C/text%3E%3C/svg%3E';
                  }}
                />
              </div>
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-opacity rounded flex items-center justify-center">
                <Button
                  type="button"
                  onClick={() => handleRemove(0)}
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 p-1.5 h-auto bg-red-600 text-white hover:bg-red-700"
                  aria-label={t('common.imageUpload.remove')}
                  icon={(
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                />
              </div>
            </div>
          )}
          {multiple && value.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {t('common.imageUpload.count', { count: value.length, max: maxImages })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
