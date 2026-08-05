import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AUTH_ERROR_CODE } from '../constants/auth.constants';

import type { JwtPayload, AuthUser } from '../interfaces/auth.interfaces';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    const secret =
      configService.get<string>('JWT_ACCESS_SECRET') ||
      configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error(
        'JWT_ACCESS_SECRET or JWT_SECRET must be defined in environment variables',
      );
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  validate(payload: JwtPayload): AuthUser {
    if (!payload.sub || !payload.username) {
      throw new UnauthorizedException({
        success: false,
        message: 'Invalid token payload',
        error: { code: AUTH_ERROR_CODE.INVALID_TOKEN },
        timestamp: new Date().toISOString(),
      });
    }

    return {
      userId: payload.sub,
      username: payload.username,
      role: payload.role || '',
      roleId: payload.role || '',
      employeeId: payload.employeeId || '',
      permissions: [],
    };
  }
}
