/**
 * Upload Methods
 * 
 * Handles file upload to S3 and media completion
 */

import { generateUploadUrl, uploadFileToS3, completeMediaUpload } from '@/shared/libs/api';
import { MediaType, CompleteMediaUploadDto } from '@/lib/apartments-shared';

export interface UploadProgress {
  fileId: string;
  progress: number; // 0-100
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
}

export interface UploadResult {
  fileId: string;
  mediaId: string;
  success: boolean;
  error?: string;
}

/**
 * Uploads a single file to S3
 */
export async function uploadFile(
  file: File,
  listingId: string,
  onProgress?: (progress: number) => void
): Promise<UploadResult> {
  const fileId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  try {
    // Step 1: Generate upload URL
    const uploadData = await generateUploadUrl(
      listingId,
      MediaType.IMAGE,
      file.type
    );

    // Step 2: Upload to S3 with progress tracking
    await uploadFileToS3WithProgress(
      uploadData.uploadUrl,
      file,
      onProgress
    );

    // Step 3: Complete upload
    const completeDto: CompleteMediaUploadDto = {
      listingId,
      mediaId: uploadData.id,
      isPrimary: false, // Will be set by parent component based on order
    };

    await completeMediaUpload(completeDto);

    return {
      fileId,
      mediaId: uploadData.id,
      success: true,
    };
  } catch (error: any) {
    const errorMessage = error.response?.data?.messageAz || 
                         error.response?.data?.message || 
                         'Şəkil yüklənərkən xəta baş verdi';
    
    return {
      fileId,
      mediaId: '',
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Uploads file to S3 with progress tracking
 */
function uploadFileToS3WithProgress(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        const progress = Math.round((e.loaded / e.total) * 100);
        onProgress(progress);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload aborted'));
    });

    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.send(file);
  });
}

/**
 * Uploads multiple files sequentially
 */
export async function uploadFiles(
  files: File[],
  listingId: string,
  onFileProgress?: (fileIndex: number, progress: number) => void,
  onFileComplete?: (fileIndex: number, result: UploadResult) => void
): Promise<UploadResult[]> {
  const results: UploadResult[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    
    const result = await uploadFile(
      file,
      listingId,
      (progress) => {
        onFileProgress?.(i, progress);
      }
    );

    results.push(result);
    onFileComplete?.(i, result);
  }

  return results;
}
