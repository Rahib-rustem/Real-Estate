'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface VIPSectionContextType {
  vipSectionListingIds: string[];
  setVipSectionListingIds: (ids: string[]) => void;
}

const VIPSectionContext = createContext<VIPSectionContextType | undefined>(undefined);

export function VIPSectionProvider({ children }: { children: ReactNode }) {
  const [vipSectionListingIds, setVipSectionListingIds] = useState<string[]>([]);

  return (
    <VIPSectionContext.Provider value={{ vipSectionListingIds, setVipSectionListingIds }}>
      {children}
    </VIPSectionContext.Provider>
  );
}

export function useVIPSectionContext() {
  const context = useContext(VIPSectionContext);
  // Return default values if context is not available (for backward compatibility)
  if (!context) {
    return { vipSectionListingIds: [], setVipSectionListingIds: () => {} };
  }
  return context;
}
