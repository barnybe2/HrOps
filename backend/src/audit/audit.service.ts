import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AuditDateRange,
  AuditLogCreateInput,
  AuditLogFilters,
  AuditLogResponse,
  AuditLogRecord,
  LoginHistoryFilters,
  LoginHistoryResponse,
  LoginHistoryRecord,
  CsvExportResult,
  AuditFilterOptions,
} from './audit.types';

export * from './audit.types';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  private readonly CSV_INJECTION_CHARS = ['=', '+', '-', '@', '\t', '\r', '\n'];

  constructor(private readonly prisma: PrismaService) {}

  // =========================
  // DATE RANGE HELPER
  // =========================
  private getStartDate(
    range: AuditDateRange | string | undefined,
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
    range: AuditDateRange | string | undefined,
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
  // CREATE AUDIT LOG
  // =========================
  async log(data: AuditLogCreateInput): Promise<AuditLogRecord> {
    try {
      const result = await this.prisma.audit_logs.create({
        data: {
          user_id: data.userId,
          username: data.username,
          action: data.action,
          entity_type: data.entityType,
          entity_id: data.entityId,
          old_values: data.oldValues ?? undefined,
          new_values: data.newValues ?? undefined,
          ip_address: data.ipAddress,
          user_agent: data.userAgent,
          status: data.status ?? 'SUCCESS',
        },
      });

      return result;
    } catch (error) {
      this.logger.error('Failed to create audit log', error);
      throw error;
    }
  }

  // =========================
  // GET SINGLE AUDIT LOG
  // =========================
  async findById(id: string): Promise<AuditLogRecord> {
    const log = await this.prisma.audit_logs.findUnique({
      where: { id },
    });

    if (!log) {
      throw new NotFoundException(`Audit log with ID ${id} not found`);
    }

    return log;
  }

  // =========================
  // GET ALL AUDIT LOGS
  // =========================
  async findAll(params: AuditLogFilters): Promise<AuditLogResponse> {
    const { page, limit, search, action, entityType, username, status, range } =
      params;

    const startDate = this.getStartDate(range);

    // Build where clause
    const where: any = {};

    if (action) {
      where.action = action;
    }

    if (entityType) {
      where.entity_type = entityType;
    }

    if (username) {
      where.username = {
        contains: username,
        mode: 'insensitive',
      };
    }

    if (status) {
      where.status = status;
    }

    if (startDate) {
      where.created_at = {
        gte: startDate,
      };
    }

    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { entity_type: { contains: search, mode: 'insensitive' } },
        { action: { contains: search, mode: 'insensitive' } },
        { entity_id: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Build where clause for success count (merge current filters + status override)
    const successWhere = { ...where };
    delete successWhere.status;
    const failedWhere = { ...where };
    delete failedWhere.status;

    // Get total counts for summary (with filters applied except pagination)
    const [total, successCount, failedCount, data] = await Promise.all([
      this.prisma.audit_logs.count({ where }),
      this.prisma.audit_logs.count({
        where: { ...successWhere, status: 'SUCCESS' },
      }),
      this.prisma.audit_logs.count({
        where: { ...failedWhere, status: 'FAILED' },
      }),
      this.prisma.audit_logs.findMany({
        where,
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
        totalLogs: total,
        successCount,
        failedCount,
      },
      appliedFilters: {
        search,
        action,
        entityType,
        username,
        status,
        range,
      },
      data: data as unknown as AuditLogRecord[],
    };
  }

  // =========================
  // GET FILTER OPTIONS
  // =========================
  async getFilterOptions(): Promise<AuditFilterOptions> {
    const [actions, entityTypes] = await Promise.all([
      this.prisma.audit_logs.findMany({
        select: { action: true },
        distinct: ['action'],
        orderBy: { action: 'asc' },
      }),
      this.prisma.audit_logs.findMany({
        select: { entity_type: true },
        distinct: ['entity_type'],
        orderBy: { entity_type: 'asc' },
      }),
    ]);

    return {
      actions: actions.map((a) => a.action),
      entityTypes: entityTypes.map((e) => e.entity_type),
      statuses: ['SUCCESS', 'FAILED'],
    };
  }

  // =========================
  // GET DISTINCT ACTIONS (Legacy support)
  // =========================
  async getDistinctActions(): Promise<string[]> {
    const actions = await this.prisma.audit_logs.findMany({
      select: { action: true },
      distinct: ['action'],
      orderBy: { action: 'asc' },
    });

    return actions.map((a) => a.action);
  }

  // =========================
  // GET LOGIN HISTORY
  // =========================
  async getLoginHistory(
    params: LoginHistoryFilters,
  ): Promise<LoginHistoryResponse> {
    const { page, limit, search, status, range } = params;

    const startDate = this.getStartDate(range);

    // Build where clause
    const where: any = {};

    if (status) {
      where.login_status = status;
    }

    if (startDate) {
      where.attempted_at = {
        gte: startDate,
      };
    }

    if (search) {
      where.OR = [
        { username_attempted: { contains: search, mode: 'insensitive' } },
        { ip_address: { contains: search, mode: 'insensitive' } },
        {
          users: {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              {
                employees: {
                  full_name: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          },
        },
      ];
    }

    // Build where clause for success/failed counts
    const successWhere = { ...where };
    delete successWhere.login_status;
    const failedWhere = { ...where };
    delete failedWhere.login_status;

    // Get counts for summary
    const [total, successCount, failedCount, data] = await Promise.all([
      this.prisma.login_history.count({ where }),
      this.prisma.login_history.count({
        where: { ...successWhere, login_status: 'SUCCESS' },
      }),
      this.prisma.login_history.count({
        where: { ...failedWhere, login_status: 'FAILED' },
      }),
      this.prisma.login_history.findMany({
        where,
        orderBy: { attempted_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          users: {
            select: {
              username: true,
              employees: {
                select: {
                  full_name: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      summary: {
        totalAttempts: total,
        successCount,
        failedCount,
      },
      appliedFilters: {
        search,
        status,
        range,
      },
      data: data as unknown as LoginHistoryRecord[],
    };
  }

  // =========================
  // GET SINGLE LOGIN HISTORY
  // =========================
  async getLoginHistoryById(id: string): Promise<LoginHistoryRecord> {
    const log = await this.prisma.login_history.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            username: true,
            employees: {
              select: {
                full_name: true,
                email: true,
                employee_code: true,
              },
            },
          },
        },
      },
    });

    if (!log) {
      throw new NotFoundException(`Login history with ID ${id} not found`);
    }

    return log;
  }

  // =========================
  // EXPORT AUDIT LOGS (CSV)
  // =========================
  async exportAuditLogs(
    params: Omit<AuditLogFilters, 'page' | 'limit'>,
  ): Promise<CsvExportResult> {
    const { search, action, entityType, username, status, range } = params;
    const now = new Date().toISOString().split('T')[0];
    const rangeLabel = this.getRangeLabelForExport(range);

    const startDate = this.getStartDate(range);

    const where: any = {};

    if (action) where.action = action;
    if (entityType) where.entity_type = entityType;
    if (username) where.username = { contains: username, mode: 'insensitive' };
    if (status) where.status = status;
    if (startDate) where.created_at = { gte: startDate };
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
      'User Agent',
      'Date & Time',
    ];

    const rows = data.map((l) => [
      l.username || '-',
      l.action,
      l.entity_type,
      l.entity_id || '-',
      l.status || '-',
      l.ip_address || '-',
      l.user_agent || '-',
      new Date(l.created_at).toLocaleString(),
    ]);

    return {
      filename: `audit-logs-${rangeLabel}-${now}.csv`,
      csv: this.buildCsv(headers, rows),
    };
  }

  // =========================
  // EXPORT LOGIN HISTORY (CSV)
  // =========================
  async exportLoginHistory(
    params: Omit<LoginHistoryFilters, 'page' | 'limit'>,
  ): Promise<CsvExportResult> {
    const { search, status, range } = params;
    const now = new Date().toISOString().split('T')[0];
    const rangeLabel = this.getRangeLabelForExport(range);

    const startDate = this.getStartDate(range);

    const where: any = {};

    if (status) where.login_status = status;
    if (startDate) where.attempted_at = { gte: startDate };
    if (search) {
      where.OR = [
        { username_attempted: { contains: search, mode: 'insensitive' } },
        { ip_address: { contains: search, mode: 'insensitive' } },
      ];
    }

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
      'User Agent',
      'Failure Reason',
      'Attempted At',
    ];

    const rows = data.map((l) => [
      l.username_attempted || l.users?.username || '-',
      l.users?.employees?.full_name || '-',
      l.login_status,
      l.ip_address || '-',
      l.device_info || '-',
      l.user_agent || '-',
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
