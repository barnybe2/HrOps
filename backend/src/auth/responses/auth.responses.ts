/**
 * Authentication Response DTOs
 * Standardized response formats for all auth endpoints
 */

// =========================
// BASE RESPONSE
// =========================
export class BaseResponse<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;

  constructor(success: boolean, message: string, data?: T) {
    this.success = success;
    this.message = message;
    if (data !== undefined) {
      this.data = data;
    }
    this.timestamp = new Date().toISOString();
  }

  static success<T>(message: string, data?: T): BaseResponse<T> {
    return new BaseResponse(true, message, data);
  }

  static error(message: string): BaseResponse {
    return new BaseResponse(false, message);
  }
}

// =========================
// USER RESPONSE DATA
// =========================
export interface UserResponseData {
  id: string;
  username: string;
  role: string;
  roleName: string;
  permissions: string[];
  organizationNodeCode?: string;
  organizationNodeName?: string;
  isITDepartment?: boolean;
}

// =========================
// LOGIN RESPONSE
// =========================
export interface LoginResponseData {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  expiresIn: number;
  mustChangePassword: boolean;
  user: UserResponseData;
}

export class LoginResponse extends BaseResponse<LoginResponseData> {
  constructor(data: LoginResponseData) {
    super(true, 'Login successful', data);
  }
}

// =========================
// REFRESH TOKEN RESPONSE
// =========================
export interface RefreshTokenResponseData {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class RefreshTokenResponse extends BaseResponse<RefreshTokenResponseData> {
  constructor(data: RefreshTokenResponseData) {
    super(true, 'Token refreshed successfully', data);
  }
}

// =========================
// LOGOUT RESPONSE
// =========================
export class LogoutResponse extends BaseResponse {
  constructor(allDevices: boolean = false) {
    super(
      true,
      allDevices
        ? 'Logged out from all devices successfully'
        : 'Logged out successfully',
    );
  }
}

// =========================
// PASSWORD CHANGE RESPONSE
// =========================
export class PasswordChangeResponse extends BaseResponse {
  constructor() {
    super(true, 'Password changed successfully');
  }
}

// =========================
// PERMISSIONS RESPONSE
// =========================
export interface PermissionsResponseData {
  permissions: string[];
}

export class PermissionsResponse extends BaseResponse<PermissionsResponseData> {
  constructor(permissions: string[]) {
    super(true, 'Permissions retrieved successfully', { permissions });
  }
}

// =========================
// SESSIONS RESPONSE
// =========================
export interface SessionData {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  rememberMe: boolean;
  isCurrent?: boolean;
}

export interface SessionsResponseData {
  sessions: SessionData[];
  total: number;
}

export class SessionsResponse extends BaseResponse<SessionsResponseData> {
  constructor(sessions: SessionData[], currentSessionId?: string) {
    const sessionsWithCurrent = sessions.map((s) => ({
      ...s,
      isCurrent: currentSessionId ? s.id === currentSessionId : false,
    }));

    super(true, 'Sessions retrieved successfully', {
      sessions: sessionsWithCurrent,
      total: sessions.length,
    });
  }
}

// =========================
// SESSION REVOKE RESPONSE
// =========================
export class SessionRevokeResponse extends BaseResponse {
  constructor() {
    super(true, 'Session revoked successfully');
  }
}

// =========================
// ERROR RESPONSE
// =========================
export interface ErrorResponseData {
  code: string;
  details?: Record<string, unknown>;
}

export class ErrorResponse extends BaseResponse<ErrorResponseData> {
  statusCode: number;

  constructor(
    statusCode: number,
    message: string,
    code: string,
    details?: Record<string, unknown>,
  ) {
    super(false, message, { code, details });
    this.statusCode = statusCode;
  }
}
