import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AUTH_ERROR_CODE } from '../constants/auth.constants';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Check if route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  handleRequest<TUser = any>(
    err: any,
    user: TUser,
    info: any,
    context: ExecutionContext,
    status?: any,
  ): TUser {
    if (err || !user) {
      let message = 'Authentication required';
      let errorCode: string = AUTH_ERROR_CODE.INVALID_TOKEN;

      if (info?.name === 'TokenExpiredError') {
        message = 'Token has expired';
        errorCode = AUTH_ERROR_CODE.TOKEN_EXPIRED;
      } else if (info?.name === 'JsonWebTokenError') {
        message = 'Invalid token';
        errorCode = AUTH_ERROR_CODE.INVALID_TOKEN;
      } else if (info?.message) {
        message = info.message;
      }

      throw new UnauthorizedException({
        success: false,
        message,
        error: { code: errorCode },
        timestamp: new Date().toISOString(),
      });
    }

    return user;
  }
}
