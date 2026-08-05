import { api } from '@/lib/api';
import type {
  DashboardOverviewResponse,
  LoginTrendItem,
  TrendRange,
  CardType,
  ActiveUsersResponse,
  FailedLoginsResponse,
  LockedAccountsResponse,
  PasswordChangesResponse,
  ActiveSessionsResponse,
  CardDetailResponse,
  PaginationParams,
} from '@/types/dashboard.types';

// =========================
// TYPE GUARDS
// =========================
function isActiveUsersResponse(
  response: CardDetailResponse,
  card: CardType
): response is ActiveUsersResponse {
  return card === 'activeUsers';
}

function isFailedLoginsResponse(
  response: CardDetailResponse,
  card: CardType
): response is FailedLoginsResponse {
  return card === 'failedLogins';
}

function isLockedAccountsResponse(
  response: CardDetailResponse,
  card: CardType
): response is LockedAccountsResponse {
  return card === 'lockedAccounts';
}

function isPasswordChangesResponse(
  response: CardDetailResponse,
  card: CardType
): response is PasswordChangesResponse {
  return card === 'passwordChanges';
}

function isActiveSessionsResponse(
  response: CardDetailResponse,
  card: CardType
): response is ActiveSessionsResponse {
  return card === 'activeSessions';
}

// =========================
// DASHBOARD SERVICE
// =========================
export const dashboardService = {
  /**
   * Fetch dashboard overview data
   */
  async getOverview(range: TrendRange = '7d'): Promise<DashboardOverviewResponse> {
    const response = await api.get<DashboardOverviewResponse>(
      '/dashboard/admin/overview',
      { params: { range } }
    );
    return response.data;
  },

  /**
   * Fetch login trend data for chart
   */
  async getLoginTrend(range: TrendRange = '7d'): Promise<LoginTrendItem[]> {
    const response = await api.get<LoginTrendItem[]>(
      '/dashboard/admin/login-trend',
      { params: { range } }
    );
    return response.data;
  },

  /**
   * Fetch active users detail
   */
  async getActiveUsersDetail(
    params: PaginationParams = {}
  ): Promise<ActiveUsersResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<ActiveUsersResponse>(
      '/dashboard/admin/details/activeUsers',
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Fetch failed logins detail
   */
  async getFailedLoginsDetail(
    params: PaginationParams = {}
  ): Promise<FailedLoginsResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<FailedLoginsResponse>(
      '/dashboard/admin/details/failedLogins',
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Fetch locked accounts detail
   */
  async getLockedAccountsDetail(
    params: PaginationParams = {}
  ): Promise<LockedAccountsResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<LockedAccountsResponse>(
      '/dashboard/admin/details/lockedAccounts',
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Fetch password changes detail
   */
  async getPasswordChangesDetail(
    params: PaginationParams = {}
  ): Promise<PasswordChangesResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<PasswordChangesResponse>(
      '/dashboard/admin/details/passwordChanges',
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Fetch active sessions detail
   */
  async getActiveSessionsDetail(
    params: PaginationParams = {}
  ): Promise<ActiveSessionsResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<ActiveSessionsResponse>(
      '/dashboard/admin/details/activeSessions',
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Generic card detail fetcher
   */
  async getCardDetail(
    card: CardType,
    params: PaginationParams = {}
  ): Promise<CardDetailResponse> {
    const { page = 1, limit = 50 } = params;
    const response = await api.get<CardDetailResponse>(
      `/dashboard/admin/details/${card}`,
      { params: { page, limit } }
    );
    return response.data;
  },

  /**
   * Get export URL for card data
   */
  getExportUrl(card: CardType): string {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
    return `${baseUrl}/dashboard/admin/export/card?card=${card}`;
  },

  /**
   * Get export URL for audit logs
   */
  getAuditExportUrl(search?: string, action?: string): string {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (action) params.set('action', action);
    const queryString = params.toString();
    return `${baseUrl}/dashboard/admin/export/audit-logs${queryString ? `?${queryString}` : ''}`;
  },

  /**
   * Get export URL for login history
   */
  getLoginHistoryExportUrl(status?: string): string {
    const baseUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    const queryString = params.toString();
    return `${baseUrl}/dashboard/admin/export/login-history${queryString ? `?${queryString}` : ''}`;
  },
};

// Export type guards for external use
export const typeGuards = {
  isActiveUsersResponse,
  isFailedLoginsResponse,
  isLockedAccountsResponse,
  isPasswordChangesResponse,
  isActiveSessionsResponse,
};

export default dashboardService;