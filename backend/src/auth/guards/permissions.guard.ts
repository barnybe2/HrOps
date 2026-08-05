import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthService } from '../auth.service';
import { SUPER_ADMIN_ROLE } from '../constants/auth.constants';
import { PermissionDeniedException } from '../exceptions/auth.exceptions';
import { AuthUser } from '../interfaces/auth.interfaces';

@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Get required permissions from decorator
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // If no permissions required, allow access
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    // Get user from request
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthUser | undefined;

    if (!user) {
      this.logger.warn('No user found in request during permission check');
      throw new PermissionDeniedException(requiredPermissions);
    }

    // Super admin bypasses all permission checks
    const role = String(user.role ?? '').toUpperCase();
    if (role === SUPER_ADMIN_ROLE) {
      return true;
    }

    // Get permissions (from JWT or cache/DB)
    let permissions = user.permissions;

    if (!Array.isArray(permissions) || permissions.length === 0) {
      try {
        permissions = await this.authService.getUserPermissions(user.userId);
        // Attach to request for subsequent use
        user.permissions = permissions;
      } catch (error) {
        this.logger.error(
          `Failed to fetch permissions for user ${user.userId}`,
          error,
        );
        permissions = [];
      }
    }

    // Check if user has all required permissions
    const hasAllPermissions = requiredPermissions.every((p) =>
      permissions.includes(p),
    );

    if (!hasAllPermissions) {
      this.logger.warn(
        `Permission denied for user ${user.userId}. Required: ${requiredPermissions.join(', ')}`,
      );
      throw new PermissionDeniedException(requiredPermissions);
    }

    return true;
  }
}
