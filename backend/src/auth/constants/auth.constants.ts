/**
 * Authentication Constants
 * Centralized configuration for all auth-related magic numbers and strings
 */

// =========================
// RATE LIMITING
// =========================
export const RATE_LIMIT = {
  LOGIN: {
    MAX_ATTEMPTS: 20,
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  },
  REFRESH: {
    MAX_ATTEMPTS: 10,
    WINDOW_MS: 60 * 1000, // 1 minute
  },
  CHANGE_PASSWORD: {
    MAX_ATTEMPTS: 5,
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  },
} as const;

// =========================
// ACCOUNT SECURITY
// =========================
export const ACCOUNT_SECURITY = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOCK_DURATION_MS: 15 * 60 * 1000, // 15 minutes
  PASSWORD_HISTORY_COUNT: 5,
  MAX_ACTIVE_SESSIONS: 5,
  PASSWORD_EXPIRY_DAYS: 90,
} as const;

// =========================
// TOKEN CONFIGURATION
// =========================
export const TOKEN_CONFIG = {
  // Access token (short-lived)
  ACCESS_TOKEN_EXPIRY: '15m',
  
  // Default refresh token (7 days)
  REFRESH_TOKEN_EXPIRY: '7d',
  REFRESH_TOKEN_EXPIRY_MS: 7 * 24 * 60 * 60 * 1000,
  
  // Remember Me refresh token (30 days)
  REMEMBER_ME_EXPIRY: '30d',
  REMEMBER_ME_EXPIRY_MS: 30 * 24 * 60 * 60 * 1000,
} as const;

// =========================
// CACHE CONFIGURATION
// =========================
export const CACHE_CONFIG = {
  PERMISSION_TTL_MS: 5 * 60 * 1000, // 5 minutes
  RATE_LIMIT_PREFIX: 'rate:',
  PERMISSION_PREFIX: 'perm:',
} as const;

// =========================
// PASSWORD CONFIGURATION
// =========================
export const PASSWORD_CONFIG = {
  BCRYPT_ROUNDS: 12,
  MIN_LENGTH: 8,
  MAX_LENGTH: 64,
  PATTERN: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/,
  PATTERN_MESSAGE:
    'Password must include uppercase, lowercase, number, and special character',
} as const;

// =========================
// LOGIN STATUS
// =========================
export const LOGIN_STATUS = {
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
} as const;

// =========================
// FAILURE REASONS
// =========================
export const FAILURE_REASON = {
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_INACTIVE: 'USER_INACTIVE',
  ROLE_NOT_ASSIGNED: 'ROLE_NOT_ASSIGNED',
  ROLE_INACTIVE: 'ROLE_INACTIVE',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  PASSWORD_EXPIRED: 'PASSWORD_EXPIRED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  INVALID_CURRENT_PASSWORD: 'INVALID_CURRENT_PASSWORD_ON_CHANGE',
  PASSWORD_CHANGE_SUCCESS: 'PASSWORD_CHANGE_SUCCESS',
} as const;

// =========================
// REVOCATION REASONS
// =========================
export const REVOCATION_REASON = {
  MAX_SESSIONS_EXCEEDED: 'MAX_SESSIONS_EXCEEDED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  USER_LOGOUT: 'USER_LOGOUT',
  LOGOUT_ALL_DEVICES: 'LOGOUT_ALL_DEVICES',
  TOKEN_ROTATED: 'ROTATED',
  TOKEN_EXPIRED: 'EXPIRED',
  POTENTIAL_REUSE: 'POTENTIAL_TOKEN_REUSE',
  USER_REVOKED: 'USER_REVOKED',
} as const;

// =========================
// ERROR CODES
// =========================
export const AUTH_ERROR_CODE = {
  // Authentication errors (1000-1099)
  INVALID_CREDENTIALS: 'AUTH_1001',
  ACCOUNT_LOCKED: 'AUTH_1002',
  ACCOUNT_INACTIVE: 'AUTH_1003',
  ROLE_INACTIVE: 'AUTH_1004',
  PASSWORD_EXPIRED: 'AUTH_1005',
  EMAIL_NOT_VERIFIED: 'AUTH_1006',
  RATE_LIMITED: 'AUTH_1007',

  // Token errors (1100-1199)
  INVALID_TOKEN: 'AUTH_1101',
  TOKEN_EXPIRED: 'AUTH_1102',
  INVALID_TOKEN_TYPE: 'AUTH_1103',
  TOKEN_REVOKED: 'AUTH_1104',

  // Password errors (1200-1299)
  INVALID_CURRENT_PASSWORD: 'AUTH_1201',
  PASSWORD_MISMATCH: 'AUTH_1202',
  PASSWORD_SAME_AS_CURRENT: 'AUTH_1203',
  PASSWORD_REUSED: 'AUTH_1204',
  PASSWORD_WEAK: 'AUTH_1205',

  // Session errors (1300-1399)
  SESSION_NOT_FOUND: 'AUTH_1301',
  SESSION_ALREADY_REVOKED: 'AUTH_1302',

  // General errors (1900-1999)
  USER_NOT_FOUND: 'AUTH_1901',
  PERMISSION_DENIED: 'AUTH_1902',
  INTERNAL_ERROR: 'AUTH_1999',
} as const;

// =========================
// SUCCESS MESSAGES
// =========================
export const SUCCESS_MESSAGE = {
  LOGIN: 'Login successful',
  LOGOUT: 'Logged out successfully',
  LOGOUT_ALL: 'Logged out from all devices successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  SESSION_REVOKED: 'Session revoked successfully',
  TOKEN_REFRESHED: 'Token refreshed successfully',
} as const;

// =========================
// SUPER ADMIN ROLE CODE
// =========================
export const SUPER_ADMIN_ROLE = 'SUPER_ADMIN';

// =========================
// TYPE EXPORTS
// =========================
export type LoginStatus = (typeof LOGIN_STATUS)[keyof typeof LOGIN_STATUS];
export type FailureReason = (typeof FAILURE_REASON)[keyof typeof FAILURE_REASON];
export type RevocationReason = (typeof REVOCATION_REASON)[keyof typeof REVOCATION_REASON];
export type AuthErrorCode = (typeof AUTH_ERROR_CODE)[keyof typeof AUTH_ERROR_CODE];