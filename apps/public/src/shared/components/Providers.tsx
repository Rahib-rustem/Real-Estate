'use client';

import { ReactNode } from 'react';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ToastProvider } from '@/shared/contexts/ToastContext';

/**
 * Client-side providers wrapper
 * This component must be a client component ('use client') because it uses
 * client-side hooks (useState, useEffect, localStorage) from I18nProvider and ToastProvider.
 * 
 * In Next.js 13+ app directory, server components (like layout.tsx) cannot directly
 * use client components that depend on browser APIs. This wrapper solves that.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <I18nProvider>
      <ToastProvider>
        {children}
      </ToastProvider>
    </I18nProvider>
  );
}
