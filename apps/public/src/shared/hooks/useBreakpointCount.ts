'use client';

import { useEffect, useState } from 'react';

/**
 * Returns 2 | 3 | 4 based on viewport for single-row homepage sections.
 * xs (< 640px): 2, sm/md (640–1023px): 3, lg (1024px+): 4.
 * Matches Tailwind: sm 640, md 768, lg 1024.
 */
export function useBreakpointCount(): 2 | 3 | 4 {
  const [count, setCount] = useState<2 | 3 | 4>(() => {
    if (typeof window === 'undefined') return 4;
    if (window.innerWidth >= 1024) return 4;
    if (window.innerWidth >= 640) return 3;
    return 2;
  });

  useEffect(() => {
    const lg = window.matchMedia('(min-width: 1024px)');
    const sm = window.matchMedia('(min-width: 640px)');

    const update = () => {
      if (lg.matches) setCount(4);
      else if (sm.matches) setCount(3);
      else setCount(2);
    };

    update();
    lg.addEventListener('change', update);
    sm.addEventListener('change', update);
    return () => {
      lg.removeEventListener('change', update);
      sm.removeEventListener('change', update);
    };
  }, []);

  return count;
}
