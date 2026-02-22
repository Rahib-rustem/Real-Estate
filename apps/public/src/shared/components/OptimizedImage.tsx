'use client';

import Image from 'next/image';
import { cn } from '@/design-system/utils';

/**
 * OptimizedImage - Uses Next.js Image for LCP optimization and SEO
 * Supports external URLs via unoptimized when needed.
 * Always provide meaningful alt text for accessibility and SEO.
 */
interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Use unoptimized for external/dynamic URLs not in next.config remotePatterns */
  unoptimized?: boolean;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none';
}

export function OptimizedImage({
  src,
  alt,
  width,
  height,
  fill = false,
  className,
  sizes,
  priority = false,
  unoptimized = true,
  objectFit = 'cover',
}: OptimizedImageProps) {
  const imgClassName = cn(
    objectFit === 'cover' && 'object-cover',
    objectFit === 'contain' && 'object-contain',
    objectFit === 'fill' && 'object-fill',
    objectFit === 'none' && 'object-none',
    className
  );

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={imgClassName}
        sizes={sizes ?? '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'}
        priority={priority}
        unoptimized={unoptimized}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width ?? 256}
      height={height ?? 256}
      className={imgClassName}
      sizes={sizes}
      priority={priority}
      unoptimized={unoptimized}
    />
  );
}
