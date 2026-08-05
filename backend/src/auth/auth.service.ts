import { Inject, Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as UAParser from 'ua-parser-js';

import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

// Constants
import {
  RATE_LIMIT,
  ACCOUNT_SECURITY,
  TOKEN_CONFIG,
  CACHE_CONFIG,
  PASSWORD_CONFIG,
  LOGIN_STATUS,
  FAILURE_REASON,
  REVOCATION_REASON,
} from './constants/auth.constants';

// Interfaces
import type {
  DeviceInfo,
  LoginAttemptData,
  UserWithRole,
  LoginContext,
  JwtPayload,
  RefreshTokenPayload,
} from './interfaces/auth.interfaces';

// Responses
import type {
  LoginResponseData,
  RefreshTokenResponseData,
  SessionData,
} from './responses/auth.responses';

// Exceptions
import {
  InvalidCredentialsException,
  AccountLockedException,
  AccountInactiveException,
  RoleInactiveException,
  PasswordExpiredException,
  RateLimitedException,
  InvalidTokenException,
  TokenExpiredException,
  InvalidTokenTypeException,
  InvalidCurrentPasswordException,
  PasswordMismatchException,
  PasswordSameAsCurrentException,
  PasswordReusedException,
  WeakPasswordException,
  SessionNotFoundException,
  UserNotFoundException,
} from './exceptions/auth.exceptions';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly DUMMY_HASH: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    // Generate dummy hash at startup for timing attack prevention
    this.DUMMY_HASH = bcrypt.hashSync(
      'dummy-password-timing-attack-prevention',
      PASSWORD_CONFIG.BCRYPT_ROUNDS,
    );
  }

  // =========================
  // ENVIRONMENT HELPERS
  // =========================
  private getAccessTokenSecret(): string {
    const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;

    if (!secret) {
      throw new Error(
        'JWT_ACCESS_SECRET or JWT_SECRET must be defined in environment variables',
      );
    }

    return secret;
  }

  private getRefreshTokenSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET;

    if (!secret) {
      throw new Error(
        'JWT_REFRESH_SECRET must be defined in environment variables',
      );
    }

    return secret;
  }

  // =========================
  // DEVICE INFO PARSING
  // =========================
  private parseDeviceInfo(userAgent: string): DeviceInfo {
    const parser = new UAParser.UAParser(userAgent);
    const browser = parser.getBrowser();
    const os = parser.getOS();
    const device = parser.getDevice();

    const deviceType = device.type || 'desktop';
    const isMobile = deviceType === 'mobile';
    const isTablet = deviceType === 'tablet';
    const isDesktop = !isMobile && !isTablet;

    return {
      browser: browser.name || 'Unknown',
      browserVersion: browser.version || 'Unknown',
      os: os.name || 'Unknown',
      osVersion: os.version || 'Unknown',
      deviceType,
      deviceVendor: device.vendor || 'Unknown',
      deviceModel: device.model || 'Unknown',
      isMobile,
      isTablet,
      isDesktop,
    };
  }

  private formatDeviceInfoString(deviceInfo: DeviceInfo): string {
    const parts: string[] = [];

    if (deviceInfo.browser !== 'Unknown') {
      const version =
        deviceInfo.browserVersion !== 'Unknown'
          ? ` ${deviceInfo.browserVersion}`
          : '';
      parts.push(`${deviceInfo.browser}${version}`);
    }

    if (deviceInfo.os !== 'Unknown') {
      const version =
        deviceInfo.osVersion !== 'Unknown' ? ` ${deviceInfo.osVersion}` : '';
      parts.push(`${deviceInfo.os}${version}`);
    }

    if (deviceInfo.deviceVendor !== 'Unknown') {
      const model =
        deviceInfo.deviceModel !== 'Unknown'
          ? ` ${deviceInfo.deviceModel}`
          : '';
      parts.push(`${deviceInfo.deviceVendor}${model}`);
    }

    const typeLabel = deviceInfo.isMobile
      ? 'Mobile'
      : deviceInfo.isTablet
        ? 'Tablet'
        : 'Desktop';
    parts.push(typeLabel);

    return parts.join(' | ');
  }

  private sanitizeUserAgent(userAgent: string): string {
    if (!userAgent) return 'Unknown';
    return userAgent
      .replace(/<[^>]*>/g, '')
      .replace(/[^\x20-\x7E]/g, '')
      .substring(0, 500);
  }

  private createLoginContext(
    ipAddress: string,
    userAgent: string,
  ): LoginContext {
    const sanitizedUserAgent = this.sanitizeUserAgent(userAgent);
    const deviceInfo = this.parseDeviceInfo(sanitizedUserAgent);
    const deviceInfoString = this.formatDeviceInfoString(deviceInfo);

    return {
      ipAddress,
      userAgent: sanitizedUserAgent,
      deviceInfo,
      deviceInfoString,
    };
  }

  // =========================
  // RATE LIMITING
  // =========================
  private async checkRateLimit(
    key: string,
    limit: number,
    windowMs: number,
    action: string,
  ): Promise<void> {
    const cacheKey = `${CACHE_CONFIG.RATE_LIMIT_PREFIX}${key}`;
    const current = await this.cacheManager.get<number>(cacheKey);

    if (current !== null && current !== undefined && current >= limit) {
      this.logger.warn(`Rate limit exceeded for ${key}`);
      throw new RateLimitedException(action);
    }

    const newCount = (current || 0) + 1;
    await this.cacheManager.set(cacheKey, newCount, windowMs);

    if (newCount > limit) {
      throw new RateLimitedException(action);
    }
  }

  // =========================
  // TOKEN HASHING
  // =========================
  private hashTokenSha256(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  // =========================
  // PASSWORD VALIDATION
  // =========================
  private validatePasswordStrength(password: string): void {
    const errors: string[] = [];

    if (password.length < PASSWORD_CONFIG.MIN_LENGTH) {
      errors.push(
        `Password must be at least ${PASSWORD_CONFIG.MIN_LENGTH} characters`,
      );
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (errors.length > 0) {
      throw new WeakPasswordException(errors);
    }
  }

  // =========================
  // PERMISSION EXTRACTION
  // =========================
  private extractActivePermissions(user: UserWithRole): string[] {
    if (!user.roles?.role_permissions) {
      return [];
    }

    return user.roles.role_permissions
      .filter((rp) => rp.permissions?.is_active)
      .map((rp) => rp.permissions.code);
  }

  // =========================
  // CACHE HELPERS
  // =========================
  private async cachePermissions(
    userId: string,
    permissions: string[],
  ): Promise<void> {
    const key = `${CACHE_CONFIG.PERMISSION_PREFIX}${userId}`;
    await this.cacheManager.set(
      key,
      permissions,
      CACHE_CONFIG.PERMISSION_TTL_MS,
    );
  }

  private async clearPermissionCache(userId: string): Promise<void> {
    const key = `${CACHE_CONFIG.PERMISSION_PREFIX}${userId}`;
    await this.cacheManager.del(key);
  }

  // =========================
  // LOGIN ATTEMPT LOGGING
  // =========================
  private async logLoginAttempt(
    data: LoginAttemptData,
    tx?: any,
  ): Promise<void> {
    const client = tx || this.prisma;

    try {
      await client.login_history.create({
        data: {
          user_id: data.userId,
          username_attempted: data.username,
          login_status: data.status,
          ip_address: data.ipAddress,
          user_agent: data.userAgent,
          device_info: data.deviceInfo,
          failure_reason: data.failureReason,
        },
      });
    } catch (error) {
      this.logger.error('Failed to log login attempt', error);
    }
  }

  // =========================
  // USER FETCHING
  // =========================
  private async getUserWithRole(
    username: string,
  ): Promise<UserWithRole | null> {
    const user = await this.prisma.users.findFirst({
      where: { username },
      include: {
        roles: {
          include: {
            role_permissions: {
              include: {
                permissions: true,
              },
            },
          },
        },
      },
    });

    return user;
  }

  private async getUserWithRoleById(
    userId: string,
  ): Promise<UserWithRole | null> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role_permissions: {
              include: {
                permissions: true,
              },
            },
          },
        },
      },
    });

    return user;
  }

  // =========================
  // TOKEN GENERATION
  // =========================
  private async generateTokens(
    user: UserWithRole,
    rememberMe: boolean = false,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    refreshTokenExpiryMs: number;
  }> {
    const accessPayload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.roles.code,
      employeeId: user.employee_id,
    };

    const refreshPayload: RefreshTokenPayload = {
      ...accessPayload,
      type: 'refresh',
    };

    const accessSecret = this.getAccessTokenSecret();
    const refreshSecret = this.getRefreshTokenSecret();

    // Determine refresh token expiry based on rememberMe
    const refreshTokenExpiry = rememberMe
      ? TOKEN_CONFIG.REMEMBER_ME_EXPIRY
      : TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY;

    const refreshTokenExpiryMs = rememberMe
      ? TOKEN_CONFIG.REMEMBER_ME_EXPIRY_MS
      : TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY_MS;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: accessSecret,
        expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshTokenExpiry,
      }),
    ]);

    return { accessToken, refreshToken, refreshTokenExpiryMs };
  }

  // =========================
  // LOGIN
  // =========================
  async login(
    loginDto: LoginDto,
    ipAddress: string,
    userAgent: string,
  ): Promise<LoginResponseData> {
    // Rate limit check
    await this.checkRateLimit(
      `login:ip:${ipAddress}`,
      RATE_LIMIT.LOGIN.MAX_ATTEMPTS,
      RATE_LIMIT.LOGIN.WINDOW_MS,
      'login attempts',
    );

    const context = this.createLoginContext(ipAddress, userAgent);
    const now = new Date();
    const rememberMe = loginDto.rememberMe || false;

    // Fetch user
    const user = await this.getUserWithRole(loginDto.username);

    // User not found - timing attack prevention
    if (!user) {
      await bcrypt.compare(loginDto.password, this.DUMMY_HASH);
      await this.logLoginAttempt({
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.USER_NOT_FOUND,
      });
      throw new InvalidCredentialsException();
    }

    // User inactive
    if (!user.is_active) {
      await bcrypt.compare(loginDto.password, this.DUMMY_HASH);
      await this.logLoginAttempt({
        userId: user.id,
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.USER_INACTIVE,
      });
      throw new AccountInactiveException();
    }

    // Role checks
    if (!user.roles) {
      await bcrypt.compare(loginDto.password, this.DUMMY_HASH);
      await this.logLoginAttempt({
        userId: user.id,
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.ROLE_NOT_ASSIGNED,
      });
      throw new InvalidCredentialsException();
    }

    if (!user.roles.is_active) {
      await bcrypt.compare(loginDto.password, this.DUMMY_HASH);
      await this.logLoginAttempt({
        userId: user.id,
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.ROLE_INACTIVE,
      });
      throw new RoleInactiveException();
    }

    // Account lock check
    if (user.is_locked && user.locked_until && user.locked_until > now) {
      const remainingMinutes = Math.ceil(
        (user.locked_until.getTime() - now.getTime()) / 60000,
      );
      await this.logLoginAttempt({
        userId: user.id,
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.ACCOUNT_LOCKED,
      });
      throw new AccountLockedException(remainingMinutes);
    }

    // Password verification
    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.password_hash,
    );

    if (!isPasswordValid) {
      await this.handleFailedLogin(user, loginDto.username, context, now);
    }

    // Password expiry check
    if (user.password_expires_at && user.password_expires_at < now) {
      await this.logLoginAttempt({
        userId: user.id,
        username: loginDto.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        deviceInfo: context.deviceInfoString,
        failureReason: FAILURE_REASON.PASSWORD_EXPIRED,
      });
      throw new PasswordExpiredException();
    }

    // Generate tokens with rememberMe consideration
    const { accessToken, refreshToken, refreshTokenExpiryMs } =
      await this.generateTokens(user, rememberMe);

    const refreshHash = this.hashTokenSha256(refreshToken);
    const permissions = this.extractActivePermissions(user);

    // Variable to store sessionId
    let sessionId: string = '';

    // Transaction for login success
    await this.prisma.$transaction(async (tx) => {
      // Update user state
      await tx.users.update({
        where: { id: user.id },
        data: {
          login_attempt_count: 0,
          is_locked: false,
          locked_until: null,
          last_login_at: now,
        },
      });

      // Log success
      await this.logLoginAttempt(
        {
          userId: user.id,
          username: user.username,
          status: LOGIN_STATUS.SUCCESS,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          deviceInfo: context.deviceInfoString,
        },
        tx,
      );

      // Manage sessions
      await this.manageActiveSessions(user.id, tx, now);

      // Create refresh token record with rememberMe flag
      const createdToken = await tx.refresh_tokens.create({
        data: {
          user_id: user.id,
          token_hash: refreshHash,
          expires_at: new Date(Date.now() + refreshTokenExpiryMs),
          device_info: context.deviceInfoString,
          ip_address: context.ipAddress,
          remember_me: rememberMe,
        },
      });

      sessionId = createdToken.id;
    });

    // Cache permissions
    await this.cachePermissions(user.id, permissions);

    this.logger.log(
      `User ${user.username} logged in successfully (rememberMe: ${rememberMe})`,
    );

    return {
      accessToken,
      refreshToken,
      sessionId,
      expiresIn: refreshTokenExpiryMs,
      mustChangePassword: user.must_change_password,
      user: {
        id: user.id,
        username: user.username,
        role: user.roles.code,
        roleName: user.roles.name,
        permissions,
      },
    };
  }

  private async handleFailedLogin(
    user: UserWithRole,
    username: string,
    context: LoginContext,
    now: Date,
  ): Promise<never> {
    const newAttempts = user.login_attempt_count + 1;
    const shouldLock = newAttempts >= ACCOUNT_SECURITY.MAX_LOGIN_ATTEMPTS;

    await this.prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: user.id },
        data: {
          login_attempt_count: newAttempts,
          is_locked: shouldLock,
          locked_until: shouldLock
            ? new Date(now.getTime() + ACCOUNT_SECURITY.LOCK_DURATION_MS)
            : null,
          last_failed_login_at: now,
        },
      });

      await this.logLoginAttempt(
        {
          userId: user.id,
          username,
          status: LOGIN_STATUS.FAILED,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          deviceInfo: context.deviceInfoString,
          failureReason: shouldLock
            ? FAILURE_REASON.ACCOUNT_LOCKED
            : FAILURE_REASON.INVALID_PASSWORD,
        },
        tx,
      );
    });

    const remainingAttempts = ACCOUNT_SECURITY.MAX_LOGIN_ATTEMPTS - newAttempts;

    if (remainingAttempts > 0 && remainingAttempts <= 2) {
      throw new InvalidCredentialsException(remainingAttempts);
    }

    throw new InvalidCredentialsException();
  }

  private async manageActiveSessions(
    userId: string,
    tx: any,
    now: Date,
  ): Promise<void> {
    const activeTokens = await tx.refresh_tokens.findMany({
      where: { user_id: userId, is_revoked: false },
      orderBy: { created_at: 'asc' },
      select: { id: true },
    });

    if (activeTokens.length >= ACCOUNT_SECURITY.MAX_ACTIVE_SESSIONS) {
      const tokensToRevoke = activeTokens.slice(
        0,
        activeTokens.length - ACCOUNT_SECURITY.MAX_ACTIVE_SESSIONS + 1,
      );
      const tokenIds = tokensToRevoke.map((t: { id: string }) => t.id);

      await tx.refresh_tokens.updateMany({
        where: { id: { in: tokenIds } },
        data: {
          is_revoked: true,
          revoked_at: now,
          revoked_reason: REVOCATION_REASON.MAX_SESSIONS_EXCEEDED,
        },
      });
    }
  }

  // =========================
  // CHANGE PASSWORD
  // =========================
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    ipAddress?: string,
  ): Promise<void> {
    await this.checkRateLimit(
      `changepwd:${userId}`,
      RATE_LIMIT.CHANGE_PASSWORD.MAX_ATTEMPTS,
      RATE_LIMIT.CHANGE_PASSWORD.WINDOW_MS,
      'password change attempts',
    );

    // Validation
    if (dto.newPassword !== dto.confirmPassword) {
      throw new PasswordMismatchException();
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new PasswordSameAsCurrentException();
    }

    this.validatePasswordStrength(dto.newPassword);

    // Fetch user
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UserNotFoundException();
    }

    if (!user.is_active) {
      throw new AccountInactiveException();
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      dto.currentPassword,
      user.password_hash,
    );

    if (!isPasswordValid) {
      await this.logLoginAttempt({
        userId,
        username: user.username,
        status: LOGIN_STATUS.FAILED,
        ipAddress: ipAddress || 'UNKNOWN',
        failureReason: FAILURE_REASON.INVALID_CURRENT_PASSWORD,
      });
      throw new InvalidCurrentPasswordException();
    }

    // Check password history
    const passwordHistory = await this.prisma.password_history.findMany({
      where: { user_id: userId },
      orderBy: { changed_at: 'desc' },
      take: ACCOUNT_SECURITY.PASSWORD_HISTORY_COUNT,
    });

    const historyChecks = await Promise.all(
      passwordHistory.map((h) =>
        bcrypt.compare(dto.newPassword, h.password_hash),
      ),
    );

    if (historyChecks.some((isReused) => isReused)) {
      throw new PasswordReusedException(
        ACCOUNT_SECURITY.PASSWORD_HISTORY_COUNT,
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(
      dto.newPassword,
      PASSWORD_CONFIG.BCRYPT_ROUNDS,
    );
    const now = new Date();
    const passwordExpiresAt = new Date(
      now.getTime() +
        ACCOUNT_SECURITY.PASSWORD_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
    );

    // Transaction for password change
    await this.prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: userId },
        data: {
          password_hash: hashedPassword,
          must_change_password: false,
          password_changed_at: now,
          password_expires_at: passwordExpiresAt,
          updated_at: now,
        },
      });

      await tx.password_history.create({
        data: {
          user_id: userId,
          password_hash: hashedPassword,
          changed_at: now,
        },
      });

      await tx.refresh_tokens.updateMany({
        where: { user_id: userId, is_revoked: false },
        data: {
          is_revoked: true,
          revoked_at: now,
          revoked_reason: REVOCATION_REASON.PASSWORD_CHANGED,
        },
      });

      await tx.login_history.create({
        data: {
          user_id: userId,
          username_attempted: user.username,
          login_status: LOGIN_STATUS.SUCCESS,
          ip_address: ipAddress || 'UNKNOWN',
          failure_reason: FAILURE_REASON.PASSWORD_CHANGE_SUCCESS,
        },
      });
    });

    await this.clearPermissionCache(userId);

    this.logger.log(`Password changed for user ${user.username}`);
  }

  // =========================
  // REFRESH TOKEN
  // =========================
  async refresh(
    refreshToken: string,
    ipAddress?: string,
  ): Promise<RefreshTokenResponseData> {
    await this.checkRateLimit(
      `refresh:ip:${ipAddress}`,
      RATE_LIMIT.REFRESH.MAX_ATTEMPTS,
      RATE_LIMIT.REFRESH.WINDOW_MS,
      'refresh attempts',
    );

    // Verify JWT
    let payload: RefreshTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.getRefreshTokenSecret(),
      });
    } catch {
      throw new InvalidTokenException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new InvalidTokenTypeException();
    }

    const tokenHash = this.hashTokenSha256(refreshToken);

    // Transaction for token validation and rotation
    const result = await this.prisma.$transaction(async (tx) => {
      const matchedToken = await tx.refresh_tokens.findFirst({
        where: {
          user_id: payload.sub,
          token_hash: tokenHash,
          is_revoked: false,
        },
      });

      if (!matchedToken) {
        // Potential token reuse - revoke all
        await tx.refresh_tokens.updateMany({
          where: { user_id: payload.sub, is_revoked: false },
          data: {
            is_revoked: true,
            revoked_at: new Date(),
            revoked_reason: REVOCATION_REASON.POTENTIAL_REUSE,
          },
        });
        return { error: 'INVALID' as const };
      }

      if (matchedToken.expires_at < new Date()) {
        await tx.refresh_tokens.update({
          where: { id: matchedToken.id },
          data: {
            is_revoked: true,
            revoked_at: new Date(),
            revoked_reason: REVOCATION_REASON.TOKEN_EXPIRED,
          },
        });
        return { error: 'EXPIRED' as const };
      }

      // Rotate token
      await tx.refresh_tokens.update({
        where: { id: matchedToken.id },
        data: {
          is_revoked: true,
          revoked_at: new Date(),
          revoked_reason: REVOCATION_REASON.TOKEN_ROTATED,
        },
      });

      // Preserve rememberMe from original token
      return { success: true, rememberMe: matchedToken.remember_me };
    });

    if ('error' in result) {
      if (result.error === 'EXPIRED') {
        throw new TokenExpiredException();
      }
      throw new InvalidTokenException();
    }

    // Fetch user and validate
    const user = await this.getUserWithRoleById(payload.sub);

    if (!user || !user.is_active) {
      throw new AccountInactiveException();
    }

    if (!user.roles?.is_active) {
      throw new RoleInactiveException();
    }

    // Generate new tokens (preserve rememberMe setting)
    const rememberMe = result.rememberMe || false;
    const tokens = await this.generateTokens(user, rememberMe);
    const newRefreshHash = this.hashTokenSha256(tokens.refreshToken);

    await this.prisma.refresh_tokens.create({
      data: {
        user_id: user.id,
        token_hash: newRefreshHash,
        expires_at: new Date(Date.now() + tokens.refreshTokenExpiryMs),
        ip_address: ipAddress,
        remember_me: rememberMe,
      },
    });

    // Update permission cache
    const permissions = this.extractActivePermissions(user);
    await this.cachePermissions(user.id, permissions);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: tokens.refreshTokenExpiryMs,
    };
  }

  // =========================
  // LOGOUT
  // =========================
  async logout(userId: string, refreshToken?: string): Promise<void> {
    const now = new Date();

    if (refreshToken) {
      const tokenHash = this.hashTokenSha256(refreshToken);
      await this.prisma.refresh_tokens.updateMany({
        where: {
          user_id: userId,
          token_hash: tokenHash,
          is_revoked: false,
        },
        data: {
          is_revoked: true,
          revoked_at: now,
          revoked_reason: REVOCATION_REASON.USER_LOGOUT,
        },
      });
    } else {
      await this.prisma.refresh_tokens.updateMany({
        where: { user_id: userId, is_revoked: false },
        data: {
          is_revoked: true,
          revoked_at: now,
          revoked_reason: REVOCATION_REASON.USER_LOGOUT,
        },
      });
    }

    await this.clearPermissionCache(userId);
  }

  // =========================
  // LOGOUT ALL DEVICES
  // =========================
  async logoutAllDevices(userId: string): Promise<void> {
    await this.prisma.refresh_tokens.updateMany({
      where: { user_id: userId, is_revoked: false },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: REVOCATION_REASON.LOGOUT_ALL_DEVICES,
      },
    });

    await this.clearPermissionCache(userId);
  }

  // =========================
  // GET USER PERMISSIONS
  // =========================
  async getUserPermissions(userId: string): Promise<string[]> {
    const cacheKey = `${CACHE_CONFIG.PERMISSION_PREFIX}${userId}`;
    const cached = await this.cacheManager.get<string[]>(cacheKey);

    if (cached) return cached;

    const user = await this.getUserWithRoleById(userId);

    if (!user) return [];

    const permissions = this.extractActivePermissions(user);
    await this.cachePermissions(userId, permissions);

    return permissions;
  }

  // =========================
  // GET ACTIVE SESSIONS
  // =========================
  async getActiveSessions(userId: string): Promise<SessionData[]> {
    const sessions = await this.prisma.refresh_tokens.findMany({
      where: {
        user_id: userId,
        is_revoked: false,
        expires_at: { gt: new Date() },
      },
      select: {
        id: true,
        device_info: true,
        ip_address: true,
        created_at: true,
        expires_at: true,
        remember_me: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      deviceInfo: s.device_info,
      ipAddress: s.ip_address,
      createdAt: s.created_at.toISOString(),
      expiresAt: s.expires_at.toISOString(),
      rememberMe: s.remember_me,
    }));
  }

  // =========================
  // GET ALL USER SESSIONS (ADMIN)
  // =========================
  async getAllUserSessions(targetUserId: string): Promise<SessionData[]> {
    const sessions = await this.prisma.refresh_tokens.findMany({
      where: {
        user_id: targetUserId,
        is_revoked: false,
        expires_at: { gt: new Date() },
      },
      select: {
        id: true,
        device_info: true,
        ip_address: true,
        created_at: true,
        expires_at: true,
        remember_me: true,
      },
      orderBy: { created_at: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      deviceInfo: s.device_info,
      ipAddress: s.ip_address,
      createdAt: s.created_at.toISOString(),
      expiresAt: s.expires_at.toISOString(),
      rememberMe: s.remember_me,
    }));
  }

  // =========================
  // REVOKE SESSION
  // =========================
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.refresh_tokens.findFirst({
      where: {
        id: sessionId,
        user_id: userId,
        is_revoked: false,
      },
    });

    if (!session) {
      throw new SessionNotFoundException();
    }

    await this.prisma.refresh_tokens.update({
      where: { id: sessionId },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: REVOCATION_REASON.USER_REVOKED,
      },
    });
  }

  // =========================
  // REVOKE USER SESSION (ADMIN)
  // =========================
  async revokeUserSession(
    targetUserId: string,
    sessionId: string,
  ): Promise<void> {
    const session = await this.prisma.refresh_tokens.findFirst({
      where: {
        id: sessionId,
        user_id: targetUserId,
        is_revoked: false,
      },
    });

    if (!session) {
      throw new SessionNotFoundException();
    }

    await this.prisma.refresh_tokens.update({
      where: { id: sessionId },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: REVOCATION_REASON.USER_REVOKED,
      },
    });
  }

  // =========================
  // REVOKE ALL USER SESSIONS (ADMIN)
  // =========================
  async revokeAllUserSessions(targetUserId: string): Promise<void> {
    await this.prisma.refresh_tokens.updateMany({
      where: { user_id: targetUserId, is_revoked: false },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: REVOCATION_REASON.LOGOUT_ALL_DEVICES,
      },
    });

    await this.clearPermissionCache(targetUserId);
  }
}
