/**
 * @fileoverview Authenticated fetch wrapper and token management utilities.
 * Handles JWT tokens in localStorage for cross-origin authentication.
 * @module utils/authFetch
 */

/**
 * Authenticated fetch wrapper that automatically adds Authorization header.
 * Use this for all authenticated API requests to support cross-origin auth
 * on public suffix domains (like onrender.com) where cookies don't work.
 *
 * @async
 * @param {string} url - The URL to fetch.
 * @param {RequestInit} [options={}] - Standard fetch options.
 * @returns {Promise<Response>} The fetch response.
 *
 * @example
 * const response = await authFetch('/api/protected-endpoint', {
 *   method: 'POST',
 *   body: JSON.stringify(data),
 * });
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
 * Retrieves the current authentication token from localStorage.
 *
 * @returns {string | null} The JWT token or null if not set.
 */
export function getAuthToken(): string | null {
  return localStorage.getItem("auth_token");
}

/**
 * Stores the authentication token in localStorage.
 *
 * @param {string} token - The JWT token to store.
 */
export function setAuthToken(token: string): void {
  localStorage.setItem("auth_token", token);
}

/**
 * Removes the authentication token from localStorage.
 * Call this during logout to clear the session.
 */
export function clearAuthToken(): void {
  localStorage.removeItem("auth_token");
}
