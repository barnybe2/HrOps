import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import type { CookieAttributes } from 'js-cookie';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
});

export interface AuthUserData {
  id: string;
  username: string;
  role: string;
  roleCode: string;
  roleName: string;
  permissions: string[];
  organizationNodeCode?: string;
  organizationNodeName?: string;
  isITDepartment?: boolean;
  // Role switching fields
  originalRole?: string;
  originalRoleCode?: string;
  originalRoleName?: string;
  originalPermissions?: string[];
  originalIsITDepartment?: boolean;
  isRoleSwitched?: boolean;
}

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: string | null) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) { prom.reject(error); } else { prom.resolve(token); }
  });
  failedQueue = [];
};

const TOKEN_KEYS = {
  ACCESS_COOKIE: 'accessToken',
  AUTH_FLAG_COOKIE: '__auth',
  ROLE_COOKIE: 'userRole',
  REFRESH: '__rt',
  USER: '__user',
  SESSION_ID: '__sid',
  REMEMBER_ME: '__rm',
  ROLE_SWITCH: '__role_switch',
} as const;

const STORAGE_EVENT_KEY = 'auth_logout';
const DEFAULT_COOKIE_EXPIRY = 1;
const REMEMBER_ME_COOKIE_EXPIRY = 30;

function getCookieOptions(rememberMe: boolean = false): CookieAttributes {
  return {
    expires: rememberMe ? REMEMBER_ME_COOKIE_EXPIRY : DEFAULT_COOKIE_EXPIRY,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  };
}

export function setTokens(accessToken: string, refreshToken: string, rememberMe: boolean = false, sessionId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cookieOptions = getCookieOptions(rememberMe);
    Cookies.set(TOKEN_KEYS.ACCESS_COOKIE, accessToken, cookieOptions);
    Cookies.set(TOKEN_KEYS.AUTH_FLAG_COOKIE, '1', cookieOptions);
    if (rememberMe) { Cookies.set(TOKEN_KEYS.REMEMBER_ME, '1', cookieOptions); } else { Cookies.remove(TOKEN_KEYS.REMEMBER_ME, { path: '/' }); }
    sessionStorage.setItem(TOKEN_KEYS.REFRESH, refreshToken);
    if (sessionId) { sessionStorage.setItem(TOKEN_KEYS.SESSION_ID, sessionId); }
  } catch (e) { console.error('Failed to store tokens:', e); }
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try { return Cookies.get(TOKEN_KEYS.ACCESS_COOKIE) || null; } catch { return null; }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try { return sessionStorage.getItem(TOKEN_KEYS.REFRESH); } catch { return null; }
}

export function getSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  try { return sessionStorage.getItem(TOKEN_KEYS.SESSION_ID); } catch { return null; }
}

export function isRememberMeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try { return Cookies.get(TOKEN_KEYS.REMEMBER_ME) === '1'; } catch { return false; }
}

export function setUser(user: AuthUserData | object): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(TOKEN_KEYS.USER, JSON.stringify(user));
    const typedUser = user as Partial<AuthUserData>;
    const role = typedUser.role || typedUser.roleCode;
    if (role) { const rememberMe = isRememberMeEnabled(); Cookies.set(TOKEN_KEYS.ROLE_COOKIE, role, getCookieOptions(rememberMe)); }
  } catch (e) { console.error('Failed to store user:', e); }
}

export function getStoredUser(): AuthUserData | null {
  if (typeof window === 'undefined') return null;
  try { const user = sessionStorage.getItem(TOKEN_KEYS.USER); if (!user) return null; return JSON.parse(user); } catch { return null; }
}

export function setRoleSwitchState(state: { isActive: boolean; switchedRole: string; switchedRoleCode: string; switchedRoleName: string; switchedPermissions: string[]; switchedIsITDepartment?: boolean; } | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (state) { sessionStorage.setItem(TOKEN_KEYS.ROLE_SWITCH, JSON.stringify(state)); }
    else { sessionStorage.removeItem(TOKEN_KEYS.ROLE_SWITCH); }
  } catch (e) { console.error('Failed to store role switch state:', e); }
}

export function getRoleSwitchState(): { isActive: boolean; switchedRole: string; switchedRoleCode: string; switchedRoleName: string; switchedPermissions: string[]; switchedIsITDepartment?: boolean; } | null {
  if (typeof window === 'undefined') return null;
  try { const state = sessionStorage.getItem(TOKEN_KEYS.ROLE_SWITCH); if (!state) return null; return JSON.parse(state); } catch { return null; }
}

