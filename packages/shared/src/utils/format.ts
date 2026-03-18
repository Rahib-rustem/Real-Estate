/**
 * Formatting utilities - shared across public app, admin panel, and any consumer.
 * Standard Azerbaijani formats for dates and prices (AZN).
 */

/**
 * Format a date as DD.MM.YYYY HH:mm
 * Standard Azerbaijani date-time format used across the platform.
 */
export function formatDate(date: string | Date): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}.${month}.${year} ${hours}:${minutes}`;
}

/**
 * Format a date as DD.MM.YYYY (no time)
 */
export function formatDateOnly(date: string | Date): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

/** Default currency for Azerbaijan */
export const DEFAULT_CURRENCY = 'AZN';

/** Default currency symbol (Manat) */
export const CURRENCY_SYMBOL = '₼';

/**
 * Format a price in AZN (Azerbaijani Manat).
 * Uses locale-aware number formatting with 2 decimal places.
 *
 * @param value - Numeric price value
 * @param options - Optional: showSymbol (default true), decimals (default 2), locale
 */
export function formatPrice(
  value: number,
  options?: {
    showSymbol?: boolean;
    decimals?: number;
    locale?: string;
  },
): string {
  const { showSymbol = true, decimals = 2, locale = 'az-AZ' } = options ?? {};
  const formatted = Number(value).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return showSymbol ? `${formatted} ${CURRENCY_SYMBOL}` : formatted;
}
