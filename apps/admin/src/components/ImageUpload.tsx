import { useState, useRef } from 'react';

interface ImageUploadProps {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  multiple?: boolean;
  maxImages?: number;
}

export function ImageUpload({ label, value = [], onChange, multiple = true, maxImages = 20 }: ImageUploadProps) {
  const [urlInput, setUrlInput] = useState('');
  const [uploadMode, setUploadMode] = useState<'url' | 'file'>('url');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddUrl = () => {
    if (urlInput.trim() && !value.includes(urlInput.trim())) {
      if (multiple) {
        if (value.length >= maxImages) {
          alert(`Maksimum ${maxImages} şəkil əlavə edə bilərsiniz`);
          return;
        }
        onChange([...value, urlInput.trim()]);
      } else {
        onChange([urlInput.trim()]);
      }
      setUrlInput('');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (!multiple && files.length > 1) {
      alert('Yalnız bir şəkil seçə bilərsiniz');
      return;
    }

    if (value.length + files.length > maxImages) {
      alert(`Maksimum ${maxImages} şəkil əlavə edə bilərsiniz`);
      return;
    }

    // Convert files to data URLs for preview
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        alert(`${file.name} şəkil faylı deyil`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (multiple) {
          onChange([...value, dataUrl]);
        } else {
          onChange([dataUrl]);
        }
      };
      reader.readAsDataURL(file);
    });

    // Reset input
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
      <div className="inline-flex rounded-lg border border-gray-300 p-1 bg-gray-50">
        <button
          type="button"
          onClick={() => setUploadMode('url')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            uploadMode === 'url'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-gray-700 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            URL
          </div>
        </button>
        <button
          type="button"
          onClick={() => setUploadMode('file')}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            uploadMode === 'file'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-gray-700 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            Fayl
          </div>
        </button>
      </div>

      {/* URL Input - Improved Design */}
      {uploadMode === 'url' && (
        <div className="flex gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddUrl())}
            placeholder="Şəkil URL-ini daxil edin"
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            disabled={!urlInput.trim()}
            className="w-10 h-10 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center flex-shrink-0"
            title="Əlavə et"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      )}

      {/* File Input - Improved Design */}
      {uploadMode === 'file' && (
        <div className="relative">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple={multiple}
            onChange={handleFileSelect}
            className="block w-full text-sm text-gray-700 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer cursor-pointer border border-gray-300 rounded-lg bg-white"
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
                      alt={`${label || 'Image'} ${index + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect fill="%23ddd" width="96" height="96"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="48" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EXəta%3C/text%3E%3C/svg%3E';
                      }}
                    />
                  </div>
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-opacity rounded flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      className="opacity-0 group-hover:opacity-100 bg-red-600 text-white p-1 rounded hover:bg-red-700 transition-opacity"
                      title="Sil"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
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
                      className="absolute -left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 bg-blue-600 text-white p-0.5 rounded hover:bg-blue-700 transition-opacity"
                      title="Yuxarı"
                    >
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                  )}
                  {index < value.length - 1 && multiple && (
                    <button
                      type="button"
                      onClick={() => handleReorder(index, index + 1)}
                      className="absolute -right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 bg-blue-600 text-white p-0.5 rounded hover:bg-blue-700 transition-opacity"
                      title="Aşağı"
                    >
                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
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
                  src={value[0]}
                  alt={label || 'Image'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect fill="%23ddd" width="96" height="96"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="10" dy="48" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3EXəta%3C/text%3E%3C/svg%3E';
                  }}
                />
              </div>
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-60 transition-opacity rounded flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleRemove(0)}
                  className="opacity-0 group-hover:opacity-100 bg-red-600 text-white p-1.5 rounded hover:bg-red-700 transition-opacity"
                  title="Sil"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          )}
          {multiple && value.length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              {value.length} / {maxImages} şəkil
            </p>
          )}
        </div>
      )}
    </div>
  );
}

