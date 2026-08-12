import {
  Body,
  Controller,
  Post,
  Patch,
  Get,
  Delete,
  Param,
  Query,
  Req,
  Headers,
  UseGuards,
  UseFilters,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import express from 'express';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { ActivationTokenService } from './services/activation-token.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AuthExceptionFilter } from './exceptions/auth-exception.filter';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';

import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LogoutDto } from './dto/logout.dto';
import {
  ValidateTokenDto,
  ActivateAccountDto,
  ResendActivationDto,
} from './dto/activation.dto';

import type { AuthUser } from './interfaces/auth.interfaces';

import {
  BaseResponse,
  LoginResponse,
  RefreshTokenResponse,
  LogoutResponse,
  PasswordChangeResponse,
  PermissionsResponse,
  SessionsResponse,
  SessionRevokeResponse,
} from './responses/auth.responses';

function extractIp(
  req: express.Request,
  xForwardedFor?: string,
  xRealIp?: string,
): string {
  let ipAddress: string;

  if (xForwardedFor) {
    ipAddress = xForwardedFor.split(',')[0].trim();
  } else if (xRealIp) {
    ipAddress = xRealIp;
  } else {
    ipAddress = req.ip ?? req.socket.remoteAddress ?? 'UNKNOWN';
  }

  if (ipAddress?.startsWith('::ffff:')) {
    ipAddress = ipAddress.substring(7);
  }

  return ipAddress.replace(/[^0-9a-fA-F.:]/g, '').substring(0, 45) || 'UNKNOWN';
}