export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    Cookies.remove(TOKEN_KEYS.ACCESS_COOKIE, { path: '/' });
    Cookies.remove(TOKEN_KEYS.AUTH_FLAG_COOKIE, { path: '/' });
    Cookies.remove(TOKEN_KEYS.ROLE_COOKIE, { path: '/' });
    Cookies.remove(TOKEN_KEYS.REMEMBER_ME, { path: '/' });
    sessionStorage.removeItem(TOKEN_KEYS.REFRESH);
    sessionStorage.removeItem(TOKEN_KEYS.USER);
    sessionStorage.removeItem(TOKEN_KEYS.SESSION_ID);
    sessionStorage.removeItem(TOKEN_KEYS.ROLE_SWITCH);
    localStorage.setItem(STORAGE_EVENT_KEY, Date.now().toString());
    localStorage.removeItem(STORAGE_EVENT_KEY);
  } catch (e) { console.error('Failed to clear auth:', e); }
}

export function isAuthenticated(): boolean { return !!getAccessToken(); }

export function initCrossTabLogout(onLogout: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === STORAGE_EVENT_KEY) {
      try {
        Cookies.remove(TOKEN_KEYS.ACCESS_COOKIE, { path: '/' });
        Cookies.remove(TOKEN_KEYS.AUTH_FLAG_COOKIE, { path: '/' });
        Cookies.remove(TOKEN_KEYS.ROLE_COOKIE, { path: '/' });
        Cookies.remove(TOKEN_KEYS.REMEMBER_ME, { path: '/' });
        sessionStorage.removeItem(TOKEN_KEYS.REFRESH);
        sessionStorage.removeItem(TOKEN_KEYS.USER);
        sessionStorage.removeItem(TOKEN_KEYS.SESSION_ID);
        sessionStorage.removeItem(TOKEN_KEYS.ROLE_SWITCH);
      } catch { }
      onLogout();
    }
  };
  window.addEventListener('storage', handleStorageChange);
  return () => { window.removeEventListener('storage', handleStorageChange); };
}

function isTokenExpired(token: string): boolean {
  try { const parts = token.split('.'); if (parts.length !== 3) return true; const payload = JSON.parse(atob(parts[1])); if (!payload.exp) return false; return Date.now() >= payload.exp * 1000 - 30000; } catch { return true; }
}

export async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) { clearAuth(); return null; }
  if (isRefreshing) { return new Promise((resolve, reject) => { failedQueue.push({ resolve, reject }); }); }
  isRefreshing = true;
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
    const tokenData = response.data.data ?? response.data;
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = tokenData;
    if (!newAccessToken || !newRefreshToken) throw new Error('Invalid refresh response');
    const rememberMe = isRememberMeEnabled();
    setTokens(newAccessToken, newRefreshToken, rememberMe);
    processQueue(null, newAccessToken);
    return newAccessToken;
  } catch (error) { processQueue(error, null); clearAuth(); return null; }
  finally { isRefreshing = false; }
}

async function ensureValidToken(): Promise<string | null> {
  const accessToken = getAccessToken();
  if (!accessToken) return null;
  if (!isTokenExpired(accessToken)) return accessToken;
  return refreshAccessToken();
}

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (typeof window === 'undefined') return config;
    const isAuthRoute = config.url?.includes('/auth/login') || config.url?.includes('/auth/refresh');
    if (isAuthRoute) return config;
    const token = await ensureValidToken();
    if (token) { config.headers = config.headers ?? {}; config.headers.Authorization = `Bearer ${token}`; }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (!originalRequest) return Promise.reject(error);
    const isAuthRoute = originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/refresh') || originalRequest.url?.includes('/auth/change-password');
    if (isAuthRoute) return Promise.reject(error);
    if (typeof window !== 'undefined' && error?.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (!newToken) { window.location.href = '/'; return Promise.reject(error); }
      if (originalRequest.headers) originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    }
    return Promise.reject(error);
  },
);

export async function logoutApi(): Promise<void> {
  const refreshToken = getRefreshToken();
  try { await api.post('/auth/logout', { refreshToken }); } catch { }
  clearAuth();
}

export async function logoutAllDevicesApi(): Promise<void> {
  try { await api.post('/auth/logout-all'); } catch { }
  clearAuth();
}

// =========================
// ROLE SWITCH API CALLS
// =========================
export async function verifyAdminPassword(password: string): Promise<{ success: boolean; permissions: string[]; role: { code: string; name: string } }> {
  const response = await api.post('/auth/verify-admin-password', { password });
  return response.data;
}

export async function getRolePermissions(roleCode: string): Promise<{ permissions: string[]; role: { code: string; name: string } | null }> {
  const response = await api.get(`/auth/role-permissions/${roleCode}`);
  return response.data;
}