/**
 * auth-tokens.ts
 *
 * Dedicated token storage utility for DiracAI Employee Management System.
 * Ensures strict separation between Admin and Employee tokens, and handles
 * safe removal of legacy shared tokens.
 */

export const ADMIN_ACCESS_KEY = "admin_access_token";
export const ADMIN_REFRESH_KEY = "admin_refresh_token";
export const ADMIN_USER_KEY = "admin_user";

export const EMPLOYEE_ACCESS_KEY = "employee_access_token";
export const EMPLOYEE_REFRESH_KEY = "employee_refresh_token";
export const EMPLOYEE_USER_KEY = "employee_user";

export const LEGACY_AUTH_KEYS = [
  "access",
  "access_token",
  "refresh",
  "refresh_token",
  "token",
];

/**
 * Remove legacy shared tokens from localStorage so they can never be silently
 * used as a stale fallback by either panel.
 */
export function cleanLegacyAuthData(): void {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_AUTH_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
}

// ─── ADMIN TOKENS ─────────────────────────────────────────────────────────────

export function getAdminAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_ACCESS_KEY) || null;
}

export function getAdminRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_REFRESH_KEY) || null;
}

export function setAdminTokens(access: string, refresh?: string | null): void {
  if (typeof window === "undefined") return;
  cleanLegacyAuthData();
  localStorage.setItem(ADMIN_ACCESS_KEY, access);
  if (refresh) {
    localStorage.setItem(ADMIN_REFRESH_KEY, refresh);
  }
}

export function clearAdminTokens(): void {
  if (typeof window === "undefined") return;
  cleanLegacyAuthData();
  try {
    localStorage.removeItem(ADMIN_ACCESS_KEY);
    localStorage.removeItem(ADMIN_REFRESH_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  } catch {}
}

// ─── EMPLOYEE TOKENS ──────────────────────────────────────────────────────────

export function getEmployeeAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(EMPLOYEE_ACCESS_KEY) || null;
}

export function getEmployeeRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(EMPLOYEE_REFRESH_KEY) || null;
}

export function setEmployeeTokens(access: string, refresh?: string | null): void {
  if (typeof window === "undefined") return;
  cleanLegacyAuthData();
  localStorage.setItem(EMPLOYEE_ACCESS_KEY, access);
  if (refresh) {
    localStorage.setItem(EMPLOYEE_REFRESH_KEY, refresh);
  }
}

export function clearEmployeeTokens(): void {
  if (typeof window === "undefined") return;
  cleanLegacyAuthData();
  try {
    localStorage.removeItem(EMPLOYEE_ACCESS_KEY);
    localStorage.removeItem(EMPLOYEE_REFRESH_KEY);
    localStorage.removeItem(EMPLOYEE_USER_KEY);
  } catch {}
}

// ─── SCOPE RESOLUTION ─────────────────────────────────────────────────────────

export type AuthScope = "admin" | "employee" | "unknown";

export function getPanelScope(explicitScope?: string): AuthScope {
  if (explicitScope === "admin" || explicitScope === "employee") {
    return explicitScope;
  }
  if (typeof window === "undefined") return "unknown";
  const path = window.location.pathname || "";
  if (path.startsWith("/admin") || path.startsWith("/admin1") || path.startsWith("/admin2")) {
    return "admin";
  }
  if (path.startsWith("/employee") || path.startsWith("/hr/")) {
    return "employee";
  }
  return "unknown";
}

