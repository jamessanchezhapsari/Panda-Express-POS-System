/**
 * Authenticated fetch wrapper that adds Authorization header from localStorage.
 * Use this for all authenticated API requests to support cross-origin auth
 * on public suffix domains (like onrender.com) where cookies don't work.
 */
export async function authFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = localStorage.getItem("auth_token");
  
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    credentials: "include", // Keep for cookie fallback on same-origin
  });
}

/**
 * Get the current auth token from localStorage
 */
export function getAuthToken(): string | null {
  return localStorage.getItem("auth_token");
}

/**
 * Set the auth token in localStorage
 */
export function setAuthToken(token: string): void {
  localStorage.setItem("auth_token", token);
}

/**
 * Remove the auth token from localStorage
 */
export function clearAuthToken(): void {
  localStorage.removeItem("auth_token");
}
