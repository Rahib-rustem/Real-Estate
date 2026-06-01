/**
 * Request-layer behavior for admin API calls (auth header, defaults).
 * Kept separate from RTK wiring so interceptors stay easy to audit.
 */
export function prepareAdminHeaders(headers: Headers): Headers {
  const token = localStorage.getItem('authToken');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}
