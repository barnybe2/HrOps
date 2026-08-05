import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../interfaces/auth.interfaces';
import { AUTH_ERROR_CODE } from '../constants/auth.constants';

/**
 * Parameter decorator to extract the current authenticated user from the request.
 * Optionally extracts a specific property from the user object.
 *
 * @example
 * // Get full user object
 * @CurrentUser() user: AuthUser
 *
 * // Get specific property
 * @CurrentUser('userId') userId: string
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request.user as AuthUser | undefined;

    if (!user) {
      throw new UnauthorizedException({
        success: false,
        message: 'User not authenticated',
        error: { code: AUTH_ERROR_CODE.INVALID_TOKEN },
        timestamp: new Date().toISOString(),
      });
    }

    if (data) {
      return user[data];
    }

    return user;
  },
);
