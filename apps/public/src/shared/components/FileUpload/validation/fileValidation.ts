/**
 * File Validation Utilities
 * 
 * Validates image files for upload with comprehensive checks
 */

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export interface FileValidationOptions {
  maxSize?: number; // in bytes
  minSize?: number; // in bytes
  allowedTypes?: string[]; // MIME types
  maxFiles?: number;
  minFiles?: number;
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;
}

const DEFAULT_OPTIONS: Required<FileValidationOptions> = {
  maxSize: 10 * 1024 * 1024, // 10MB
  minSize: 0,
  allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
  maxFiles: 30,
  minFiles: 1,
  maxWidth: 4096,
  maxHeight: 4096,
  minWidth: 100,
  minHeight: 100,
};

/**
 * Validates a single file
 */
export async function validateFile(
  file: File,
  options: FileValidationOptions = {}
): Promise<FileValidationResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Check file type
  if (opts.allowedTypes.length > 0) {
    const isAllowed = opts.allowedTypes.some((type) => {
      if (type.endsWith('/*')) {
        return file.type.startsWith(type.slice(0, -1));
      }
      return file.type === type;
    });

    if (!isAllowed) {
      return {
        valid: false,
        error: `Fayl formatı dəstəklənmir. İcazə verilən formatlar: ${opts.allowedTypes.join(', ')}`,
      };
    }
  }

  // Check file size
  if (file.size > opts.maxSize) {
    return {
      valid: false,
      error: `Fayl çox böyükdür. Maksimum ölçü: ${(opts.maxSize / 1024 / 1024).toFixed(1)}MB`,
    };
  }

  if (file.size < opts.minSize) {
    return {
      valid: false,
      error: `Fayl çox kiçikdir. Minimum ölçü: ${(opts.minSize / 1024).toFixed(1)}KB`,
    };
  }

  // Validate image dimensions if needed
  if (opts.maxWidth || opts.maxHeight || opts.minWidth || opts.minHeight) {
    try {
      const dimensions = await getImageDimensions(file);
      
      if (opts.maxWidth && dimensions.width > opts.maxWidth) {
        return {
          valid: false,
          error: `Şəkil eni çox böyükdür. Maksimum en: ${opts.maxWidth}px`,
        };
      }

      if (opts.maxHeight && dimensions.height > opts.maxHeight) {
        return {
          valid: false,
          error: `Şəkil hündürlüyü çox böyükdür. Maksimum hündürlük: ${opts.maxHeight}px`,
        };
      }

      if (opts.minWidth && dimensions.width < opts.minWidth) {
        return {
          valid: false,
          error: `Şəkil eni çox kiçikdir. Minimum en: ${opts.minWidth}px`,
        };
      }

      if (opts.minHeight && dimensions.height < opts.minHeight) {
        return {
          valid: false,
          error: `Şəkil hündürlüyü çox kiçikdir. Minimum hündürlük: ${opts.minHeight}px`,
        };
      }
    } catch (error) {
      return {
        valid: false,
        error: 'Şəkil ölçülərini yoxlamaq mümkün olmadı',
      };
    }
  }

  return { valid: true };
}

/**
 * Validates multiple files
 */
export async function validateFiles(
  files: File[],
  options: FileValidationOptions = {},
  skipMinFilesCheck: boolean = false
): Promise<FileValidationResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Check file count
  if (files.length > opts.maxFiles) {
    return {
      valid: false,
      error: `Çox sayda fayl seçildi. Maksimum: ${opts.maxFiles} fayl`,
    };
  }

  // Only check minFiles if not skipping (for form submission validation)
  if (!skipMinFilesCheck && files.length < opts.minFiles) {
    return {
      valid: false,
      error: `Kifayət qədər fayl seçilməyib. Minimum: ${opts.minFiles} fayl`,
    };
  }

  // Validate each file
  for (const file of files) {
    const result = await validateFile(file, options);
    if (!result.valid) {
      return {
        valid: false,
        error: `${file.name}: ${result.error}`,
      };
    }
  }

  return { valid: true };
}

/**
 * Gets image dimensions from a file
 */
export function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * Checks if file is an image
 */
export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

/**
 * Formats file size to human-readable string
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
