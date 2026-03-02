/**
 * Error handling types - for typed error handling instead of `any`.
 */
/** Known API error structure from exception filters */
export interface ApiErrorShape {
  statusCode: number;
  message: string | string[];
  error?: string;
  timestamp?: string;
  path?: string;
}

/** Type guard for Error-like objects */
export function isErrorLike(value: unknown): value is Error {
  return (
    value instanceof Error || (typeof value === 'object' && value !== null && 'message' in value)
  );
}

/** Safely get error message from unknown */
export function getErrorMessage(err: unknown): string {
  if (isErrorLike(err)) return err.message;
  if (typeof err === 'string') return err;
  return 'Unknown error';
}

/** Check if error has HTTP status (NestJS HttpException) */
export function hasErrorStatus(err: unknown): err is { status: number; message?: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
  );
}
