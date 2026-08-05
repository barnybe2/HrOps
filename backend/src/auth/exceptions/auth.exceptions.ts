/**
 * Custom Authentication Exceptions
 * Provides structured error handling with error codes
 */

import {
  HttpException,
  HttpStatus,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { AUTH_ERROR_CODE, AuthErrorCode } from '../constants/auth.constants';

// =========================
// BASE AUTH EXCEPTION
// =========================
export class AuthException extends HttpException {
  public readonly errorCode: AuthErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode: HttpStatus,
    errorCode: AuthErrorCode,
    details?: Record<string, unknown>,
  ) {
    super(
      {
        success: false,
        message,
        error: {
          code: errorCode,
          details,
        },
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
    this.errorCode = errorCode;
    this.details = details;
  }
}

// =========================
// AUTHENTICATION EXCEPTIONS
// =========================
export class InvalidCredentialsException extends AuthException {
  constructor(remainingAttempts?: number) {
    const message =
      remainingAttempts !== undefined && remainingAttempts > 0
        ? `Invalid credentials. ${remainingAttempts} attempt(s) remaining before account lock.`
        : 'Invalid username or password';

    super(
      message,
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.INVALID_CREDENTIALS,
      {
        remainingAttempts,
      },
    );
  }
}

export class AccountLockedException extends AuthException {
  constructor(remainingMinutes: number) {
    super(
      `Account temporarily locked. Please try again in ${remainingMinutes} minute(s).`,
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.ACCOUNT_LOCKED,
      { remainingMinutes },
    );
  }
}

export class AccountInactiveException extends AuthException {
  constructor() {
    super(
      'Invalid username or password',
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.ACCOUNT_INACTIVE,
    );
  }
}

export class RoleInactiveException extends AuthException {
  constructor() {
    super(
      'Invalid username or password',
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.ROLE_INACTIVE,
    );
  }
}

export class PasswordExpiredException extends AuthException {
  constructor() {
    super(
      'Your password has expired. Please contact your administrator to reset it.',
      HttpStatus.FORBIDDEN,
      AUTH_ERROR_CODE.PASSWORD_EXPIRED,
    );
  }
}

export class EmailNotVerifiedException extends AuthException {
  constructor() {
    super(
      'Please verify your email address before logging in.',
      HttpStatus.FORBIDDEN,
      AUTH_ERROR_CODE.EMAIL_NOT_VERIFIED,
    );
  }
}

export class RateLimitedException extends AuthException {
  constructor(action: string = 'requests') {
    super(
      `Too many ${action}. Please try again later.`,
      HttpStatus.TOO_MANY_REQUESTS,
      AUTH_ERROR_CODE.RATE_LIMITED,
    );
  }
}

// =========================
// TOKEN EXCEPTIONS
// =========================
export class InvalidTokenException extends AuthException {
  constructor(message: string = 'Invalid or expired token') {
    super(message, HttpStatus.UNAUTHORIZED, AUTH_ERROR_CODE.INVALID_TOKEN);
  }
}

export class TokenExpiredException extends AuthException {
  constructor() {
    super(
      'Token has expired',
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.TOKEN_EXPIRED,
    );
  }
}

export class InvalidTokenTypeException extends AuthException {
  constructor() {
    super(
      'Invalid token type',
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.INVALID_TOKEN_TYPE,
    );
  }
}

// =========================
// PASSWORD EXCEPTIONS
// =========================
export class InvalidCurrentPasswordException extends AuthException {
  constructor() {
    super(
      'Current password is incorrect',
      HttpStatus.UNAUTHORIZED,
      AUTH_ERROR_CODE.INVALID_CURRENT_PASSWORD,
    );
  }
}

export class PasswordMismatchException extends AuthException {
  constructor() {
    super(
      'New password and confirm password do not match',
      HttpStatus.BAD_REQUEST,
      AUTH_ERROR_CODE.PASSWORD_MISMATCH,
    );
  }
}

export class PasswordSameAsCurrentException extends AuthException {
  constructor() {
    super(
      'New password must be different from your current password',
      HttpStatus.BAD_REQUEST,
      AUTH_ERROR_CODE.PASSWORD_SAME_AS_CURRENT,
    );
  }
}

export class PasswordReusedException extends AuthException {
  constructor(historyCount: number) {
    super(
      `New password cannot be one of your last ${historyCount} passwords`,
      HttpStatus.BAD_REQUEST,
      AUTH_ERROR_CODE.PASSWORD_REUSED,
      { historyCount },
    );
  }
}

export class WeakPasswordException extends AuthException {
  constructor(errors: string[]) {
    super(
      errors.join('. '),
      HttpStatus.BAD_REQUEST,
      AUTH_ERROR_CODE.PASSWORD_WEAK,
      { errors },
    );
  }
}

// =========================
// SESSION EXCEPTIONS
// =========================
export class SessionNotFoundException extends AuthException {
  constructor() {
    super(
      'Session not found or already revoked',
      HttpStatus.NOT_FOUND,
      AUTH_ERROR_CODE.SESSION_NOT_FOUND,
    );
  }
}

// =========================
// USER EXCEPTIONS
// =========================
export class UserNotFoundException extends AuthException {
  constructor() {
    super(
      'User not found',
      HttpStatus.NOT_FOUND,
      AUTH_ERROR_CODE.USER_NOT_FOUND,
    );
  }
}

export class PermissionDeniedException extends AuthException {
  constructor(requiredPermissions?: string[]) {
    super(
      'You do not have permission to perform this action',
      HttpStatus.FORBIDDEN,
      AUTH_ERROR_CODE.PERMISSION_DENIED,
      { requiredPermissions },
    );
  }
}
