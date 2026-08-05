import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { AuditService } from '../audit/audit.service';
import {
  PASSWORD_CONFIG,
  REVOCATION_REASON,
} from '../auth/constants/auth.constants';
import type {
  UserFilters,
  UserListResponse,
  UserRecord,
  UserDetailRecord,
  UserPermissionsResponse,
  UserSessionsResponse,
  ActorInfo,
  CsvExportResult,
  UserExportParams,
  UserDateRange,
  UserStatus,
  RoleOption,
} from './users.types';

export * from './users.types';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly CSV_INJECTION_CHARS = ['=', '+', '-', '@', '\t', '\r', '\n'];

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  // =========================
  // DATE RANGE HELPER
  // =========================
  private getStartDate(
    range: UserDateRange | string | undefined,
  ): Date | undefined {
    if (!range || range === 'all') return undefined;

    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);

    switch (range) {
      case '1d':
        return now;
      case '7d':
        now.setDate(now.getDate() - 6);
        return now;
      case '30d':
        now.setDate(now.getDate() - 29);
        return now;
      case '90d':
        now.setDate(now.getDate() - 89);
        return now;
      default:
        return undefined;
    }
  }

  private getRangeLabelForExport(
    range: UserDateRange | string | undefined,
  ): string {
    switch (range) {
      case '1d':
        return 'today';
      case '7d':
        return 'last-7-days';
      case '30d':
        return 'last-30-days';
      case '90d':
        return 'last-90-days';
      case 'all':
        return 'all-time';
      default:
        return 'all-time';
    }
  }

  // =========================
  // SELF-ACTION GUARD
  // =========================
  private preventSelfAction(
    targetUserId: string,
    actor?: ActorInfo,
    actionName?: string,
  ) {
    if (actor?.userId && actor.userId === targetUserId) {
      throw new ForbiddenException(
        `You cannot ${actionName || 'perform this action on'} your own account`,
      );
    }
  }

  // =========================
  // BUILD WHERE CLAUSE
  // =========================
  private buildUserWhere(params: {
    search?: string;
    roleId?: string;
    status?: UserStatus;
    range?: UserDateRange;
  }) {
    const { search, roleId, status, range } = params;
    const where: any = {};
    const startDate = this.getStartDate(range);

    if (roleId) {
      where.role_id = roleId;
    }

    if (status && status !== 'all') {
      switch (status) {
        case 'active':
          where.is_active = true;
          where.is_locked = false;
          break;
        case 'inactive':
          where.is_active = false;
          break;
        case 'locked':
          where.is_locked = true;
          break;
      }
    }

    if (startDate) {
      where.created_at = { gte: startDate };
    }

    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        {
          employees: {
            OR: [
              { full_name: { contains: search, mode: 'insensitive' } },
              { employee_code: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    return where;
  }

  // =========================
  // FORMAT USER RECORD
  // =========================
  private formatUserRecord(user: any): UserRecord {
    return {
      id: user.id,
      username: user.username,
      is_active: user.is_active,
      is_locked: user.is_locked,
      is_email_verified: user.is_email_verified,
      must_change_password: user.must_change_password,
      login_attempt_count: user.login_attempt_count,
      locked_until: user.locked_until?.toISOString() || null,
      last_login_at: user.last_login_at?.toISOString() || null,
      last_failed_login_at: user.last_failed_login_at?.toISOString() || null,
      password_changed_at: user.password_changed_at?.toISOString() || null,
      password_expires_at: user.password_expires_at?.toISOString() || null,
      created_at: user.created_at.toISOString(),
      updated_at: user.updated_at.toISOString(),
      role: user.roles
        ? { id: user.roles.id, name: user.roles.name, code: user.roles.code }
        : null,
      employee: user.employees
        ? {
            employee_code: user.employees.employee_code,
            full_name: user.employees.full_name,
            email: user.employees.email,
            phone_number: user.employees.phone_number || null,
            position: user.employees.positions?.title || null,
            department: user.employees.organization_nodes?.name || null,
            hire_date: user.employees.hire_date?.toISOString() || null,
          }
        : null,
    };
  }

  // =========================
  // FIND ALL (PAGINATED)
  // =========================
  async findAll(params: UserFilters): Promise<UserListResponse> {
    const { page, limit, search, roleId, status, range } = params;

    const where = this.buildUserWhere({ search, roleId, status, range });

    // Build status-independent where for summary counts
    const baseWhere = this.buildUserWhere({ search, roleId, range });

    const [total, activeCount, inactiveCount, lockedCount, data] =
      await Promise.all([
        this.prisma.users.count({ where }),
        this.prisma.users.count({
          where: { ...baseWhere, is_active: true, is_locked: false },
        }),
        this.prisma.users.count({ where: { ...baseWhere, is_active: false } }),
        this.prisma.users.count({ where: { ...baseWhere, is_locked: true } }),
        this.prisma.users.findMany({
          where,
          include: {
            roles: {
              select: { id: true, name: true, code: true },
            },
            employees: {
              select: {
                employee_code: true,
                full_name: true,
                email: true,
                phone_number: true,
                hire_date: true,
                positions: { select: { title: true } },
                organization_nodes: { select: { name: true } },
              },
            },
          },
          orderBy: { created_at: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      summary: {
        totalUsers: total,
        activeUsers: activeCount,
        inactiveUsers: inactiveCount,
        lockedUsers: lockedCount,
      },
      data: data.map((u) => this.formatUserRecord(u)),
    };
  }

  // =========================
  // GET USER DETAIL
  // =========================
  async findById(userId: string): Promise<UserDetailRecord> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      include: {
        roles: {
          select: { id: true, name: true, code: true },
        },
        employees: {
          select: {
            employee_code: true,
            manual_employee_code: true,
            first_name: true,
            middle_name: true,
            last_name: true,
            full_name: true,
            email: true,
            phone_number: true,
            gender: true,
            birth_date: true,
            national_id: true,
            address: true,
            hire_date: true,
            hire_type: true,
            probation_end_date: true,
            tin_number: true,
            pension_number: true,
            emergency_contact_name: true,
            emergency_contact_phone: true,
            positions: { select: { title: true } },
            organization_nodes: { select: { name: true } },
            employee_statuses: { select: { name: true } },
            employees: { select: { full_name: true } },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const sessionsCount = await this.prisma.refresh_tokens.count({
      where: {
        user_id: userId,
        is_revoked: false,
        expires_at: { gt: new Date() },
      },
    });

    const base = this.formatUserRecord(user);

    return {
      ...base,
      employee_detail: user.employees
        ? {
            employee_code: user.employees.employee_code,
            manual_employee_code: user.employees.manual_employee_code,
            full_name: user.employees.full_name,
            first_name: user.employees.first_name,
            middle_name: user.employees.middle_name,
            last_name: user.employees.last_name,
            email: user.employees.email,
            phone_number: user.employees.phone_number,
            gender: user.employees.gender,
            birth_date: user.employees.birth_date?.toISOString() || null,
            national_id: user.employees.national_id,
            address: user.employees.address,
            hire_date: user.employees.hire_date.toISOString(),
            hire_type: user.employees.hire_type,
            probation_end_date:
              user.employees.probation_end_date?.toISOString() || null,
            tin_number: user.employees.tin_number,
            pension_number: user.employees.pension_number,
            emergency_contact_name: user.employees.emergency_contact_name,
            emergency_contact_phone: user.employees.emergency_contact_phone,
            position: user.employees.positions?.title || null,
            department: user.employees.organization_nodes?.name || null,
            supervisor: user.employees.employees?.full_name || null,
            status: user.employees.employee_statuses?.name || null,
          }
        : null,
      sessions_count: sessionsCount,
    };
  }

  // =========================
  // GET ROLES
  // =========================
  async getRoles(): Promise<RoleOption[]> {
    return this.prisma.roles.findMany({
      where: { is_active: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    });
  }

  // =========================
  // ASSIGN ROLE
  // =========================
  async assignRole(userId: string, roleId: string, actor?: ActorInfo) {
    this.preventSelfAction(userId, actor, 'change the role of');

    const role = await this.prisma.roles.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');
    if (!role.is_active)
      throw new BadRequestException('Cannot assign an inactive role');

    const oldUser = await this.prisma.users.findUnique({
      where: { id: userId },
      include: { roles: true },
    });
    if (!oldUser) throw new NotFoundException('User not found');

    if (oldUser.role_id === roleId) {
      throw new BadRequestException('User already has this role assigned');
    }

    const user = await this.prisma.users.update({
      where: { id: userId },
      data: { role_id: roleId, updated_at: new Date() },
      include: {
        roles: { select: { id: true, name: true, code: true } },
        employees: {
          select: {
            employee_code: true,
            full_name: true,
            email: true,
          },
        },
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ASSIGN_ROLE',
      entityType: 'USER',
      entityId: userId,
      oldValues: { role_id: oldUser.role_id, role_name: oldUser.roles?.name },
      newValues: { role_id: roleId, role_name: role.name },
    });

    return {
      message: `Role "${role.name}" assigned successfully`,
      user: this.formatUserRecord(user),
    };
  }

  // =========================
  // RESET PASSWORD
  // =========================
  async resetPassword(
    userId: string,
    temporaryPassword: string,
    actor?: ActorInfo,
  ) {
    this.preventSelfAction(userId, actor, 'reset the password of');

    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (temporaryPassword.length < 8) {
      throw new BadRequestException(
        'Temporary password must be at least 8 characters',
      );
    }

    const hashedPassword = await bcrypt.hash(
      temporaryPassword,
      PASSWORD_CONFIG.BCRYPT_ROUNDS,
    );
    const now = new Date();
    const passwordExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: userId },
        data: {
          password_hash: hashedPassword,
          must_change_password: true,
          password_changed_at: now,
          password_expires_at: passwordExpiresAt,
          is_locked: false,
          locked_until: null,
          login_attempt_count: 0,
          updated_at: now,
        },
      });

      await tx.password_history.create({
        data: {
          user_id: user.id,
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
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ADMIN_RESET_PASSWORD',
      entityType: 'USER',
      entityId: user.id,
      newValues: {
        target_username: user.username,
        must_change_password: true,
        sessions_revoked: true,
        account_unlocked: true,
      },
    });

    return {
      message:
        'Password reset successfully. User must change password on next login.',
    };
  }

  // =========================
  // ACTIVATE USER
  // =========================
  async activateUser(userId: string, actor?: ActorInfo) {
    this.preventSelfAction(userId, actor, 'activate');

    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.is_active) throw new BadRequestException('User is already active');

    const updated = await this.prisma.users.update({
      where: { id: userId },
      data: { is_active: true, updated_at: new Date() },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ACTIVATE_USER',
      entityType: 'USER',
      entityId: userId,
      oldValues: { is_active: false },
      newValues: { is_active: true },
    });

    return { message: 'User activated successfully' };
  }

  // =========================
  // DEACTIVATE USER
  // =========================
  async deactivateUser(userId: string, actor?: ActorInfo) {
    this.preventSelfAction(userId, actor, 'deactivate');

    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.is_active)
      throw new BadRequestException('User is already inactive');

    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: userId },
        data: { is_active: false, updated_at: now },
      });

      await tx.refresh_tokens.updateMany({
        where: { user_id: userId, is_revoked: false },
        data: {
          is_revoked: true,
          revoked_at: now,
          revoked_reason: 'USER_DEACTIVATED',
        },
      });
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'DEACTIVATE_USER',
      entityType: 'USER',
      entityId: userId,
      oldValues: { is_active: true },
      newValues: { is_active: false, sessions_revoked: true },
    });

    return { message: 'User deactivated and all sessions revoked' };
  }

  // =========================
  // UNLOCK USER
  // =========================
  async unlockUser(userId: string, actor?: ActorInfo) {
    const user = await this.prisma.users.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (!user.is_locked) throw new BadRequestException('User is not locked');

    await this.prisma.users.update({
      where: { id: userId },
      data: {
        is_locked: false,
        locked_until: null,
        login_attempt_count: 0,
        updated_at: new Date(),
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'UNLOCK_USER',
      entityType: 'USER',
      entityId: userId,
      oldValues: {
        is_locked: true,
        login_attempt_count: user.login_attempt_count,
      },
      newValues: { is_locked: false, login_attempt_count: 0 },
    });

    return { message: 'User account unlocked successfully' };
  }

  // =========================
  // GET USER SESSIONS
  // =========================
  async getUserSessions(userId: string): Promise<UserSessionsResponse> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, username: true },
    });
    if (!user) throw new NotFoundException('User not found');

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

    return {
      userId: user.id,
      username: user.username,
      sessions: sessions.map((s) => ({
        id: s.id,
        deviceInfo: s.device_info,
        ipAddress: s.ip_address,
        createdAt: s.created_at.toISOString(),
        expiresAt: s.expires_at.toISOString(),
        rememberMe: s.remember_me,
      })),
      total: sessions.length,
    };
  }

  // =========================
  // REVOKE USER SESSION
  // =========================
  async revokeUserSession(
    userId: string,
    sessionId: string,
    actor?: ActorInfo,
  ) {
    const session = await this.prisma.refresh_tokens.findFirst({
      where: { id: sessionId, user_id: userId, is_revoked: false },
    });
    if (!session)
      throw new NotFoundException('Session not found or already revoked');

    await this.prisma.refresh_tokens.update({
      where: { id: sessionId },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: 'ADMIN_REVOKED',
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ADMIN_REVOKE_SESSION',
      entityType: 'USER_SESSION',
      entityId: sessionId,
      newValues: {
        target_user_id: userId,
        session_id: sessionId,
        device_info: session.device_info,
        ip_address: session.ip_address,
      },
    });

    return { message: 'Session revoked successfully' };
  }

  // =========================
  // REVOKE ALL USER SESSIONS
  // =========================
  async revokeAllUserSessions(userId: string, actor?: ActorInfo) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, username: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const result = await this.prisma.refresh_tokens.updateMany({
      where: { user_id: userId, is_revoked: false },
      data: {
        is_revoked: true,
        revoked_at: new Date(),
        revoked_reason: 'ADMIN_REVOKED_ALL',
      },
    });

    await this.auditService.log({
      userId: actor?.userId,
      username: actor?.username,
      action: 'ADMIN_REVOKE_ALL_SESSIONS',
      entityType: 'USER',
      entityId: userId,
      newValues: {
        target_username: user.username,
        sessions_revoked: result.count,
      },
    });

    return {
      message: `All sessions revoked successfully (${result.count} session(s))`,
    };
  }

  // =========================
  // GET USER PERMISSIONS
  // =========================
  async getUserPermissions(userId: string): Promise<UserPermissionsResponse> {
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
    if (!user) throw new NotFoundException('User not found');

    const permissions = user.roles.role_permissions.map((rp) => ({
      id: rp.permissions.id,
      name: rp.permissions.name,
      code: rp.permissions.code,
      module: rp.permissions.module_name,
    }));

    return {
      role: user.roles.name,
      roleCode: user.roles.code,
      permissions,
      totalPermissions: permissions.length,
    };
  }

  // =========================
  // EXPORT USERS (CSV)
  // =========================
  async exportUsers(params: UserExportParams): Promise<CsvExportResult> {
    const now = new Date().toISOString().split('T')[0];
    const rangeLabel = this.getRangeLabelForExport(params.range);

    const where = this.buildUserWhere(params);

    const data = await this.prisma.users.findMany({
      where,
      include: {
        roles: { select: { name: true, code: true } },
        employees: {
          select: {
            employee_code: true,
            full_name: true,
            email: true,
            phone_number: true,
            hire_date: true,
            positions: { select: { title: true } },
            organization_nodes: { select: { name: true } },
          },
        },
      },
      orderBy: { created_at: 'desc' },
      take: 10000,
    });

    const headers = [
      'Employee Code',
      'Full Name',
      'Username',
      'Email',
      'Phone',
      'Position',
      'Department',
      'Role',
      'Status',
      'Locked',
      'Email Verified',
      'Last Login',
      'Created At',
    ];

    const rows = data.map((u) => [
      u.employees?.employee_code || '-',
      u.employees?.full_name || '-',
      u.username,
      u.employees?.email || '-',
      u.employees?.phone_number || '-',
      u.employees?.positions?.title || '-',
      u.employees?.organization_nodes?.name || '-',
      u.roles?.name || '-',
      u.is_active ? 'Active' : 'Inactive',
      u.is_locked ? 'Yes' : 'No',
      u.is_email_verified ? 'Yes' : 'No',
      u.last_login_at ? new Date(u.last_login_at).toLocaleString() : '-',
      new Date(u.created_at).toLocaleString(),
    ]);

    return {
      filename: `users-${rangeLabel}-${now}.csv`,
      csv: this.buildCsv(headers, rows),
    };
  }

  // =========================
  // CSV HELPERS
  // =========================
  private sanitizeCsvValue(value: string): string {
    if (!value || value.length === 0) return value;
    const firstChar = value.charAt(0);
    if (this.CSV_INJECTION_CHARS.includes(firstChar)) return `'${value}`;
    return value;
  }

  private buildCsv(headers: string[], rows: string[][]): string {
    const escapeCsvValue = (value: string): string => {
      const sanitized = this.sanitizeCsvValue(value);
      if (
        sanitized.includes(',') ||
        sanitized.includes('"') ||
        sanitized.includes('\n') ||
        sanitized.includes('\r')
      ) {
        return `"${sanitized.replace(/"/g, '""')}"`;
      }
      return sanitized;
    };

    const headerLine = headers.map(escapeCsvValue).join(',');
    const dataLines = rows.map((row) => row.map(escapeCsvValue).join(','));
    return [headerLine, ...dataLines].join('\n');
  }
}
