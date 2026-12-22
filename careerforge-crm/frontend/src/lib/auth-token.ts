/**
 * Short-lived access token holder kept strictly in module memory.
 *
 * Security invariants:
 * - Never persisted to localStorage, sessionStorage, or cookies accessible to JS.
 * - Never stored inside Redux state (prevents leaking tokens into DevTools snapshots).
 * - Never logged to the console.
 * - Refresh tokens are handled exclusively via the backend's HttpOnly cookie.
 */

let inMemoryAccessToken: string | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function clearAccessToken(): void {
  inMemoryAccessToken = null;
}

export function hasAccessToken(): boolean {
  return inMemoryAccessToken !== null;
}
