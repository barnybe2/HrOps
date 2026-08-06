import {
  clearAuth,
  getAccessToken,
  getStoredUser,
  setUser as setStoredUser,
  initCrossTabLogout,
  logoutApi,
  getRoleSwitchState,
  setRoleSwitchState,
  getRolePermissions,
} from '@/lib/api';
import type { AuthUserData } from '@/lib/api';

let cachedUser: AuthUserData | null = null;
let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
let crossTabCleanup: (() => void) | null = null;

const CONFIG = {
  INACTIVITY_TIMEOUT_MS: 15 * 60 * 1000,
  DEBOUNCE_DELAY_MS: 1000,
} as const;

// Admin role definitions - these are EXACT matches, not substrings
const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SYSTEM_ADMIN', 'SYSADMIN'];

// IT Department codes (should match backend)
const IT_DEPARTMENT_CODES = ['IT', 'IT_DEPT', 'INFORMATION_TECHNOLOGY', 'ICT', 'TECH'];

// Default user role code for switching to user view
const DEFAULT_USER_ROLE_CODE = 'EMP';

let lastActivityTime = 0;

function handleActivity(): void {
  const now = Date.now();
  if (now - lastActivityTime < CONFIG.DEBOUNCE_DELAY_MS) return;
  lastActivityTime = now;
  resetInactivityTimer();
}

function resetInactivityTimer(): void {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(() => { void logout(); }, CONFIG.INACTIVITY_TIMEOUT_MS);
}

export function startInactivityTracker(): void {
  if (typeof window === 'undefined') return;
  if (!getAccessToken()) return;
  const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
  events.forEach((event) => { window.addEventListener(event, handleActivity, { passive: true }); });
  crossTabCleanup = initCrossTabLogout(() => { cachedUser = null; stopInactivityTracker(); window.location.href = '/'; });
  resetInactivityTimer();
}

export function stopInactivityTracker(): void {
  if (typeof window === 'undefined') return;
  if (inactivityTimer) { clearTimeout(inactivityTimer); inactivityTimer = null; }
  const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
  events.forEach((event) => { window.removeEventListener(event, handleActivity); });
  if (crossTabCleanup) { crossTabCleanup(); crossTabCleanup = null; }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return getAccessToken();
}

export function getUser(): AuthUserData | null {
  if (typeof window === 'undefined') return null;
  if (cachedUser) return cachedUser;
  const user = getStoredUser();
  if (!user) return null;

  // Apply role switch if active
  const switchState = getRoleSwitchState();
  if (switchState?.isActive) {
    user.originalRole = user.originalRole || user.role;
    user.originalRoleCode = user.originalRoleCode || user.roleCode;
    user.originalRoleName = user.originalRoleName || user.roleName;
    user.originalPermissions = user.originalPermissions || [...user.permissions];
    user.originalIsITDepartment = user.originalIsITDepartment ?? user.isITDepartment;
    user.role = switchState.switchedRole;
    user.roleCode = switchState.switchedRoleCode;
    user.roleName = switchState.switchedRoleName;
    user.permissions = switchState.switchedPermissions;
    user.isITDepartment = switchState.switchedIsITDepartment ?? false;
    user.isRoleSwitched = true;
  }

  cachedUser = user;
  return cachedUser;
}

export function getOriginalUser(): AuthUserData | null {
  if (typeof window === 'undefined') return null;
  return getStoredUser();
}

export function setUserCache(user: AuthUserData): void {
  cachedUser = user;
}

export function clearUserCache(): void {
  cachedUser = null;
}

// ===========================
// ROLE & DEPARTMENT CHECKS
// ===========================

/**
 * Check if user is an admin by their ORIGINAL role (not switched)
 * Uses EXACT matching to avoid false positives (e.g., HR_ADMIN should NOT match ADMIN)
 */
export function isAdmin(): boolean {
  const user = getStoredUser();
  if (!user) return false;
  const roleCode = (user.roleCode || user.role || '').toUpperCase().trim();
  // Use EXACT matching, not substring matching
  // This prevents HR_ADMIN from being detected as ADMIN
  return ADMIN_ROLES.some(r => roleCode === r.toUpperCase());
}

