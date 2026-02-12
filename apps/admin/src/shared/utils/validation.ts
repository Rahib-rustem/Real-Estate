/**
 * Form validation helpers
 */

/**
 * Validates Azerbaijan mobile format: +994 XX XXX XX XX, 0501234567, 501234567, etc.
 * Accepts 9 digits (501234567), 10 with leading 0 (0501234567), or 12 with 994 (994501234567)
 */
export function isValidMobile(value: string): boolean {
  if (!value?.trim()) return false;
  const digits = value.replace(/\D/g, '');
  if (digits.length === 9) return /^[5-9]/.test(digits); // 50, 51, 55, 70, 77, 99, 10
  if (digits.length === 10) return digits.startsWith('0') && /^0[5-9]/.test(digits);
  if (digits.length === 12) return digits.startsWith('994') && /^994[5-9]/.test(digits);
  return false;
}

export function isValidUrl(value: string): boolean {
  if (!value?.trim()) return true; // empty is ok for optional fields
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Password: min 8 chars, at least 1 uppercase, 1 lowercase, 1 number */
export function isValidPassword(value: string): boolean {
  if (!value || value.length < 8) return false;
  if (!/[A-Z]/.test(value)) return false;
  if (!/[a-z]/.test(value)) return false;
  if (!/[0-9]/.test(value)) return false;
  return true;
}
