/**
 * ImageUploadControlled - Controlled component for URL + File image upload.
 * Used by admin panel. Value/onChange API, supports compact mode and reorder.
 */
import { useState, useRef, useEffect, useMemo } from "react";
import { cn } from "./cn.js";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "./SegmentedControl.js";

export type ImageItem = string | File;

function isFile(item: ImageItem): item is File {
  return item instanceof File;
}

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

const ERROR_PLACEHOLDER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="150"%3E%3Crect fill="%23e5e7eb" width="200" height="150"/%3E%3Ctext fill="%239ca3af" font-family="sans-serif" font-size="12" x="50%25" y="50%25" text-anchor="middle" dy=".3em"%3EXəta%3C/text%3E%3C/svg%3E';

const ERROR_PLACEHOLDER_SM =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect fill="%23ddd" width="96" height="96"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="48" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EXəta%3C/text%3E%3C/svg%3E';

export interface ImageUploadControlledLabels {
  url: string;
  file: string;
  add: string;
  change: string;
  remove: string;
  image: string;
  urlPlaceholder: string;
  maxImages: string;
  singleOnly: string;
  fileNotImage: string;
  count: string;
}

const DEFAULT_LABELS: ImageUploadControlledLabels = {
  url: "URL",
  file: "Fayl",
  add: "Əlavə et",
  change: "Dəyiş",
  remove: "Sil",
  image: "Şəkil",
  urlPlaceholder: "https://...",
  maxImages: "Maksimum {count} şəkil",
  singleOnly: "Yalnız bir şəkil",
  fileNotImage: '"{name}" şəkil deyil',
  count: "{count} / {max}",
};

export interface ImageUploadControlledProps {
  label?: string;
  value?: ImageItem[];
  onChange: (items: ImageItem[]) => void;
  multiple?: boolean;
  maxImages?: number;
  compact?: boolean;
  labels?: Partial<ImageUploadControlledLabels>;
  onToast?: (
    message: string,
    type: "success" | "error" | "warning" | "info",
  ) => void;
}

function formatLabel(
  template: string,
  params: Record<string, string | number>,
): string {
  return Object.entries(params).reduce(
    (s, [k, v]) =>
      s
        .replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), String(v))
        .replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
    template,
  );
}