/**
 * Check if user is assigned to IT department
 * This checks the isITDepartment flag from the backend which verifies organization_node_roles
 * This is the ONLY way to get role switching access for non-admin users
 */
export function isITDepartmentUser(): boolean {
  const user = getStoredUser();
  if (!user) return false;
  
  // Primary check: the isITDepartment flag from backend
  // This is set based on organization_node_roles and organization_nodes in the database
  if (user.isITDepartment === true) return true;
  
  // Fallback: check organization node code (must be exact or prefix match)
  const orgCode = (user.organizationNodeCode || '').toUpperCase().trim();
  if (orgCode && IT_DEPARTMENT_CODES.some(code => {
    const upperCode = code.toUpperCase();
    // Check for exact match or if org code starts with IT department code
    return orgCode === upperCode || orgCode.startsWith(upperCode + '_') || orgCode.startsWith(upperCode + '-');
  })) {
    return true;
  }
  
  return false;
}

/**
 * Check if the user can switch roles
 * ONLY the following users can switch roles:
 * 1. Admin users (SUPER_ADMIN, ADMIN, SYSTEM_ADMIN, SYSADMIN) - exact match only
 * 2. IT department users (verified via isITDepartment flag from backend)
 * 
 * HR_ADMIN, regular employees, and other roles CANNOT switch unless assigned to IT department
 */
export function canSwitchRole(): boolean {
  const user = getStoredUser();
  if (!user) return false;
  
  // Must be either an admin (exact role match) OR an IT department user (from backend flag)
  return isAdmin() || isITDepartmentUser();
}

/**
 * Check if password verification is required for switching to admin role
 * - Admins don't need password (they already have admin access)
 * - IT department users MUST enter admin password to switch to admin
 */
export function requiresPasswordForAdminSwitch(): boolean {
  // If user is already an admin (exact match), no password needed
  if (isAdmin()) return false;
  
  // IT department users must verify admin password
  if (isITDepartmentUser()) return true;
  
  // Anyone else shouldn't be able to switch at all
  return true;
}

export function isRoleSwitched(): boolean {
  const switchState = getRoleSwitchState();
  return switchState?.isActive || false;
}

export function getOriginalRole(): string {
  const user = getStoredUser();
  return user?.roleCode || user?.role || '';
}

export function getCurrentRole(): string {
  const user = getUser();
  return user?.roleCode || user?.role || '';
}

/**
 * Switch to admin role using verified permissions from the API
 * For IT users: permissions come from verifyAdminPassword API response
 * For admins: permissions come from getRolePermissions API
 */
export function switchToAdminRole(
  permissions: string[],
  roleInfo: { code: string; name: string }
): AuthUserData | null {
  const user = getStoredUser();
  if (!user) return null;
  
  // Security check: only admins and IT department users can switch
  if (!isAdmin() && !isITDepartmentUser()) {
    console.error('Unauthorized role switch attempt');
    return null;
  }

  // Validate that permissions were provided
  if (!permissions || permissions.length === 0) {
    console.error('No permissions provided for admin switch');
    return null;
  }

  const switchState = {
    isActive: true,
    switchedRole: roleInfo.code,
    switchedRoleCode: roleInfo.code,
    switchedRoleName: `${roleInfo.name} (Switched)`,
    switchedPermissions: permissions,
    switchedIsITDepartment: true,
  };

  setRoleSwitchState(switchState);

  const switchedUser: AuthUserData = {
    ...user,
    originalRole: user.role,
    originalRoleCode: user.roleCode,
    originalRoleName: user.roleName,
    originalPermissions: [...user.permissions],
    originalIsITDepartment: user.isITDepartment,
    role: switchState.switchedRole,
    roleCode: switchState.switchedRoleCode,
    roleName: switchState.switchedRoleName,
    permissions: switchState.switchedPermissions,
    isITDepartment: switchState.switchedIsITDepartment,
    isRoleSwitched: true,
  };

  cachedUser = switchedUser;
  return switchedUser;
}

