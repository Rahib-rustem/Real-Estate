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

  const responseMessage = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
  if (typeof responseMessage === 'string' && responseMessage.trim()) {
    return responseMessage;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}
