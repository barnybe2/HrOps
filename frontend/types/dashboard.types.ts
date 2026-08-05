// =========================
// SERVICE HEALTH TYPES
// =========================
export type ServiceStatus = 'UP' | 'DOWN' | 'DEGRADED';
export type EffectiveStatus = 'UP' | 'DOWN' | 'DEGRADED';

export interface ServiceHealth {
  status: ServiceStatus;
  latencyMs: number;
  lastChecked: string;
}

// =========================
// SYSTEM INFO (REAL-TIME)
// =========================
export interface MemoryUsage {
  used: number;
  total: number;
  free: number;
  percentage: number;
}

export interface CpuUsage {
  percentage: number;
  cores: number;
  model: string;
  loadAverage: number[];
}

export interface ProcessMemory {
  heapUsed: number;
  heapTotal: number;
  external: number;
  rss: number;
}

export interface ProcessInfo {
  pid: number;
  uptime: number;
  nodeVersion: string;
  memoryUsage: ProcessMemory;
}

export interface SystemInfo {
  environment: string;
  version: string;
  uptime: number;
  nodeVersion: string;
  platform: string;
  hostname: string;
  memoryUsage: MemoryUsage;
  cpuUsage: CpuUsage;
  processInfo: ProcessInfo;
  timestamp: string;
}

// =========================
// OVERVIEW RESPONSE
// =========================
export interface DashboardOverview {
  activeUsers: number;
  totalUsers: number;
  inactiveUsers: number;
  failedLoginsToday: number;
  successfulLoginsToday: number;
  lockedAccounts: number;
  passwordChangesToday: number;
  activeSessions: number;
}

export interface InfrastructureHealth {
  api: ServiceHealth;
  database: ServiceHealth;
  authentication: ServiceHealth;
}

export interface SecurityMetrics {
  failedAttempts: number;
  lockedAccounts: number;
  recentPasswordChanges: number;
  activeSessions: number;
  mustChangePassword: number;
  expiringPasswords: number;
  unverifiedEmails: number;
}

export interface SessionMetrics {
  totalActive: number;
  rememberMeSessions: number;
  regularSessions: number;
}

export interface PendingActions {
  roleAssignments: number;
  total: number;
}

export interface LoginTrendItem {
  date: string;
  success: number;
  failed: number;
  total: number;
}

export type TrendRange = '7d' | '30d' | '90d' | 'all';

export interface ActivityMetrics {
  uniqueUsers: number;
  successfulLogins: number;
  loginsToday: number;
  loginTrend: LoginTrendItem[];
  trendRange: TrendRange;
}

export interface DashboardOverviewResponse {
  overview: DashboardOverview;
  infrastructure: InfrastructureHealth;
  security: SecurityMetrics;
  sessions: SessionMetrics;
  pendingActions: PendingActions;
  activity: ActivityMetrics;
  system: SystemInfo;
}

// =========================
// PAGINATION
// =========================
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  range?: string;
  data: T[];
}

// =========================
// CARD DETAIL TYPES
// =========================
export type CardType =
  | 'activeUsers'
  | 'inactiveUsers'
  | 'failedLogins'
  | 'lockedAccounts'
  | 'passwordChanges'
  | 'activeSessions'
  | 'mustChangePassword'
  | 'expiringPasswords'
  | 'unverifiedEmails'
  | 'pendingRoleAssignments';

export interface ActiveUserDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  position: string;
  department: string;
  role: string;
  roleCode: string;
  lastLogin: string | null;
  isLocked: boolean;
}

export type ActiveUsersResponse = PaginatedResponse<ActiveUserDetail>;

export interface InactiveUserDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  createdAt: string;
  lastLogin: string | null;
}

export type InactiveUsersResponse = PaginatedResponse<InactiveUserDetail>;

export interface FailedLoginDetail {
  id: string;
  username: string;
  fullName: string;
  ipAddress: string;
  deviceInfo: string;
  failureReason: string;
  attemptedAt: string;
}

export type FailedLoginsResponse = PaginatedResponse<FailedLoginDetail>;

export interface LockedAccountDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  loginAttempts: number;
  lockedUntil: string | null;
  lastFailedLogin: string | null;
}

export type LockedAccountsResponse = PaginatedResponse<LockedAccountDetail>;

export interface PasswordChangeDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  changedAt: string;
}

export type PasswordChangesResponse = PaginatedResponse<PasswordChangeDetail>;

export interface ActiveSessionDetail {
  id: string;
  username: string;
  fullName: string;
  ipAddress: string;
  deviceInfo: string;
  rememberMe: boolean;
  createdAt: string;
  expiresAt: string;
}

export type ActiveSessionsResponse = PaginatedResponse<ActiveSessionDetail>;

export interface MustChangePasswordDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  lastPasswordChange: string | null;
  createdAt: string;
}

export type MustChangePasswordResponse = PaginatedResponse<MustChangePasswordDetail>;

export interface ExpiringPasswordDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  expiresAt: string;
  daysUntilExpiry: number;
}

export type ExpiringPasswordsResponse = PaginatedResponse<ExpiringPasswordDetail>;

export interface UnverifiedEmailDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  createdAt: string;
}

export type UnverifiedEmailsResponse = PaginatedResponse<UnverifiedEmailDetail>;

export interface PendingRoleAssignmentDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  requestedAt: string;
  status: string;
}

export type PendingRoleAssignmentsResponse = PaginatedResponse<PendingRoleAssignmentDetail>;

export type CardDetailResponse =
  | ActiveUsersResponse
  | InactiveUsersResponse
  | FailedLoginsResponse
  | LockedAccountsResponse
  | PasswordChangesResponse
  | ActiveSessionsResponse
  | MustChangePasswordResponse
  | ExpiringPasswordsResponse
  | UnverifiedEmailsResponse
  | PendingRoleAssignmentsResponse;

// =========================
// COMPONENT PROP TYPES
// =========================
export interface OverviewCardsProps {
  activeUsers: number;
  failedLoginsToday: number;
  lockedAccounts: number;
  passwordChangesToday: number;
  onCardClick?: (card: CardType) => void;
}

export interface SecurityCardsProps {
  mustChangePassword: number;
  expiringPasswords: number;
  unverifiedEmails: number;
  lockedAccounts: number;
  onCardClick?: (card: CardType) => void;
}

export interface PendingActionsCardProps {
  roleAssignments: number;
  onCardClick?: (card: CardType) => void;
}

export interface SessionMetricsCardProps {
  totalActive: number;
  rememberMeSessions: number;
  regularSessions: number;
  onCardClick?: (card: CardType) => void;
}

export interface LoginStatusChartProps {
  loginTrend: LoginTrendItem[];
  trendRange?: TrendRange;
  onRangeChange?: (range: TrendRange) => void;
}

export interface InfrastructurePanelProps {
  api: ServiceHealth;
  database: ServiceHealth;
  authentication: ServiceHealth;
  lastUpdated?: Date | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export interface SystemInfoPanelProps {
  system: SystemInfo;
  infrastructure: InfrastructureHealth;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export interface LoadingState {
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
}