/**
 * Switch to user role using permissions fetched from the API
 * Permissions should be fetched from getRolePermissions API before calling this
 */
export function switchToUserRole(
  permissions: string[],
  roleInfo: { code: string; name: string }
): AuthUserData | null {
  const user = getStoredUser();
  if (!user) return null;

  // Security check: only admins and IT department users can switch
  if (!isAdmin() && !isITDepartmentUser()) {
    console.error('Unauthorized role switch attempt');
    return null;
  }

  const switchState = {
    isActive: true,
    switchedRole: roleInfo.code,
    switchedRoleCode: roleInfo.code,
    switchedRoleName: `${roleInfo.name} (Switched)`,
    switchedPermissions: permissions,
    switchedIsITDepartment: false,
  };

  setRoleSwitchState(switchState);

  const switchedUser: AuthUserData = {
    ...user,
    originalRole: user.role,
    originalRoleCode: user.roleCode,
    originalRoleName: user.roleName,
    originalPermissions: [...user.permissions],
    originalIsITDepartment: user.isITDepartment,
    role: switchState.switchedRole,
    roleCode: switchState.switchedRoleCode,
    roleName: switchState.switchedRoleName,
    permissions: switchState.switchedPermissions,
    isITDepartment: switchState.switchedIsITDepartment,
    isRoleSwitched: true,
  };

  cachedUser = switchedUser;
  return switchedUser;
}

/**
 * Fetch permissions for a specific role from the API
 */
export async function fetchRolePermissions(roleCode: string): Promise<{
  permissions: string[];
  role: { code: string; name: string } | null;
}> {
  try {
    const result = await getRolePermissions(roleCode);
    return result;
  } catch (error) {
    console.error(`Failed to fetch permissions for role ${roleCode}:`, error);
    return { permissions: [], role: null };
  }
}

/**
 * Get the default user role code for switching to user view
 */
export function getDefaultUserRoleCode(): string {
  return DEFAULT_USER_ROLE_CODE;
}

/**
 * Switch back to original role
 * No password required - returning to original state
 */
export function switchBackToOriginalRole(): AuthUserData | null {
  const user = getStoredUser();
  if (!user) return null;

  setRoleSwitchState(null);

  cachedUser = null;
  return getUser();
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
  const userRole = (user.role || '').toUpperCase();
  const userRoleCode = (user.roleCode || '').toUpperCase();
  const targetRole = role.toUpperCase();
  return userRole === targetRole || userRoleCode === targetRole;
}

export function hasAnyRole(roles: string[]): boolean {
  const user = getUser();
  if (!user) return false;
  const userRole = (user.role || '').toUpperCase();
  const userRoleCode = (user.roleCode || '').toUpperCase();
  return roles.some(r => {
    const target = r.toUpperCase();
    return userRole === target || userRoleCode === target;
  });
}

/**
 * Check if user has admin access
 * This is TRUE only for actual admin roles, NOT for IT department users
 * IT department users have separate permissions granted by the backend
 */
export function hasAdminAccess(): boolean {
  return isAdmin();
}

/**
 * Check if user can access admin features (either admin OR IT department)
 */
export function canAccessAdminFeatures(): boolean {
  return isAdmin() || isITDepartmentUser();
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export async function logout(): Promise<void> {
  stopInactivityTracker();
  cachedUser = null;
  setRoleSwitchState(null);
  try { await logoutApi(); } catch { clearAuth(); }
  window.location.replace('/');
}

export function forceLogout(): void {
  stopInactivityTracker();
  cachedUser = null;
  setRoleSwitchState(null);
  clearAuth();
  window.location.replace('/');
}

export function initAuth(): void {
  if (typeof window === 'undefined') return;
  if (isAuthenticated()) startInactivityTracker();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (!getToken()) forceLogout();
      else resetInactivityTimer();
    }
  });
}