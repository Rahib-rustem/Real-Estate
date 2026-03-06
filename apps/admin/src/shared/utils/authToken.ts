export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  // Try authToken first (most common)
  const authToken = localStorage.getItem('authToken');
  if (authToken) return authToken;

  // Try auth object
  const authStr = localStorage.getItem('auth');
  if (authStr) {
    try {
      const auth = JSON.parse(authStr);
      const token = auth.accessToken || auth.token;
      if (token) return token;
    } catch {
      // Ignore parse errors
    }
  }

  // Try user object
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      const user = JSON.parse(userStr);
      const token = user.token || user.accessToken || user.access_token;
      if (token) return token;
    } catch {
      // Ignore parse errors
    }
  }

  return null;
}
