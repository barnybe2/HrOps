import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../audit/audit.service';
import { MailService } from '../../mail/mail.service';
import * as crypto from 'crypto';

export interface GenerateTokenResult {
  token: string;
  tokenId: string;
  expiresAt: Date;
}

export interface ValidateTokenResult {
  valid: boolean;
  reason?: string;
  user?: {
    id: string;
    username: string;
    employeeId: string;
    employeeName: string;
    email: string;
  };
  tokenId?: string;
}

export interface SendActivationEmailResult {
  success: boolean;
  message: string;
  emailSent: boolean;
  token?: string;
  expiresAt?: Date;
}

export interface ActorContext {
  userId?: string;
  username?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface InvitedUserInfo {
  id: string;
  username: string;
  email: string | null;
  employeeName: string | null;
  lastActivationSentAt: Date | null;
  tokenExpired: boolean;
}

@Injectable()
export class ActivationTokenService {
  private readonly logger = new Logger(ActivationTokenService.name);
  private readonly TOKEN_EXPIRY_HOURS: number;
  private readonly APP_URL: string;
  private readonly COMPANY_NAME: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly mailService: MailService,
  ) {
    this.TOKEN_EXPIRY_HOURS = parseInt(
      process.env.TOKEN_EXPIRY_HOURS || '3',
      10,
    );
    this.APP_URL = process.env.APP_URL || 'http://localhost:3000';
    this.COMPANY_NAME = process.env.COMPANY_NAME || 'HR System';
  }

  private generateRawToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  async generateToken(
    userId: string,
    actor?: ActorContext,
  ): Promise<GenerateTokenResult> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        employees: { select: { id: true, full_name: true, email: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.employees?.email) {
      throw new BadRequestException('User does not have an email address');
    }

    await this.revokeExistingTokens(userId, actor);

    const rawToken = this.generateRawToken();
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(
      Date.now() + this.TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
    );

    const tokenRecord = await this.prisma.user_activation_tokens.create({
      data: {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        created_by: actor?.userId,
        requested_ip: actor?.ipAddress,
        requested_user_agent: actor?.userAgent,
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'CREATE_ACTIVATION_TOKEN',
      entityType: 'USER_ACTIVATION_TOKEN',
      entityId: tokenRecord.id,
      newValues: {
        target_user_id: userId,
        target_username: user.username,
        target_email: user.employees.email,
        expires_at: expiresAt.toISOString(),
      },
      ipAddress: actor?.ipAddress,
      userAgent: actor?.userAgent,
    });

    this.logger.log(
      `Activation token created for user ${user.username} (${userId}). Expires at ${expiresAt.toISOString()}`,
    );

    return {
      token: rawToken,
      tokenId: tokenRecord.id,
      expiresAt,
    };
  }

  private async revokeExistingTokens(
    userId: string,
    actor?: ActorContext,
  ): Promise<number> {
    const result = await this.prisma.user_activation_tokens.updateMany({
      where: {
        user_id: userId,
        used_at: null,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });

    if (result.count > 0) {
      this.logger.log(
        `Revoked ${result.count} existing activation token(s) for user ${userId}`,
      );

      await this.auditService.log({
        userId: actor?.userId,
        username: actor?.username,
        action: 'REVOKE_ACTIVATION_TOKENS',
        entityType: 'USER_ACTIVATION_TOKEN',
        entityId: userId,
        newValues: {
          revoked_count: result.count,
          reason: 'New token generated',
        },
      });
    }

    return result.count;
  }

  async validateToken(rawToken: string): Promise<ValidateTokenResult> {
    if (!rawToken || rawToken.length !== 64) {
      return { valid: false, reason: 'Invalid token format' };
    }

    const tokenHash = this.hashToken(rawToken);

    const tokenRecord = await this.prisma.user_activation_tokens.findUnique({
      where: { token_hash: tokenHash },
      include: {
        users: {
          include: {
            employees: { select: { id: true, full_name: true, email: true } },
          },
        },
      },
    });

    if (!tokenRecord) {
      this.logger.warn('Token validation failed: Token not found');
      return { valid: false, reason: 'Token not found or invalid' };
    }

    if (tokenRecord.used_at) {
      this.logger.warn(
        `Token validation failed: Token already used at ${tokenRecord.used_at}`,
      );
      return { valid: false, reason: 'Token has already been used' };
    }

    if (tokenRecord.revoked_at) {
      this.logger.warn(
        `Token validation failed: Token was revoked at ${tokenRecord.revoked_at}`,
      );
      return { valid: false, reason: 'Token has been revoked' };
    }

    if (new Date() > tokenRecord.expires_at) {
      this.logger.warn(
        `Token validation failed: Token expired at ${tokenRecord.expires_at}`,
      );
      return { valid: false, reason: 'Token has expired' };
    }

    if (!tokenRecord.users) {
      this.logger.warn('Token validation failed: Associated user not found');
      return { valid: false, reason: 'Associated user not found' };
    }

    this.logger.log(
      `Token validated successfully for user ${tokenRecord.users.username}`,
    );

    return {
      valid: true,
      tokenId: tokenRecord.id,
      user: {
        id: tokenRecord.users.id,
        username: tokenRecord.users.username,
        employeeId: tokenRecord.users.employee_id,
        employeeName: tokenRecord.users.employees?.full_name || '',
        email: tokenRecord.users.employees?.email || '',
      },
    };
  }

  async activateAccount(
    rawToken: string,
    passwordHash: string,
    actor?: ActorContext,
  ): Promise<{ success: boolean; userId: string; username: string }> {
    const validation = await this.validateToken(rawToken);

    if (!validation.valid || !validation.user) {
      throw new BadRequestException(validation.reason || 'Invalid token');
    }

    const tokenHash = this.hashToken(rawToken);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.user_activation_tokens.update({
        where: { token_hash: tokenHash },
        data: { used_at: now },
      });

      await tx.users.update({
        where: { id: validation.user!.id },
        data: {
          password_hash: passwordHash,
          account_status: 'ACTIVE',
          must_change_password: false,
          is_email_verified: true,
          password_changed_at: now,
          updated_at: now,
        },
      });

      await tx.password_history.create({
        data: {
          user_id: validation.user!.id,
          password_hash: passwordHash,
        },
      });
    });

    await this.auditService.log({
      userId: validation.user.id,
      username: validation.user.username,
      action: 'ACCOUNT_ACTIVATED',
      entityType: 'USER',
      entityId: validation.user.id,
      newValues: {
        account_status: 'ACTIVE',
        activated_via: 'MAGIC_LINK',
        token_id: validation.tokenId,
      },
      ipAddress: actor?.ipAddress,
      userAgent: actor?.userAgent,
    });

    this.logger.log(`Account activated for user ${validation.user.username}`);

    return {
      success: true,
      userId: validation.user.id,
      username: validation.user.username,
    };
  }

