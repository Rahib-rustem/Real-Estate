import { SetMetadata } from '@nestjs/common';

export const SANITIZE_KEY = 'sanitize';
export const Sanitize = (options?: { type?: 'html' | 'text' | 'listing' | 'name' | 'address' }) =>
  SetMetadata(SANITIZE_KEY, options || { type: 'text' });
