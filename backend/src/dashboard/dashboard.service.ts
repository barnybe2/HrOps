import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as os from 'os';
import type {
  TrendRange,
  DateRangeParams,
  PaginationParams,
  PaginationWithRangeParams,
  LoginTrendRaw,
  LoginTrendItem,
  ServiceHealth,
  ServiceStatus,
  DashboardOverviewResponse,
  CsvExportResult,
  PaginatedResponse,
  ActiveUserDetail,
  InactiveUserDetail,
  FailedLoginDetail,
  LockedAccountDetail,
  PasswordChangeDetail,
  ActiveSessionDetail,
  MustChangePasswordDetail,
  ExpiringPasswordDetail,
  UnverifiedEmailDetail,
  PendingRoleAssignmentDetail,
  SystemInfo,
} from './dashboard.types';

export * from './dashboard.types';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);
  private readonly CSV_INJECTION_CHARS = ['=', '+', '-', '@', '\t', '\r', '\n'];

  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // REAL-TIME HEALTH CHECKS
  // =========================
  private async checkDatabase(): Promise<ServiceHealth> {
    const start = Date.now();
    const timestamp = new Date().toISOString();

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const latencyMs = Date.now() - start;

      // Determine status based on latency
      let status: ServiceStatus = 'UP';
      if (latencyMs > 500) {
        status = 'DEGRADED';
      }

      return { status, latencyMs, lastChecked: timestamp };
    } catch (err) {
      this.logger.error('Database health check failed', err);
      return {
        status: 'DOWN',
        latencyMs: Date.now() - start,
        lastChecked: timestamp,
      };
    }
  }

  private async checkAuth(): Promise<ServiceHealth> {
    const start = Date.now();
    const timestamp = new Date().toISOString();

    try {
      await this.prisma.$queryRaw`
        SELECT EXISTS(
          SELECT 1 FROM auth.users LIMIT 1
        ) AS accessible,
        EXISTS(
          SELECT 1 FROM auth.roles LIMIT 1
        ) AS roles_accessible,
        EXISTS(
          SELECT 1 FROM auth.refresh_tokens LIMIT 1
        ) AS tokens_accessible
      `;
      const latencyMs = Date.now() - start;

      let status: ServiceStatus = 'UP';
      if (latencyMs > 500) {
        status = 'DEGRADED';
      }

      return { status, latencyMs, lastChecked: timestamp };
    } catch (err) {
      this.logger.error('Auth health check failed', err);
      return {
        status: 'DOWN',
        latencyMs: Date.now() - start,
        lastChecked: timestamp,
      };
    }
  }

  private getApiHealth(): ServiceHealth {
    // API is UP if this code is executing
    return {
      status: 'UP',
      latencyMs: 0,
      lastChecked: new Date().toISOString(),
    };
  }

  // =========================
  // REAL-TIME SYSTEM METRICS
  // =========================
  private getSystemMetrics(): SystemInfo {
    const timestamp = new Date().toISOString();

    // Memory (System-wide)
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;
    const memoryPercentage = Math.round((usedMemory / totalMemory) * 100);

    // CPU
    const cpus = os.cpus();
    let totalIdle = 0;
    let totalTick = 0;

    for (const cpu of cpus) {
      for (const type in cpu.times) {
        totalTick += cpu.times[type as keyof typeof cpu.times];
      }
      totalIdle += cpu.times.idle;
    }

    const cpuPercentage = Math.round(100 - (totalIdle / totalTick) * 100);
    const loadAverage = os.loadavg();

    // Process-specific memory
    const processMemory = process.memoryUsage();

    return {
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0',
      uptime: Math.floor(process.uptime()),
      nodeVersion: process.version,
      platform: os.platform(),
      hostname: os.hostname(),
      memoryUsage: {
        used: Math.round(usedMemory / 1024 / 1024),
        total: Math.round(totalMemory / 1024 / 1024),
        free: Math.round(freeMemory / 1024 / 1024),
        percentage: memoryPercentage,
      },
      cpuUsage: {
        percentage: cpuPercentage,
        cores: cpus.length,
        model: cpus[0]?.model || 'Unknown',
        loadAverage: loadAverage.map((load) => Math.round(load * 100) / 100),
      },
      processInfo: {
        pid: process.pid,
        uptime: Math.floor(process.uptime()),
        nodeVersion: process.version,
        memoryUsage: {
          heapUsed: Math.round(processMemory.heapUsed / 1024 / 1024),
          heapTotal: Math.round(processMemory.heapTotal / 1024 / 1024),
          external: Math.round(processMemory.external / 1024 / 1024),
          rss: Math.round(processMemory.rss / 1024 / 1024),
        },
      },
      timestamp,
    };
  }

  // =========================
  // DATE RANGE HELPERS
  // =========================
  private getStartDate(range: TrendRange | string): Date {
    const now = new Date();
    now.setUTCHours(0, 0, 0, 0);

    switch (range) {
      case '7d':
        now.setDate(now.getDate() - 6);
        return now;
      case '30d':
        now.setDate(now.getDate() - 29);
        return now;
      case '90d':
        now.setDate(now.getDate() - 89);
        return now;
      case 'all':
        return new Date('2000-01-01');
      default:
        now.setDate(now.getDate() - 6);
        return now;
    }
  }

  private getDayCount(range: string): number {
    switch (range) {
      case '7d':
        return 7;
      case '30d':
        return 30;
      case '90d':
        return 90;
      case 'all':
        return 0;
      default:
        return 7;
    }
  }

  private generateDateRange(startDate: Date, endDate: Date): string[] {
    const dates: string[] = [];
    const current = new Date(startDate);
    current.setUTCHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setUTCHours(0, 0, 0, 0);

    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    return dates;
  }

  private getRangeLabelForExport(range: TrendRange | string): string {
    switch (range) {
      case '7d':
        return 'last-7-days';
      case '30d':
        return 'last-30-days';
      case '90d':
        return 'last-90-days';
      case 'all':
        return 'all-time';
      default:
        return 'last-7-days';
    }
  }

  // =========================
  // OVERVIEW
  // =========================
  async getOverview(
    params?: DateRangeParams,
  ): Promise<DashboardOverviewResponse> {
    const range = params?.range || '7d';

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const now = new Date();

    const passwordExpiryWindow = new Date();
    passwordExpiryWindow.setDate(passwordExpiryWindow.getDate() + 7);

    try {
      const [
        activeUsers,
        totalUsers,
        inactiveUsers,
        lockedAccounts,
        failedLoginsToday,
        successfulLoginsToday,
        passwordChangesToday,
        activeSessions,
        rememberMeSessions,
        mustChangePassword,
        expiringPasswords,
        unverifiedEmails,
        pendingRoleAssignments,
        dbHealth,
        authHealth,
      ] = await Promise.all([
        this.prisma.users.count({
          where: {
            is_active: true,
            last_login_at: { not: null },
          },
        }),
        this.prisma.users.count(),
        this.prisma.users.count({
          where: { is_active: false },
        }),
        this.prisma.users.count({
          where: { is_locked: true },
        }),
        this.prisma.login_history.count({
          where: {
            login_status: 'FAILED',
            attempted_at: { gte: todayStart },
          },
        }),
        this.prisma.login_history.count({
          where: {
            login_status: 'SUCCESS',
            attempted_at: { gte: todayStart },
          },
        }),
        this.prisma.password_history.count({
          where: {
            changed_at: { gte: todayStart },
          },
        }),
        this.prisma.refresh_tokens.count({
          where: {
            is_revoked: false,
            expires_at: { gt: now },
          },
        }),
        this.prisma.refresh_tokens.count({
          where: {
            is_revoked: false,
            expires_at: { gt: now },
            remember_me: true,
          },
        }),
        this.prisma.users.count({
          where: {
            is_active: true,
            must_change_password: true,
          },
        }),
        this.prisma.users.count({
          where: {
            is_active: true,
            password_expires_at: {
              not: null,
              gt: now,
              lte: passwordExpiryWindow,
            },
          },
        }),
        this.prisma.users.count({
          where: {
            is_active: true,
            is_email_verified: false,
          },
        }),
        this.prisma.role_assignment_requests.count({
          where: {
            status: 'PENDING',
          },
        }),
        this.checkDatabase(),
        this.checkAuth(),
      ]);

      const loginTrend = await this.getLoginTrend(range);

      return {
        overview: {
          activeUsers,
          totalUsers,
          inactiveUsers,
          failedLoginsToday,
          successfulLoginsToday,
          lockedAccounts,
          passwordChangesToday,
          activeSessions,
        },

        infrastructure: {
          api: this.getApiHealth(),
          database: dbHealth,
          authentication: authHealth,
        },

        security: {
          failedAttempts: failedLoginsToday,
          lockedAccounts,
          recentPasswordChanges: passwordChangesToday,
          activeSessions,
          mustChangePassword,
          expiringPasswords,
          unverifiedEmails,
        },

        sessions: {
          totalActive: activeSessions,
          rememberMeSessions,
          regularSessions: activeSessions - rememberMeSessions,
        },

        pendingActions: {
          roleAssignments: pendingRoleAssignments,
          total: pendingRoleAssignments,
        },

        activity: {
          uniqueUsers: activeUsers,
          successfulLogins: successfulLoginsToday,
          loginsToday: successfulLoginsToday + failedLoginsToday,
          loginTrend,
          trendRange: range,
        },

        system: this.getSystemMetrics(),
      };
    } catch (error) {
      this.logger.error('Failed to load dashboard overview', error);
      throw error;
    }
  }

  // =========================
  // LOGIN TREND
  // =========================
  async getLoginTrend(range: TrendRange = '7d'): Promise<LoginTrendItem[]> {
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setUTCHours(23, 59, 59, 999);

    const startOfRange = this.getStartDate(range);
    const dayCount = this.getDayCount(range);

    try {
      const aggregatedData = await this.prisma.$queryRaw<LoginTrendRaw[]>`
        SELECT 
          DATE(attempted_at AT TIME ZONE 'UTC') as date,
          login_status as status,
          COUNT(*) as count
        FROM auth.login_history
        WHERE attempted_at >= ${startOfRange}
          AND attempted_at <= ${todayEnd}
        GROUP BY DATE(attempted_at AT TIME ZONE 'UTC'), login_status
        ORDER BY date ASC
      `;

      const resultMap = new Map<string, { success: number; failed: number }>();

      if (range === 'all') {
        if (aggregatedData.length > 0) {
          const dates = aggregatedData.map(
            (row) => new Date(row.date).toISOString().split('T')[0],
          );
          const minDate = dates.reduce((a, b) => (a < b ? a : b));
          const maxDate = todayStart.toISOString().split('T')[0];

          const allDates = this.generateDateRange(
            new Date(minDate),
            new Date(maxDate),
          );

          for (const date of allDates) {
            resultMap.set(date, { success: 0, failed: 0 });
          }
        } else {
          const todayKey = todayStart.toISOString().split('T')[0];
          resultMap.set(todayKey, { success: 0, failed: 0 });
        }
      } else {
        for (let i = dayCount - 1; i >= 0; i--) {
          const d = new Date(todayStart);
          d.setDate(d.getDate() - i);
          const key = d.toISOString().split('T')[0];
          resultMap.set(key, { success: 0, failed: 0 });
        }
      }

      for (const row of aggregatedData) {
        const dateKey = new Date(row.date).toISOString().split('T')[0];

        if (!resultMap.has(dateKey)) {
          resultMap.set(dateKey, { success: 0, failed: 0 });
        }

        const entry = resultMap.get(dateKey)!;
        const count = Number(row.count);

        if (row.status === 'SUCCESS') {
          entry.success = count;
        } else {
          entry.failed += count;
        }
      }

      const sortedEntries = Array.from(resultMap.entries()).sort(([a], [b]) =>
        a.localeCompare(b),
      );

      return sortedEntries.map(([date, value]) => ({
        date,
        success: value.success,
        failed: value.failed,
        total: value.success + value.failed,
      }));
    } catch (error) {
      this.logger.error('Failed to fetch login trend', error);

      const fallbackMap = new Map<
        string,
        { success: number; failed: number }
      >();
      const days = dayCount || 7;

      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(todayStart);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        fallbackMap.set(key, { success: 0, failed: 0 });
      }

      return Array.from(fallbackMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, value]) => ({
          date,
          success: value.success,
          failed: value.failed,
          total: 0,
        }));
    }
  }

  // =========================
  // CARD DETAIL ENDPOINTS
  // =========================

  async getActiveUsersDetail(
    params: PaginationWithRangeParams,
  ): Promise<PaginatedResponse<ActiveUserDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const range = params.range || '7d';

    const startDate = this.getStartDate(range);

    const where = {
      is_active: true,
      last_login_at: { not: null, gte: startDate } as const,
    };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
              positions: { select: { title: true } },
              organization_nodes: { select: { name: true } },
            },
          },
        },
        orderBy: { last_login_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      range,
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.employees?.full_name || '-',
        employeeCode: u.employees?.employee_code || '-',
        email: u.employees?.email || '-',
        position: u.employees?.positions?.title || '-',
        department: u.employees?.organization_nodes?.name || '-',
        role: u.roles?.name || '-',
        roleCode: u.roles?.code || '-',
        lastLogin: u.last_login_at?.toISOString() || null,
        isLocked: u.is_locked,
      })),
    };
  }

  async getInactiveUsersDetail(
    params: PaginationParams,
  ): Promise<PaginatedResponse<InactiveUserDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;

    const where = { is_active: false };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
            },
          },
        },
        orderBy: { updated_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.employees?.full_name || '-',
        employeeCode: u.employees?.employee_code || '-',
        email: u.employees?.email || '-',
        role: u.roles?.name || '-',
        createdAt: u.created_at.toISOString(),
        lastLogin: u.last_login_at?.toISOString() || null,
      })),
    };
  }

  async getFailedLoginsDetail(
    params: PaginationWithRangeParams,
  ): Promise<PaginatedResponse<FailedLoginDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const range = params.range || '7d';

    const startDate = this.getStartDate(range);

    const where = {
      login_status: 'FAILED' as const,
      attempted_at: { gte: startDate },
    };

    const [total, data] = await Promise.all([
      this.prisma.login_history.count({ where }),
      this.prisma.login_history.findMany({
        where,
        include: {
          users: {
            select: {
              username: true,
              employees: {
                select: { full_name: true },
              },
            },
          },
        },
        orderBy: { attempted_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      range,
      data: data.map((l) => ({
        id: l.id,
        username: l.username_attempted || l.users?.username || '-',
        fullName: l.users?.employees?.full_name || '-',
        ipAddress: l.ip_address || '-',
        deviceInfo: l.device_info || '-',
        failureReason: l.failure_reason || '-',
        attemptedAt: l.attempted_at.toISOString(),
      })),
    };
  }

  async getLockedAccountsDetail(
    params: PaginationParams,
  ): Promise<PaginatedResponse<LockedAccountDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;

    const where = { is_locked: true };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
            },
          },
        },
        orderBy: { last_failed_login_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.employees?.full_name || '-',
        employeeCode: u.employees?.employee_code || '-',
        email: u.employees?.email || '-',
        role: u.roles?.name || '-',
        loginAttempts: u.login_attempt_count,
        lockedUntil: u.locked_until?.toISOString() || null,
        lastFailedLogin: u.last_failed_login_at?.toISOString() || null,
      })),
    };
  }

  async getPasswordChangesDetail(
    params: PaginationWithRangeParams,
  ): Promise<PaginatedResponse<PasswordChangeDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const range = params.range || '7d';

    const startDate = this.getStartDate(range);

    const where = {
      changed_at: { gte: startDate },
    };

    const [total, data] = await Promise.all([
      this.prisma.password_history.count({ where }),
      this.prisma.password_history.findMany({
        where,
        include: {
          users: {
            select: {
              username: true,
              employees: {
                select: { full_name: true, employee_code: true },
              },
            },
          },
        },
        orderBy: { changed_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      range,
      data: data.map((p) => ({
        id: p.id,
        username: p.users?.username || '-',
        fullName: p.users?.employees?.full_name || '-',
        employeeCode: p.users?.employees?.employee_code || '-',
        changedAt: p.changed_at.toISOString(),
      })),
    };
  }

  async getActiveSessionsDetail(
    params: PaginationWithRangeParams,
  ): Promise<PaginatedResponse<ActiveSessionDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const range = params.range || '7d';

    const startDate = this.getStartDate(range);

    const where = {
      is_revoked: false,
      expires_at: { gt: new Date() },
      created_at: { gte: startDate },
    };

    const [total, data] = await Promise.all([
      this.prisma.refresh_tokens.count({ where }),
      this.prisma.refresh_tokens.findMany({
        where,
        include: {
          users: {
            select: {
              username: true,
              employees: {
                select: { full_name: true },
              },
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
      range,
      data: data.map((s) => ({
        id: s.id,
        username: s.users?.username || '-',
        fullName: s.users?.employees?.full_name || '-',
        ipAddress: s.ip_address || '-',
        deviceInfo: s.device_info || '-',
        rememberMe: s.remember_me,
        createdAt: s.created_at.toISOString(),
        expiresAt: s.expires_at.toISOString(),
      })),
    };
  }

  async getMustChangePasswordDetail(
    params: PaginationParams,
  ): Promise<PaginatedResponse<MustChangePasswordDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;

    const where = {
      is_active: true,
      must_change_password: true,
    };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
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
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.employees?.full_name || '-',
        employeeCode: u.employees?.employee_code || '-',
        email: u.employees?.email || '-',
        role: u.roles?.name || '-',
        lastPasswordChange: u.password_changed_at?.toISOString() || null,
        createdAt: u.created_at.toISOString(),
      })),
    };
  }

  async getExpiringPasswordsDetail(
    params: PaginationParams,
  ): Promise<PaginatedResponse<ExpiringPasswordDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;

    const now = new Date();
    const expiryWindow = new Date();
    expiryWindow.setDate(expiryWindow.getDate() + 7);

    const where = {
      is_active: true,
      password_expires_at: {
        not: null,
        gt: now,
        lte: expiryWindow,
      },
    };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
            },
          },
        },
        orderBy: { password_expires_at: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map((u) => {
        const expiresAt = u.password_expires_at!;
        const daysUntilExpiry = Math.ceil(
          (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );

        return {
          id: u.id,
          username: u.username,
          fullName: u.employees?.full_name || '-',
          employeeCode: u.employees?.employee_code || '-',
          email: u.employees?.email || '-',
          role: u.roles?.name || '-',
          expiresAt: expiresAt.toISOString(),
          daysUntilExpiry,
        };
      }),
    };
  }

  async getUnverifiedEmailsDetail(
    params: PaginationParams,
  ): Promise<PaginatedResponse<UnverifiedEmailDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;

    const where = {
      is_active: true,
      is_email_verified: false,
    };

    const [total, data] = await Promise.all([
      this.prisma.users.count({ where }),
      this.prisma.users.findMany({
        where,
        include: {
          roles: { select: { name: true, code: true } },
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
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
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.employees?.full_name || '-',
        employeeCode: u.employees?.employee_code || '-',
        email: u.employees?.email || '-',
        role: u.roles?.name || '-',
        createdAt: u.created_at.toISOString(),
      })),
    };
  }

  async getPendingRoleAssignmentsDetail(
    params: PaginationWithRangeParams,
  ): Promise<PaginatedResponse<PendingRoleAssignmentDetail>> {
    const page = params.page || 1;
    const limit = params.limit || 50;
    const range = params.range || '7d';

    const startDate = this.getStartDate(range);

    const where = {
      status: 'PENDING',
      created_at: { gte: startDate },
    };

    const [total, data] = await Promise.all([
      this.prisma.role_assignment_requests.count({ where }),
      this.prisma.role_assignment_requests.findMany({
        where,
        include: {
          employees: {
            select: {
              full_name: true,
              employee_code: true,
              email: true,
            },
          },
          users_role_assignment_requests_user_idTousers: {
            select: {
              username: true,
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
      range,
      data: data.map((r) => ({
        id: r.id,
        username:
          r.users_role_assignment_requests_user_idTousers?.username || '-',
        fullName: r.employees?.full_name || '-',
        employeeCode: r.employees?.employee_code || '-',
        email: r.employees?.email || '-',
        requestedAt: r.created_at.toISOString(),
        status: r.status,
      })),
    };
  }

  // =========================
  // EXPORT DATA (CSV FORMAT)
  // =========================
  async exportCardData(
    card: string,
    range: TrendRange = '7d',
  ): Promise<CsvExportResult> {
    const now = new Date().toISOString().split('T')[0];
    const rangeLabel = this.getRangeLabelForExport(range);

    switch (card) {
      case 'activeUsers': {
        const result = await this.getActiveUsersDetail({
          page: 1,
          limit: 10000,
          range,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Position',
          'Department',
          'Role',
          'Last Login',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.position,
          r.department,
          r.role,
          r.lastLogin ? new Date(r.lastLogin).toLocaleString() : '-',
        ]);
        return {
          filename: `active-users-${rangeLabel}-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'inactiveUsers': {
        const result = await this.getInactiveUsersDetail({
          page: 1,
          limit: 10000,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Role',
          'Created At',
          'Last Login',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.role,
          new Date(r.createdAt).toLocaleString(),
          r.lastLogin ? new Date(r.lastLogin).toLocaleString() : '-',
        ]);
        return {
          filename: `inactive-users-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'failedLogins': {
        const result = await this.getFailedLoginsDetail({
          page: 1,
          limit: 10000,
          range,
        });
        const headers = [
          'Username',
          'Full Name',
          'IP Address',
          'Device',
          'Failure Reason',
          'Attempted At',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.ipAddress,
          r.deviceInfo,
          r.failureReason,
          new Date(r.attemptedAt).toLocaleString(),
        ]);
        return {
          filename: `failed-logins-${rangeLabel}-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'lockedAccounts': {
        const result = await this.getLockedAccountsDetail({
          page: 1,
          limit: 10000,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Role',
          'Login Attempts',
          'Locked Until',
          'Last Failed Login',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.role,
          String(r.loginAttempts),
          r.lockedUntil ? new Date(r.lockedUntil).toLocaleString() : '-',
          r.lastFailedLogin
            ? new Date(r.lastFailedLogin).toLocaleString()
            : '-',
        ]);
        return {
          filename: `locked-accounts-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'passwordChanges': {
        const result = await this.getPasswordChangesDetail({
          page: 1,
          limit: 10000,
          range,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Changed At',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          new Date(r.changedAt).toLocaleString(),
        ]);
        return {
          filename: `password-changes-${rangeLabel}-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'activeSessions': {
        const result = await this.getActiveSessionsDetail({
          page: 1,
          limit: 10000,
          range,
        });
        const headers = [
          'Username',
          'Full Name',
          'IP Address',
          'Device',
          'Remember Me',
          'Created At',
          'Expires At',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.ipAddress,
          r.deviceInfo,
          r.rememberMe ? 'Yes' : 'No',
          new Date(r.createdAt).toLocaleString(),
          new Date(r.expiresAt).toLocaleString(),
        ]);
        return {
          filename: `active-sessions-${rangeLabel}-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'mustChangePassword': {
        const result = await this.getMustChangePasswordDetail({
          page: 1,
          limit: 10000,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Role',
          'Last Password Change',
          'Account Created',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.role,
          r.lastPasswordChange
            ? new Date(r.lastPasswordChange).toLocaleString()
            : 'Never',
          new Date(r.createdAt).toLocaleString(),
        ]);
        return {
          filename: `must-change-password-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'expiringPasswords': {
        const result = await this.getExpiringPasswordsDetail({
          page: 1,
          limit: 10000,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Role',
          'Expires At',
          'Days Until Expiry',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.role,
          new Date(r.expiresAt).toLocaleString(),
          String(r.daysUntilExpiry),
        ]);
        return {
          filename: `expiring-passwords-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'unverifiedEmails': {
        const result = await this.getUnverifiedEmailsDetail({
          page: 1,
          limit: 10000,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Role',
          'Account Created',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          r.role,
          new Date(r.createdAt).toLocaleString(),
        ]);
        return {
          filename: `unverified-emails-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      case 'pendingRoleAssignments': {
        const result = await this.getPendingRoleAssignmentsDetail({
          page: 1,
          limit: 10000,
          range,
        });
        const headers = [
          'Username',
          'Full Name',
          'Employee Code',
          'Email',
          'Requested At',
          'Status',
        ];
        const rows = result.data.map((r) => [
          r.username,
          r.fullName,
          r.employeeCode,
          r.email,
          new Date(r.requestedAt).toLocaleString(),
          r.status,
        ]);
        return {
          filename: `pending-role-assignments-${rangeLabel}-${now}.csv`,
          csv: this.buildCsv(headers, rows),
        };
      }

      default:
        throw new Error(`Unknown card type: ${card}`);
    }
  }

  async exportAuditLogs(
    search?: string,
    action?: string,
  ): Promise<CsvExportResult> {
    const now = new Date().toISOString().split('T')[0];

    const where: any = {};
    if (action) where.action = action;
    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { entity_type: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
      ];
    }

    const data = await this.prisma.audit_logs.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 10000,
    });

    const headers = [
      'User',
      'Action',
      'Entity Type',
      'Entity ID',
      'Status',
      'IP Address',
      'Date & Time',
    ];
    const rows = data.map((l) => [
      l.username || '-',
      l.action,
      l.entity_type,
      l.entity_id || '-',
      l.status || '-',
      l.ip_address || '-',
      new Date(l.created_at).toLocaleString(),
    ]);

    return {
      filename: `audit-logs-${now}.csv`,
      csv: this.buildCsv(headers, rows),
    };
  }

  async exportLoginHistory(
    status?: string,
    range: TrendRange = '7d',
  ): Promise<CsvExportResult> {
    const now = new Date().toISOString().split('T')[0];
    const rangeLabel = this.getRangeLabelForExport(range);
    const startDate = this.getStartDate(range);

    const where: any = {
      attempted_at: { gte: startDate },
    };
    if (status) where.login_status = status;

    const data = await this.prisma.login_history.findMany({
      where,
      include: {
        users: {
          select: {
            username: true,
            employees: { select: { full_name: true } },
          },
        },
      },
      orderBy: { attempted_at: 'desc' },
      take: 10000,
    });

    const headers = [
      'Username',
      'Full Name',
      'Status',
      'IP Address',
      'Device Info',
      'Failure Reason',
      'Attempted At',
    ];
    const rows = data.map((l) => [
      l.username_attempted || l.users?.username || '-',
      l.users?.employees?.full_name || '-',
      l.login_status,
      l.ip_address || '-',
      l.device_info || '-',
      l.failure_reason || '-',
      new Date(l.attempted_at).toLocaleString(),
    ]);

    return {
      filename: `login-history-${rangeLabel}-${now}.csv`,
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
