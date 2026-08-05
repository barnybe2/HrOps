import {
  clearAuth,
  getAccessToken,
  getStoredUser,
  initCrossTabLogout,
  logoutApi,
} from '@/lib/api';
import type { AuthUserData } from '@/lib/api';

let cachedUser: AuthUserData | null = null;
let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
let crossTabCleanup: (() => void) | null = null;

const CONFIG = {
  INACTIVITY_TIMEOUT_MS: 15 * 60 * 1000,
  DEBOUNCE_DELAY_MS: 1000,
} as const;

let lastActivityTime = 0;

function handleActivity(): void {
  const now = Date.now();

  if (now - lastActivityTime < CONFIG.DEBOUNCE_DELAY_MS) {
    return;
  }

  lastActivityTime = now;
  resetInactivityTimer();
}

function resetInactivityTimer(): void {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }

  inactivityTimer = setTimeout(() => {
    void logout();
  }, CONFIG.INACTIVITY_TIMEOUT_MS);
}

export function startInactivityTracker(): void {
  if (typeof window === 'undefined') return;
  if (!getAccessToken()) return;

  const events = [
    'mousedown',
    'mousemove',
    'keydown',
    'scroll',
    'touchstart',
    'click',
  ];

  events.forEach((event) => {
    window.addEventListener(event, handleActivity, { passive: true });
  });

  crossTabCleanup = initCrossTabLogout(() => {
    cachedUser = null;
    stopInactivityTracker();
    window.location.href = '/';
  });

  resetInactivityTimer();
}

export function stopInactivityTracker(): void {
  if (typeof window === 'undefined') return;

  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }

  const events = [
    'mousedown',
    'mousemove',
    'keydown',
    'scroll',
    'touchstart',
    'click',
  ];

  events.forEach((event) => {
    window.removeEventListener(event, handleActivity);
  });

  if (crossTabCleanup) {
    crossTabCleanup();
    crossTabCleanup = null;
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return getAccessToken();
}

export function getUser(): AuthUserData | null {
  if (typeof window === 'undefined') {
    return null;
  }

  if (cachedUser) return cachedUser;

  const user = getStoredUser();

  if (!user) {
    return null;
  }

  cachedUser = user;
  return cachedUser;
}

export function setUserCache(user: AuthUserData): void {
  cachedUser = user;
}

export function clearUserCache(): void {
  cachedUser = null;
}

export function hasPermission(permission: string): boolean {
  const user = getUser();
  if (!user || !user.permissions) return false;
  return user.permissions.includes(permission);
}

export function hasAnyPermission(permissions: string[]): boolean {
  const user = getUser();
  if (!user || !user.permissions) return false;
  return permissions.some((p) => user.permissions.includes(p));
}

export function hasAllPermissions(permissions: string[]): boolean {
  const user = getUser();
  if (!user || !user.permissions) return false;
  return permissions.every((p) => user.permissions.includes(p));
}

export function hasRole(role: string): boolean {
  const user = getUser();
  if (!user) return false;
  return user.role === role || user.roleCode === role;
}

export function hasAnyRole(roles: string[]): boolean {
  const user = getUser();
  if (!user) return false;
  return roles.includes(user.role) || roles.includes(user.roleCode);
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export async function logout(): Promise<void> {
  stopInactivityTracker();
  cachedUser = null;

  try {
    await logoutApi();
  } catch {
    clearAuth();
  }

  window.location.replace('/');
}

export function forceLogout(): void {
  stopInactivityTracker();
  cachedUser = null;
  clearAuth();
  window.location.replace('/');
}

export function initAuth(): void {
  if (typeof window === 'undefined') return;

  if (isAuthenticated()) {
    startInactivityTracker();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (!getToken()) {
        forceLogout();
      } else {
        resetInactivityTimer();
      }
    }
  });
}