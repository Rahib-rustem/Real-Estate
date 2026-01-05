/**
 * Formats Azerbaijani phone numbers to standard format: +994(operator)XXX-XX-XX
 * Accepts: +994708346669, 994708346669, 0708346669, 708346669
 * Operators: 70, 77, 99, 50, 51, 55
 */

const OPERATORS = ['70', '77', '99', '50', '51', '55'];

export function formatPhoneNumber(input: string): string {
  // Remove all non-digit characters except +
  let cleaned = input.replace(/[^\d+]/g, '');
  
  // Remove leading + if present for processing
  const hasPlus = cleaned.startsWith('+');
  if (hasPlus) {
    cleaned = cleaned.substring(1);
  }
  
  // If starts with 994, remove it (country code)
  if (cleaned.startsWith('994')) {
    cleaned = cleaned.substring(3);
  }
  
  // If starts with 0, remove it
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Check if it starts with a valid operator code
  const operator = OPERATORS.find(op => cleaned.startsWith(op));
  if (!operator) {
    // If no valid operator, return as is (will be validated by schema)
    return hasPlus ? `+${cleaned}` : cleaned;
  }
  
  // Extract the number part (after operator)
  const numberPart = cleaned.substring(operator.length);
  
  // Format: +994(operator)XXX-XX-XX (stored as +994708346669, displayed with dashes)
  if (numberPart.length === 7) {
    // Return in format +994708346669 (no dashes in stored value)
    return `+994${operator}${numberPart}`;
  }
  
  // If not exactly 7 digits after operator, return without formatting
  return `+994${operator}${numberPart}`;
}

export function normalizePhoneNumber(input: string): string {
  // Remove all formatting (spaces, dashes, etc.)
  let cleaned = input.replace(/[\s-]/g, '');
  
  // Remove leading + if present
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }
  
  // If starts with 994, keep it
  if (cleaned.startsWith('994')) {
    return cleaned;
  }
  
  // If starts with 0, remove it and add 994
  if (cleaned.startsWith('0')) {
    return `994${cleaned.substring(1)}`;
  }
  
  // If starts with operator code, add 994
  const operator = OPERATORS.find(op => cleaned.startsWith(op));
  if (operator) {
    return `994${cleaned}`;
  }
  
  return cleaned;
}

export function validatePhoneFormat(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  
  // Should be 12 digits: 994 + operator (2) + number (7)
  if (normalized.length !== 12) {
    return false;
  }
  
  // Should start with 994
  if (!normalized.startsWith('994')) {
    return false;
  }
  
  // Check operator code
  const operator = normalized.substring(3, 5);
  if (!OPERATORS.includes(operator)) {
    return false;
  }
  
  // Check remaining 7 digits are all numbers
  const numberPart = normalized.substring(5);
  return /^\d{7}$/.test(numberPart);
}

