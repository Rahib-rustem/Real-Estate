/**
 * API error parsing utilities - shared across public app, admin panel, and any consumer.
 * Handles Axios, RTK Query, and generic Error shapes.
 */

export function getApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!error) return fallbackMessage;

  const errorCode = (error as { code?: string })?.code;
  const errorName = (error as { name?: string })?.name;
  const errorMessage = (error as { message?: string })?.message;
  const normalizedMessage = typeof errorMessage === 'string' ? errorMessage.toLowerCase() : '';
  if (
    errorCode === 'ERR_CANCELED' ||
    errorName === 'CanceledError' ||
    errorName === 'AbortError' ||
    normalizedMessage === 'canceled' ||
    normalizedMessage.includes('cancel') ||
    normalizedMessage.includes('abort')
  ) {
    return '';
  }

  // Axios-style error
  const axiosMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  if (typeof axiosMessage === 'string' && axiosMessage.trim()) {
    return axiosMessage;
  }
  if (Array.isArray(axiosMessage) && axiosMessage.length > 0) {
    return axiosMessage.join(', ');
  }

  // RTK Query / fetchBaseQuery error
  const rtkMessage = (error as { data?: { message?: unknown } })?.data?.message;
  if (typeof rtkMessage === 'string' && rtkMessage.trim()) {
    return rtkMessage;
  }
  if (Array.isArray(rtkMessage) && rtkMessage.length > 0) {
    return rtkMessage.join(', ');
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}

/**
 * Extract raw message array from an API error (RTK Query or Axios shape).
 */
function extractMessages(error: unknown): string[] {
  if (!error) return [];
  const messages: string[] = [];

  const axiosMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  const rtkMessage = (error as { data?: { message?: unknown } })?.data?.message;

  const raw = axiosMessage ?? rtkMessage;
  if (Array.isArray(raw)) {
    for (const m of raw) {
      if (typeof m === 'string') messages.push(m);
    }
  } else if (typeof raw === 'string') {
    messages.push(raw);
  }
  return messages;
}

/**
 * Parse NestJS class-validator error messages into field-to-error mappings.
 * Handles messages like "price must not be less than 0", "address.district should not exist",
 * "each value in nested property address must be..."
 */
export function parseFieldErrors(error: unknown): Record<string, string> {
  const messages = extractMessages(error);
  if (messages.length === 0) return {};

  const result: Record<string, string> = {};

  for (const msg of messages) {
    // "each value in nested property fieldName ..." → fieldName
    const nestedMatch = msg.match(/^each value in (?:nested )?property (\S+)/);
    if (nestedMatch) {
      const field = nestedMatch[1];
      if (!result[field]) result[field] = msg;
      continue;
    }

    // NestJS nested validation: "address.property district should not exist" → address.district
    const nestedPropMatch = msg.match(/^(\w+)\.property (\w+)\s+(.+)$/);
    if (nestedPropMatch) {
      const field = `${nestedPropMatch[1]}.${nestedPropMatch[2]}`;
      if (!result[field]) result[field] = nestedPropMatch[3];
      continue;
    }

    // "property fieldName should not exist" → fieldName
    const propMatch = msg.match(/^property (\S+)/);
    if (propMatch) {
      const field = propMatch[1];
      if (!result[field]) result[field] = msg;
      continue;
    }

    // General: first word (possibly dotted like "address.district") is the field name
    const parts = msg.match(/^(\S+)\s+(.+)$/);
    if (parts) {
      const field = parts[1];
      // Skip if the first word doesn't look like a field name
      if (/^[a-zA-Z_]/.test(field)) {
        if (!result[field]) result[field] = parts[2];
      }
    }
  }

  return result;
}

/**
 * Translate a raw class-validator message into a user-friendly localized string.
 * Uses i18n translation function to produce proper messages.
 *
 * @param rawMessage - The raw English error message from class-validator
 * @param t - i18n translation function (key => localized string)
 * @returns A user-friendly translated error message
 */
export function humanizeValidationMessage(
  rawMessage: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  const msg = rawMessage.trim();

  // "should not exist" — field not allowed
  if (msg === 'should not exist' || msg.includes('should not exist')) {
    return t('errors.fieldNotAllowed');
  }

  // "must be one of the following values: ..." — invalid enum
  const enumMatch = msg.match(/must be one of the following values:\s*(.*)/);
  if (enumMatch) {
    const values = enumMatch[1].trim();
    if (values) {
      return t('errors.mustBeOneOf', { values });
    }
    return t('errors.invalidValue');
  }

  // "must not be less than X"
  const minMatch = msg.match(/must not be less than (\S+)/);
  if (minMatch) {
    return t('errors.minValue', { min: minMatch[1] });
  }

  // "must not be greater than X"
  const maxMatch = msg.match(/must not be greater than (\S+)/);
  if (maxMatch) {
    return t('errors.maxValue', { max: maxMatch[1] });
  }

  // "must be a string"
  if (msg.includes('must be a string')) {
    return t('errors.mustBeString');
  }

  // "must be a number"
  if (msg.includes('must be a number')) {
    return t('errors.mustBeNumber');
  }

  // "must be an email"
  if (msg.includes('must be an email')) {
    return t('errors.invalidEmail');
  }

  // "must be a boolean"
  if (msg.includes('must be a boolean')) {
    return t('errors.invalidValue');
  }

  // "should not be empty" / "must be not empty"
  if (msg.includes('should not be empty') || msg.includes('must not be empty')) {
    return t('errors.required');
  }

  // "must be longer than or equal to X characters"
  const minLenMatch = msg.match(/must be longer than or equal to (\d+)/);
  if (minLenMatch) {
    return t('errors.minLength', { min: minLenMatch[1] });
  }

  // "must be shorter than or equal to X characters"
  const maxLenMatch = msg.match(/must be shorter than or equal to (\d+)/);
  if (maxLenMatch) {
    return t('errors.maxLength', { max: maxLenMatch[1] });
  }

  // "must be an integer number"
  if (msg.includes('must be an integer')) {
    return t('errors.mustBeInteger');
  }

  // "must be a positive number"
  if (msg.includes('must be a positive number')) {
    return t('errors.mustBePositive');
  }

  // "must be a valid phone number" or similar phone validation
  if (msg.includes('phone')) {
    return t('errors.invalidPhone');
  }

  // "must be a URL" or "must be an URL"
  if (msg.includes('must be a URL') || msg.includes('must be an URL')) {
    return t('errors.invalidUrl');
  }

  // "is not allowed" — property not allowed
  if (msg.includes('is not allowed')) {
    return t('errors.fieldNotAllowed');
  }

  // Fallback: return a generic validation error
  return t('errors.invalidValue');
}
