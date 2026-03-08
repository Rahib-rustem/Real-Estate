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

  // RTK Query / fetchBaseQuery error
  const rtkMessage = (error as { data?: { message?: unknown } })?.data?.message;
  if (typeof rtkMessage === 'string' && rtkMessage.trim()) {
    return rtkMessage;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}