@Controller('auth')
@UseFilters(AuthExceptionFilter)
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly activationTokenService: ActivationTokenService,
  ) {}

  // =========================
  // LOGIN
  // =========================
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: express.Request,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
  ): Promise<LoginResponse> {
    const ipAddress = extractIp(req, xForwardedFor, xRealIp);
    const userAgent = req.headers['user-agent'] ?? 'UNKNOWN';

    const data = await this.authService.login(loginDto, ipAddress, userAgent);

    return new LoginResponse(data);
  }

  // =========================
  // CHANGE PASSWORD
  // =========================
  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser('userId') userId: string,
    @Body() dto: ChangePasswordDto,
    @Req() req: express.Request,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
  ): Promise<PasswordChangeResponse> {
    const ipAddress = extractIp(req, xForwardedFor, xRealIp);
    await this.authService.changePassword(userId, dto, ipAddress);

    return new PasswordChangeResponse();
  }

  // =========================
  // REFRESH TOKEN
  // =========================
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: express.Request,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
  ): Promise<RefreshTokenResponse> {
    const ipAddress = extractIp(req, xForwardedFor, xRealIp);
    const data = await this.authService.refresh(dto.refreshToken, ipAddress);

    return new RefreshTokenResponse(data);
  }

  // =========================
  // LOGOUT (CURRENT SESSION)
  // =========================
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser('userId') userId: string,
    @Body() dto: LogoutDto,
  ): Promise<LogoutResponse> {
    await this.authService.logout(userId, dto.refreshToken);

    return new LogoutResponse(false);
  }

  // =========================
  // LOGOUT ALL DEVICES
  // =========================
  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAllDevices(
    @CurrentUser('userId') userId: string,
  ): Promise<LogoutResponse> {
    await this.authService.logoutAllDevices(userId);

    return new LogoutResponse(true);
  }

  // =========================
  // GET ACTIVE SESSIONS
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('sessions')
  async getActiveSessions(
    @CurrentUser('userId') userId: string,
  ): Promise<SessionsResponse> {
    const sessions = await this.authService.getActiveSessions(userId);

    return new SessionsResponse(sessions);
  }

  // =========================
  // REVOKE SPECIFIC SESSION
  // =========================
  @UseGuards(JwtAuthGuard)
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  async revokeSession(
    @CurrentUser('userId') userId: string,
    @Param('sessionId') sessionId: string,
  ): Promise<SessionRevokeResponse> {
    await this.authService.revokeSession(userId, sessionId);

    return new SessionRevokeResponse();
  }

  // =========================
  // GET CURRENT USER PERMISSIONS
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('permissions')
  async getPermissions(
    @CurrentUser('userId') userId: string,
  ): Promise<PermissionsResponse> {
    const permissions = await this.authService.getUserPermissions(userId);

    return new PermissionsResponse(permissions);
  }

  // =========================
  // GET CURRENT USER
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getCurrentUser(
    @CurrentUser() user: AuthUser,
  ): Promise<BaseResponse<AuthUser>> {
    const permissions = await this.authService.getUserPermissions(user.userId);

    return BaseResponse.success('User retrieved successfully', {
      ...user,
      permissions,
    });
  }

  // =========================
  // ROLE SWITCH: VERIFY ADMIN PASSWORD
  // =========================
  @UseGuards(JwtAuthGuard)
  @Post('verify-admin-password')
  @HttpCode(HttpStatus.OK)
  async verifyAdminPassword(
    @CurrentUser('userId') userId: string,
    @Body() body: { password: string },
  ) {
    return this.authService.verifyAdminPasswordForSwitch(userId, body.password);
  }

  // =========================
  // ROLE SWITCH: GET PERMISSIONS FOR A ROLE CODE
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('role-permissions/:roleCode')
  async getRolePermissionsByCode(@Param('roleCode') roleCode: string) {
    return this.authService.getPermissionsByRoleCode(roleCode);
  }

  // =========================
  // ACTIVATION: VALIDATE TOKEN
  // =========================
  @Public()
  @Get('activate/validate')
  @HttpCode(HttpStatus.OK)
  async validateActivationToken(@Query('token') token: string) {
    if (!token) {
      throw new BadRequestException('Token is required');
    }

    const result = await this.activationTokenService.validateToken(token);

    return {
      success: true,
      data: result,
    };
  }

  // =========================
  // ACTIVATION: ACTIVATE ACCOUNT (SET PASSWORD)
  // =========================
  @Public()
  @Post('activate')
  @HttpCode(HttpStatus.OK)
  async activateAccount(
    @Body() dto: ActivateAccountDto,
    @Req() req: express.Request,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
  ) {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const ipAddress = extractIp(req, xForwardedFor, xRealIp);
    const userAgent = req.headers['user-agent'] ?? 'UNKNOWN';

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.activationTokenService.activateAccount(
      dto.token,
      passwordHash,
      { ipAddress, userAgent },
    );

    return {
      success: true,
      message: 'Account activated successfully. You can now login.',
      data: {
        userId: result.userId,
        username: result.username,
      },
    };
  }

  // =========================
  // ACTIVATION: RESEND EMAIL (ADMIN)
  // =========================
  @UseGuards(JwtAuthGuard)
  @Post('activate/resend')
  @HttpCode(HttpStatus.OK)
  async resendActivationEmail(
    @Body() dto: ResendActivationDto,
    @CurrentUser('userId') actorUserId: string,
    @CurrentUser('username') actorUsername: string,
    @Req() req: express.Request,
    @Headers('x-forwarded-for') xForwardedFor?: string,
    @Headers('x-real-ip') xRealIp?: string,
  ) {
    const ipAddress = extractIp(req, xForwardedFor, xRealIp);
    const userAgent = req.headers['user-agent'] ?? 'UNKNOWN';

    const result = await this.activationTokenService.resendActivationEmail(
      dto.userId,
      {
        userId: actorUserId,
        username: actorUsername,
        ipAddress,
        userAgent,
      },
    );

    return {
      success: true,
      message: result.message,
      data: {
        emailSent: result.emailSent,
        expiresAt: result.expiresAt,
      },
    };
  }

  // =========================
  // ACTIVATION: GET STATUS (ADMIN)
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('activate/status/:userId')
  async getActivationStatus(@Param('userId') userId: string) {
    const status =
      await this.activationTokenService.getActivationStatus(userId);

    return {
      success: true,
      data: status,
    };
  }

  // =========================
  // ACTIVATION: GET INVITED USERS (ADMIN)
  // =========================
  @UseGuards(JwtAuthGuard)
  @Get('invited-users')
  async getInvitedUsers() {
    const users = await this.activationTokenService.getInvitedUsers();

    return {
      success: true,
      data: users,
    };
  }
}