export function ImageUploadControlled({
  label,
  value = [],
  onChange,
  multiple = true,
  maxImages = 20,
  compact = false,
  labels: labelsOverride,
  onToast,
}: ImageUploadControlledProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsOverride };
  const [urlInput, setUrlInput] = useState("");
  const [uploadMode, setUploadMode] = useState<"url" | "file">("url");
  const [showControls, setShowControls] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrls = usePreviewUrls(value);

  const isCompactSingle = compact && !multiple;
  const hasImage = value.length > 0;

  const toast = (msg: string, type: "warning" | "error" = "warning") => {
    onToast?.(msg, type);
  };

  const uploadModeOptions: SegmentedControlOption[] = [
    {
      value: "url",
      label: labels.url,
      icon: (
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
          />
        </svg>
      ),
    },
    {
      value: "file",
      label: labels.file,
      icon: (
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          />
        </svg>
      ),
    },
  ];

  const handleAddUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (multiple && value.length >= maxImages) {
      toast(formatLabel(labels.maxImages, { count: maxImages }));
      return;
    }
    if (multiple) {
      onChange([...value, url]);
    } else {
      onChange([url]);
      if (compact) setShowControls(false);
    }
    setUrlInput("");
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (!multiple && files.length > 1) {
      toast(labels.singleOnly);
      return;
    }
    if (value.length + files.length > maxImages) {
      toast(formatLabel(labels.maxImages, { count: maxImages }));
      return;
    }
    const filesToAdd = multiple ? files : [files[0]];
    const valid: File[] = [];
    for (const file of filesToAdd) {
      if (!file.type.startsWith("image/")) {
        toast(formatLabel(labels.fileNotImage, { name: file.name }), "error");
        continue;
      }
      valid.push(file);
    }
    if (valid.length > 0) {
      onChange(multiple ? [...value, ...valid] : valid);
      if (compact && !multiple) setShowControls(false);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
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

  const btn = (
    onClick: () => void,
    children: React.ReactNode,
    className = "",
  ) => (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        className,
      )}
    >
      {children}
    </button>
  );

  if (isCompactSingle) {
    return (
      <div className="space-y-2">
        {label && (
          <label className="block text-sm font-medium text-gray-700">
            {label}
          </label>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          {hasImage && (
            <div className="flex-shrink-0 relative group">
              <div className="w-full max-w-[200px] aspect-[4/3] bg-gray-50 rounded-xl border border-gray-200 overflow-hidden shadow-sm ring-1 ring-black/5">
                <img
                  src={previewUrls[0]}
                  alt={label || labels.image}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ERROR_PLACEHOLDER;
                  }}
                />
              </div>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all rounded-xl flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                {btn(
                  () => setShowControls(!showControls),
                  labels.change,
                  "bg-white text-gray-800 shadow-md hover:bg-gray-100",
                )}
                <button
                  type="button"
                  onClick={() => handleRemove(0)}
                  className="p-1.5 rounded-md bg-red-600 text-white hover:bg-red-700"
                  aria-label={labels.remove}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}
          {(!hasImage || showControls) && (
            <div className="flex-1 min-w-0 space-y-2 rounded-xl border border-gray-200 bg-gray-50/80 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  {hasImage ? labels.change : labels.add}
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
              <SegmentedControl
                options={uploadModeOptions}
                value={uploadMode}
                onChange={(v) => setUploadMode(v as "url" | "file")}
                size="sm"
              />
              {uploadMode === "url" && (
                <div className="box-border flex min-w-0 w-full max-w-full items-stretch gap-1.5 pr-2 sm:gap-2 sm:pr-3">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && (e.preventDefault(), handleAddUrl())
                    }
                    placeholder={labels.urlPlaceholder}
                    className="min-h-8 min-w-0 flex-1 basis-0 rounded-lg border border-gray-300 px-2 py-1.5 text-xs leading-tight focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:min-h-9 sm:px-2.5 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    disabled={!urlInput.trim()}
                    className="flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 sm:h-9 sm:w-9 sm:rounded-lg"
                  >
                    <svg
                      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </button>
                </div>
              )}
              {uploadMode === "file" && (
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) =>
                    e.key === "Enter" && fileInputRef.current?.click()
                  }
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border-2 border-dashed border-gray-300 bg-white cursor-pointer hover:bg-gray-50 hover:border-cyan-400 text-sm text-gray-600 transition-colors"
                >
                  <svg
                    className="w-4 h-4 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <span>{labels.file}</span>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      {label && (
        <label className="block text-sm font-medium mb-2 text-gray-700">
          {label}
        </label>
      )}
      <SegmentedControl
        options={uploadModeOptions}
        value={uploadMode}
        onChange={(v) => setUploadMode(v as "url" | "file")}
        size="sm"
      />

      {uploadMode === "url" && (
        <div className="box-border flex min-w-0 w-full max-w-full items-stretch gap-1.5 pr-2 sm:gap-2 sm:pr-3">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && (e.preventDefault(), handleAddUrl())
            }
            placeholder={labels.urlPlaceholder}
            className="min-h-9 min-w-0 flex-1 basis-0 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm leading-tight focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:px-3"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim()}
            className="flex h-8 w-8 shrink-0 items-center justify-center self-center rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 sm:h-9 sm:w-9 sm:rounded-lg"
            aria-label={labels.add}
          >
            <svg
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </button>
        </div>
      )}

      {uploadMode === "file" && (
        <div className="relative">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={multiple}
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer cursor-pointer border border-gray-300 rounded-lg"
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
                      alt={`${label || labels.image} ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          ERROR_PLACEHOLDER_SM;
                      }}
                    />
                  </div>
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-opacity rounded flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded bg-red-600 text-white hover:bg-red-700"
                      aria-label={labels.remove}
                    >
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                  {index === 0 && (
                    <div className="absolute -top-1 -right-1 bg-blue-600 text-white text-xs px-1 py-0.5 rounded-full text-[10px]">
                      1
                    </div>
                  )}
                  {index > 0 && multiple && (
                    <button
                      type="button"
                      onClick={() => handleReorder(index, index - 1)}
                      className="absolute -left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 rounded bg-blue-600 text-white hover:bg-blue-700"
                      aria-label="Move up"
                    >
                      <svg
                        className="w-2.5 h-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 15l7-7 7 7"
                        />
                      </svg>
                    </button>
                  )}
                  {index < value.length - 1 && multiple && (
                    <button
                      type="button"
                      onClick={() => handleReorder(index, index + 1)}
                      className="absolute -right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0.5 rounded bg-blue-600 text-white hover:bg-blue-700"
                      aria-label="Move down"
                    >
                      <svg
                        className="w-2.5 h-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="relative group inline-block">
              <div className="w-24 h-24 bg-gray-100 rounded overflow-hidden border border-gray-200">
                <img
                  src={previewUrls[0]}
                  alt={label || labels.image}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = ERROR_PLACEHOLDER_SM;
                  }}
                />
              </div>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-opacity rounded flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleRemove(0)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded bg-red-600 text-white hover:bg-red-700"
                  aria-label={labels.remove}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}
          {multiple && value.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {formatLabel(labels.count, {
                count: value.length,
                max: maxImages,
              })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