  async sendActivationEmail(
    userId: string,
    actor?: ActorContext,
    isResend: boolean = false,
  ): Promise<SendActivationEmailResult> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        employees: {
          select: { id: true, full_name: true, first_name: true, email: true },
        },
        roles: { select: { name: true } },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.employees?.email) {
      throw new BadRequestException(
        'User does not have an email address. Please set email first.',
      );
    }

    if (user.account_status === 'ACTIVE' && !isResend) {
      throw new ConflictException('User account is already activated');
    }

    const { token, expiresAt } = await this.generateToken(userId, actor);

    const activationUrl = `${this.APP_URL}/auth/activate/${token}`;

    const emailResult = await this.mailService[
      isResend ? 'sendActivationResendEmail' : 'sendActivationEmail'
    ]({
      recipientEmail: user.employees.email,
      recipientName:
        user.employees.first_name || user.employees.full_name || 'User',
      username: user.username,
      roleName: user.roles?.name || 'User',
      activationLink: activationUrl,
      expiryHours: this.TOKEN_EXPIRY_HOURS,
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: isResend ? 'RESEND_ACTIVATION_EMAIL' : 'SEND_ACTIVATION_EMAIL',
      entityType: 'USER',
      entityId: userId,
      newValues: {
        target_email: user.employees.email,
        target_username: user.username,
        email_sent: emailResult.success,
        email_message_id: emailResult.messageId,
        email_error: emailResult.error,
        expires_at: expiresAt.toISOString(),
      },
      ipAddress: actor?.ipAddress,
      userAgent: actor?.userAgent,
    });

    if (!emailResult.success) {
      this.logger.error(
        `Failed to send activation email to ${user.employees.email}: ${emailResult.error}`,
      );
      return {
        success: true,
        message: `Account created but email failed to send: ${emailResult.error}. Please use resend option.`,
        emailSent: false,
        token,
        expiresAt,
      };
    }

    this.logger.log(
      `Activation email sent to ${user.employees.email} for user ${user.username}`,
    );

    return {
      success: true,
      message: `${isResend ? 'New activation' : 'Activation'} email sent to ${user.employees.email}`,
      emailSent: true,
      expiresAt,
    };
  }

  async resendActivationEmail(
    userId: string,
    actor?: ActorContext,
  ): Promise<SendActivationEmailResult> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, username: true, account_status: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.account_status === 'ACTIVE') {
      throw new ConflictException('User account is already activated');
    }

    return this.sendActivationEmail(userId, actor, true);
  }

  async getActivationStatus(userId: string): Promise<{
    hasActiveToken: boolean;
    tokenExpiresAt?: Date;
    tokenCreatedAt?: Date;
    accountStatus: string;
  }> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { account_status: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const activeToken = await this.prisma.user_activation_tokens.findFirst({
      where: {
        user_id: userId,
        used_at: null,
        revoked_at: null,
        expires_at: { gt: new Date() },
      },
      orderBy: { created_at: 'desc' },
    });

    return {
      hasActiveToken: !!activeToken,
      tokenExpiresAt: activeToken?.expires_at,
      tokenCreatedAt: activeToken?.created_at,
      accountStatus: user.account_status,
    };
  }

  async getInvitedUsers(): Promise<InvitedUserInfo[]> {
    const invitedUsers = await this.prisma.users.findMany({
      where: {
        account_status: 'INVITED',
        is_active: true,
      },
      select: {
        id: true,
        username: true,
        employees: {
          select: {
            full_name: true,
            email: true,
          },
        },
        user_activation_tokens: {
          orderBy: { created_at: 'desc' },
          take: 1,
          select: {
            created_at: true,
            expires_at: true,
            used_at: true,
            revoked_at: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const now = new Date();

    return invitedUsers.map((user) => {
      const lastToken = user.user_activation_tokens?.[0] || null;
      const tokenExpired = lastToken
        ? !!(
            lastToken.used_at ||
            lastToken.revoked_at ||
            new Date(lastToken.expires_at) < now
          )
        : true;

      return {
        id: user.id,
        username: user.username,
        email: user.employees?.email || null,
        employeeName: user.employees?.full_name || null,
        lastActivationSentAt: lastToken?.created_at || null,
        tokenExpired,
      };
    });
  }
}
