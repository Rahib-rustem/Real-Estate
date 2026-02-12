import { useState, useRef } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { SegmentedControl, type SegmentedControlOption } from './SegmentedControl';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';
import * as api from '../../lib/api';
import { getApiErrorMessage } from '../utils/apiError';

interface ImageUploadProps {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  multiple?: boolean;
  maxImages?: number;
  /** When true, imports/uploads via API to store on platform (entity logos) */
  useEntityApi?: boolean;
}

export function ImageUpload({ label, value = [], onChange, multiple = true, maxImages = 20, useEntityApi = false }: ImageUploadProps) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [urlInput, setUrlInput] = useState('');
  const [uploadMode, setUploadMode] = useState<'url' | 'file'>('url');
  const [importing, setImporting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleAddUrl = async () => {
    const url = urlInput.trim();
    if (!url) return;
    if (value.includes(url) && !useEntityApi) return;
    if (multiple && value.length >= maxImages) {
      showToast(t('common.imageUpload.maxImages', { count: maxImages }), 'warning');
      return;
    }

    if (useEntityApi) {
      try {
        setImporting(true);
        const { url: platformUrl } = await api.importImageFromUrl(url);
        if (multiple) {
          onChange([...value, platformUrl]);
        } else {
          onChange([platformUrl]);
        }
        setUrlInput('');
        showToast(t('common.imageUpload.importSuccess'), 'success');
      } catch (err: any) {
        showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
      } finally {
        setImporting(false);
      }
    } else {
      if (multiple) {
        onChange([...value, url]);
      } else {
        onChange([url]);
      }
      setUrlInput('');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    if (useEntityApi) {
      try {
        setUploading(true);
        const filesToProcess = multiple ? files : [files[0]];
        const newUrls: string[] = [];
        for (const file of filesToProcess) {
          if (!file.type.startsWith('image/')) {
            showToast(t('common.imageUpload.fileNotImage', { name: file.name }), 'error');
            continue;
          }
          const { url: platformUrl } = await api.uploadEntityImage(file);
          newUrls.push(platformUrl);
        }
        if (newUrls.length > 0) {
          onChange(multiple ? [...value, ...newUrls] : [newUrls[0]]);
          showToast(t('common.imageUpload.uploadSuccess'), 'success');
        }
      } catch (err: any) {
        showToast(getApiErrorMessage(err, t('errors.generic')), 'error');
      } finally {
        setUploading(false);
      }
    } else {
      files.forEach((file) => {
        if (!file.type.startsWith('image/')) {
          showToast(t('common.imageUpload.fileNotImage', { name: file.name }), 'error');
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          const dataUrl = ev.target?.result as string;
          if (multiple) {
            onChange([...value, dataUrl]);
          } else {
            onChange([dataUrl]);
          }
        };
        reader.readAsDataURL(file);
      });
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

  return (
    <div className="space-y-3">
      {label && <label className="block text-sm font-medium mb-2">{label}</label>}

      {/* Upload Mode Toggle - Improved Design */}
      <SegmentedControl
        options={uploadModeOptions}
        value={uploadMode}
        onChange={(value) => setUploadMode(value as 'url' | 'file')}
        size="sm"
      />

      {/* URL Input - Improved Design */}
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
            disabled={!urlInput.trim() || importing}
            isLoading={importing}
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

      {/* File Input - Improved Design */}
      {uploadMode === 'file' && (
        <div className="relative">
          {uploading && (
            <p className="text-xs text-blue-600 mb-2">{t('common.imageUpload.uploading')}</p>
          )}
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

      {/* Image Preview - Compact Horizontal Layout */}
      {value.length > 0 && (
        <div className="mt-1.5">
          {multiple ? (
            <div className="flex flex-wrap gap-1.5">
              {value.map((url, index) => (
                <div key={index} className="relative group">
                  <div className="w-24 h-24 bg-gray-100 rounded overflow-hidden border border-gray-200 flex-shrink-0">
                    <img
                      src={url}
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
                  src={value[0]}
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
