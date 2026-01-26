import { BadRequestException } from '@nestjs/common';
import { MediaType } from '@apartments/shared';

/**
 * File validation helper for security
 * Validates file types, sizes, and content (magic bytes)
 */
export class FileValidationHelper {
  // Allowed MIME types per media type
  private static readonly ALLOWED_MIME_TYPES: Record<MediaType, string[]> = {
    [MediaType.IMAGE]: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    [MediaType.VIDEO]: ['video/mp4', 'video/webm'],
    [MediaType.FLOORPLAN]: ['image/jpeg', 'image/png', 'application/pdf'],
    [MediaType.DOCUMENT]: ['application/pdf'],
  };

  // File size limits in bytes (5MB for images, 50MB for videos, 10MB for documents)
  private static readonly MAX_FILE_SIZES: Record<MediaType, number> = {
    [MediaType.IMAGE]: 5 * 1024 * 1024, // 5MB
    [MediaType.VIDEO]: 50 * 1024 * 1024, // 50MB
    [MediaType.FLOORPLAN]: 10 * 1024 * 1024, // 10MB
    [MediaType.DOCUMENT]: 10 * 1024 * 1024, // 10MB
  };

  // Magic bytes (file signatures) for file type detection
  private static readonly MAGIC_BYTES: Record<string, number[][]> = {
    'image/jpeg': [[0xff, 0xd8, 0xff]],
    'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
    'image/gif': [[0x47, 0x49, 0x46, 0x38, 0x37, 0x61], [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]], // GIF87a or GIF89a
    'image/webp': [[0x52, 0x49, 0x46, 0x46]], // RIFF (WebP files start with RIFF, then have WEBP at offset 8)
    'video/mp4': [[0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70], [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70], [0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70]], // MP4 variants
    'video/webm': [[0x1a, 0x45, 0xdf, 0xa3]], // WebM
    'application/pdf': [[0x25, 0x50, 0x44, 0x46]], // %PDF
  };

  /**
   * Validate MIME type against allowed types for the media type
   */
  static validateMimeType(mimeType: string, mediaType: MediaType): void {
    const allowedTypes = this.ALLOWED_MIME_TYPES[mediaType];
    if (!allowedTypes.includes(mimeType)) {
      throw new BadRequestException({
        message: `Invalid MIME type for ${mediaType}. Allowed types: ${allowedTypes.join(', ')}`,
        messageAz: `${mediaType} üçün etibarsız fayl tipi. İcazə verilən tiplər: ${allowedTypes.join(', ')}`,
        field: 'mimeType',
      });
    }
  }

  /**
   * Validate file size against limits
   */
  static validateFileSize(fileSize: number, mediaType: MediaType): void {
    const maxSize = this.MAX_FILE_SIZES[mediaType];
    if (fileSize > maxSize) {
      const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(0);
      throw new BadRequestException({
        message: `File size exceeds maximum allowed size of ${maxSizeMB}MB for ${mediaType}`,
        messageAz: `Fayl ölçüsü ${mediaType} üçün icazə verilən maksimum ${maxSizeMB}MB-dan çoxdur`,
        field: 'file',
      });
    }
  }

  /**
   * Detect file type from magic bytes (first bytes of file)
   */
  static detectFileTypeFromMagicBytes(buffer: Buffer): string | null {
    if (buffer.length < 8) {
      return null;
    }

    // Special handling for WebP (RIFF header + WEBP at offset 8)
    if (buffer.length >= 12 && 
        buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
        buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) {
      return 'image/webp';
    }

    // Check each known file type
    for (const [mimeType, signatures] of Object.entries(this.MAGIC_BYTES)) {
      // Skip WebP in loop since we handled it above
      if (mimeType === 'image/webp') continue;
      
      for (const signature of signatures) {
        if (this.matchesSignature(buffer, signature)) {
          return mimeType;
        }
      }
    }

    return null;
  }

  /**
   * Check if buffer matches a signature
   */
  private static matchesSignature(buffer: Buffer, signature: number[]): boolean {
    if (buffer.length < signature.length) {
      return false;
    }

    for (let i = 0; i < signature.length; i++) {
      if (buffer[i] !== signature[i]) {
        return false;
      }
    }

    return true;
  }

  /**
   * Validate file content matches declared MIME type
   * This prevents MIME type spoofing attacks
   */
  static validateFileContent(buffer: Buffer, declaredMimeType: string): void {
    const detectedMimeType = this.detectFileTypeFromMagicBytes(buffer);

    if (!detectedMimeType) {
      throw new BadRequestException({
        message: 'Unable to detect file type from file content. File may be corrupted or invalid.',
        messageAz: 'Fayl tipi müəyyən edilə bilmədi. Fayl zədələnmiş və ya etibarsız ola bilər.',
        field: 'file',
      });
    }

    if (detectedMimeType !== declaredMimeType) {
      throw new BadRequestException({
        message: `File content does not match declared MIME type. Declared: ${declaredMimeType}, Detected: ${detectedMimeType}`,
        messageAz: `Fayl məzmunu elan edilmiş fayl tipi ilə uyğun gəlmir. Elan edilmiş: ${declaredMimeType}, Aşkar edilmiş: ${detectedMimeType}`,
        field: 'file',
      });
    }
  }

  /**
   * Get file extension from MIME type
   */
  static getFileExtension(mimeType: string): string {
    const extensions: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'application/pdf': '.pdf',
    };
    return extensions[mimeType] || '';
  }
}
