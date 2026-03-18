/**
 * Simple className merger for conditional classes.
 * Filters falsy values and joins with spaces.
 */
export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
