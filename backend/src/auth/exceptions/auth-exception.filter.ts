/**
 * Authentication Exception Filter
 * Handles all auth-related exceptions with structured responses
 */

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { AuthException } from './auth.exceptions';
import { AUTH_ERROR_CODE } from '../constants/auth.constants';

interface ErrorResponseBody {
  success: false;
  message: string;
  error: {
    code: string;
    details?: Record<string, unknown>;
  };
  timestamp: string;
  path: string;
}

@Catch()
export class AuthExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AuthExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string;
    let errorCode: string;
    let details: Record<string, unknown> | undefined;

    if (exception instanceof AuthException) {
      // Custom auth exception
      status = exception.getStatus();
      message = exception.message;
      errorCode = exception.errorCode;
      details = exception.details;

      this.logger.warn(`Auth error: ${errorCode} - ${message}`, {
        path: request.url,
        method: request.method,
        ip: request.ip,
        userId: (request.user as any)?.userId,
      });
    } else if (exception instanceof HttpException) {
      // Standard NestJS HttpException
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as Record<string, unknown>;
        message = (responseObj.message as string) || 'An error occurred';

        // Handle validation errors from class-validator
        if (Array.isArray(responseObj.message)) {
          message = responseObj.message.join('. ');
        }
      } else {
        message = 'An error occurred';
      }

      errorCode = this.mapStatusToErrorCode(status);

      this.logger.warn(`HTTP error: ${status} - ${message}`, {
        path: request.url,
        method: request.method,
      });
    } else if (exception instanceof Error) {
      // Unhandled errors
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'An unexpected error occurred';
      errorCode = AUTH_ERROR_CODE.INTERNAL_ERROR;

      this.logger.error(
        `Unhandled error: ${exception.message}`,
        exception.stack,
        {
          path: request.url,
          method: request.method,
        },
      );
    } else {
      // Unknown error type
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'An unexpected error occurred';
      errorCode = AUTH_ERROR_CODE.INTERNAL_ERROR;

      this.logger.error('Unknown error type', { exception });
    }

    const errorResponse: ErrorResponseBody = {
      success: false,
      message,
      error: {
        code: errorCode,
        ...(details && { details }),
      },
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).json(errorResponse);
  }

  private mapStatusToErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
        return AUTH_ERROR_CODE.INVALID_CREDENTIALS;
      case HttpStatus.FORBIDDEN:
        return AUTH_ERROR_CODE.PERMISSION_DENIED;
      case HttpStatus.TOO_MANY_REQUESTS:
        return AUTH_ERROR_CODE.RATE_LIMITED;
      case HttpStatus.NOT_FOUND:
        return AUTH_ERROR_CODE.USER_NOT_FOUND;
      default:
        return AUTH_ERROR_CODE.INTERNAL_ERROR;
    }
  }
}
