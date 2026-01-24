/**
 * Utility function to merge class names, similar to clsx
 * Handles strings, arrays, objects, and undefined/null values
 */
export function cn(...classes: (string | undefined | null | false | Record<string, boolean>)[]): string {
  return classes
    .filter(Boolean)
    .map((cls) => {
      if (typeof cls === 'string') return cls;
      if (Array.isArray(cls)) return cn(...cls);
      if (typeof cls === 'object' && cls !== null) {
        return Object.entries(cls as Record<string, boolean>)
          .filter(([_, condition]) => condition)
          .map(([key]) => key)
          .join(' ');
      }
      return '';
    })
    .filter(Boolean)
    .join(' ');
}
