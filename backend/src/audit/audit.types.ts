import { Prisma } from '@prisma/client';

// =========================
// DATE RANGE TYPES
// =========================
export type AuditDateRange = '1d' | '7d' | '30d' | '90d' | 'all';

// =========================
// JSON TYPES (Audit-safe)
// =========================
// Use Record<string, any> for inputs since DTOs/classes don't satisfy Prisma.InputJsonValue
// Prisma.JsonValue for outputs since that's what Prisma returns
type AuditJsonInput = Record<string, any> | undefined;
type AuditJsonOutput = Prisma.JsonValue;

// =========================
// PAGINATION TYPES
// =========================
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: T[];
}

// =========================
// AUDIT LOG TYPES
// =========================
export interface AuditLogCreateInput {
  userId?: string;
  username?: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status?: 'SUCCESS' | 'FAILED';
}

export interface AuditLogRecord {
  id: string;
  user_id: string | null;
  username: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: AuditJsonOutput;
  new_values: AuditJsonOutput;
  ip_address: string | null;
  user_agent: string | null;
  status: string | null;
  created_at: Date;
}

export interface AuditLogFilters extends PaginationParams {
  search?: string;
  action?: string;
  entityType?: string;
  username?: string;
  status?: string;
  range?: AuditDateRange;
}

export interface AuditLogResponse extends PaginatedResponse<AuditLogRecord> {
  summary: {
    totalLogs: number;
    successCount: number;
    failedCount: number;
  };
  appliedFilters: {
    search?: string;
    action?: string;
    entityType?: string;
    username?: string;
    status?: string;
    range?: string;
  };
}

// =========================
// LOGIN HISTORY TYPES
// =========================
export interface LoginHistoryRecord {
  id: string;
  user_id: string | null;
  username_attempted: string | null;
  login_status: string;
  ip_address: string | null;
  user_agent: string | null;
  device_info: string | null;
  failure_reason: string | null;
  attempted_at: Date;
  users?: {
    username: string;
    employees?: {
      full_name: string | null;
    } | null;
  } | null;
}

export interface LoginHistoryFilters extends PaginationParams {
  search?: string;
  status?: string;
  range?: AuditDateRange;
}

export interface LoginHistoryResponse extends PaginatedResponse<LoginHistoryRecord> {
  summary: {
    totalAttempts: number;
    successCount: number;
    failedCount: number;
  };
  appliedFilters: {
    search?: string;
    status?: string;
    range?: string;
  };
}

// =========================
// EXPORT TYPES
// =========================
export interface CsvExportResult {
  filename: string;
  csv: string;
}

// =========================
// FILTER OPTIONS TYPES
// =========================
export interface AuditFilterOptions {
  actions: string[];
  entityTypes: string[];
  statuses: string[];
}
