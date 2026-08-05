import { api } from '@/lib/api';
import type {
  AuditLogResponse,
  AuditFilterOptions,
  LoginHistoryResponse,
  AuditLog,
  LoginHistory,
  AuditDateRange,
  AuditExportParams,
  LoginHistoryExportParams,
} from '@/types/audit';

// =========================
// GET AUDIT LOGS
// =========================
export const getAuditLogs = async (
  page = 1,
  limit = 20,
  filters: {
    search?: string;
    action?: string;
    entityType?: string;
    username?: string;
    status?: string;
    range?: AuditDateRange;
  } = {},
): Promise<AuditLogResponse> => {
  const response = await api.get<AuditLogResponse>('/audit-logs', {
    params: {
      page,
      limit,
      ...filters,
    },
  });

  return response.data;
};

// =========================
// GET SINGLE AUDIT LOG
// =========================
export const getAuditLogById = async (id: string): Promise<AuditLog> => {
  const response = await api.get<AuditLog>(`/audit-logs/${id}`);
  return response.data;
};

// =========================
// GET FILTER OPTIONS
// =========================
export const getFilterOptions = async (): Promise<AuditFilterOptions> => {
  const response = await api.get<AuditFilterOptions>('/audit-logs/filter-options');
  return response.data;
};

// =========================
// GET DISTINCT ACTIONS (Legacy)
// =========================
export const getDistinctActions = async (): Promise<string[]> => {
  const response = await api.get<string[]>('/audit-logs/distinct-actions');
  return response.data;
};

// =========================
// GET LOGIN HISTORY
// =========================
export const getLoginHistory = async (
  page = 1,
  limit = 50,
  filters: {
    search?: string;
    status?: string;
    range?: AuditDateRange;
  } = {},
): Promise<LoginHistoryResponse> => {
  const response = await api.get<LoginHistoryResponse>('/audit-logs/login-history', {
    params: {
      page,
      limit,
      ...filters,
    },
  });

  return response.data;
};

// =========================
// GET SINGLE LOGIN HISTORY
// =========================
export const getLoginHistoryById = async (id: string): Promise<LoginHistory> => {
  const response = await api.get<LoginHistory>(`/audit-logs/login-history/${id}`);
  return response.data;
};

// =========================
// EXPORT AUDIT LOGS (Authenticated download)
// =========================
export const exportAuditLogs = async (
  params: AuditExportParams = {},
): Promise<void> => {
  try {
    const response = await api.get('/audit-logs/export', {
      params: {
        search: params.search || undefined,
        action: params.action || undefined,
        entityType: params.entityType || undefined,
        username: params.username || undefined,
        status: params.status || undefined,
        range: params.range || undefined,
      },
      responseType: 'blob',
    });

    // Extract filename from Content-Disposition header
    const contentDisposition = response.headers['content-disposition'];
    let filename = 'audit-logs.csv';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?(.+?)"?$/);
      if (match) {
        filename = match[1];
      }
    }

    // Create blob and trigger download
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to export audit logs:', error);
    throw error;
  }
};

// =========================
// EXPORT LOGIN HISTORY (Authenticated download)
// =========================
export const exportLoginHistory = async (
  params: LoginHistoryExportParams = {},
): Promise<void> => {
  try {
    const response = await api.get('/audit-logs/login-history/export', {
      params: {
        search: params.search || undefined,
        status: params.status || undefined,
        range: params.range || undefined,
      },
      responseType: 'blob',
    });

    // Extract filename from Content-Disposition header
    const contentDisposition = response.headers['content-disposition'];
    let filename = 'login-history.csv';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?(.+?)"?$/);
      if (match) {
        filename = match[1];
      }
    }

    // Create blob and trigger download
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to export login history:', error);
    throw error;
  }
};