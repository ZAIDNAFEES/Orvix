/**
 * API Configuration & Fetch Wrapper for Cloud Run Backend
 * Handles cross-origin requests, session token header fallbacks, and base URL resolution.
 */

// Retrieve base URL from environment variable
// Example: https://orvix-youtube-backend-722424106597.asia-southeast1.run.app
const env = (import.meta as unknown as { env?: Record<string, string> }).env || {};
const RAW_API_BASE = (env.VITE_API_BASE_URL || env.VITE_BACKEND_URL || '').replace(/\/$/, '');

const SESSION_TOKEN_KEY = 'orvix_yt_session_token';

/**
 * Resolves full API URL given a endpoint path
 */
export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (!RAW_API_BASE) {
    return cleanPath;
  }
  return `${RAW_API_BASE}${cleanPath}`;
}

/**
 * Retrieves session token from localStorage fallback
 */
export function getStoredSessionToken(): string | null {
  try {
    return localStorage.getItem(SESSION_TOKEN_KEY);
  } catch (e) {
    return null;
  }
}

/**
 * Persists session token in localStorage fallback
 */
export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch (e) {
    // Ignore storage restrictions
  }
}

/**
 * Production-ready fetch wrapper for Cloud Run backend API calls
 */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const url = getApiUrl(path);
  const headers = new Headers(options.headers || {});

  // Attach session token header if present
  const token = getStoredSessionToken();
  if (token && !headers.has('X-Session-Token') && !headers.has('Authorization')) {
    headers.set('X-Session-Token', token);
  }

  const fetchOptions: RequestInit = {
    ...options,
    headers,
    credentials: 'include', // Guarantees cross-origin cookie delivery and reception
  };

  return fetch(url, fetchOptions);
}
