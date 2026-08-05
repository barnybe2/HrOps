// =========================
// DATE RANGE TYPES
// =========================
export type AuditDateRange = '1d' | '7d' | '30d' | '90d' | 'all';

// =========================
// AUDIT LOG TYPES
// =========================
export interface AuditLog {
  id: string;
  user_id: string | null;
  username: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  status: string | null;
  created_at: string;
}

export interface AuditLogSummary {
  totalLogs: number;
  successCount: number;
  failedCount: number;
}

export interface AuditLogFilters {
  search?: string;
  action?: string;
  entityType?: string;
  username?: string;
  status?: string;
  range?: AuditDateRange;
}

export interface AuditLogResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: AuditLogSummary;
  appliedFilters: AuditLogFilters;
  data: AuditLog[];
}

// =========================
// LOGIN HISTORY TYPES
// =========================
export interface LoginHistoryUser {
  username: string;
  employees?: {
    full_name: string | null;
    email?: string | null;
    employee_code?: string | null;
  } | null;
}

export interface LoginHistory {
  id: string;
  user_id: string | null;
  username_attempted: string | null;
  login_status: string;
  ip_address: string | null;
  user_agent: string | null;
  device_info: string | null;
  failure_reason: string | null;
  attempted_at: string;
  users?: LoginHistoryUser | null;
}

export interface LoginHistorySummary {
  totalAttempts: number;
  successCount: number;
  failedCount: number;
}

export interface LoginHistoryFilters {
  search?: string;
  status?: string;
  range?: AuditDateRange;
}

export interface LoginHistoryResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  summary: LoginHistorySummary;
  appliedFilters: LoginHistoryFilters;
  data: LoginHistory[];
}

// =========================
// FILTER OPTIONS
// =========================
export interface AuditFilterOptions {
  actions: string[];
  entityTypes: string[];
  statuses: string[];
}

// =========================
// EXPORT PARAMS
// =========================
export interface AuditExportParams {
  search?: string;
  action?: string;
  entityType?: string;
  username?: string;
  status?: string;
  range?: AuditDateRange;
}

export interface LoginHistoryExportParams {
  search?: string;
  status?: string;
  range?: AuditDateRange;
}