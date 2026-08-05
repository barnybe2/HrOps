// =========================
// DATE RANGE TYPES
// =========================
export type TrendRange = '7d' | '30d' | '90d' | 'all';

export interface DateRangeParams {
  range?: TrendRange;
}

// =========================
// PAGINATION TYPES
// =========================
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationWithRangeParams extends PaginationParams {
  range?: TrendRange;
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
// CARD TYPES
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

export interface CardDetailParams extends PaginationWithRangeParams {
  card: CardType;
}

// =========================
// LOGIN TREND TYPES
// =========================
export interface LoginTrendRaw {
  date: Date;
  status: string;
  count: bigint;
}

export interface LoginTrendItem {
  date: string;
  success: number;
  failed: number;
  total: number;
}

// =========================
// HEALTH CHECK TYPES
// =========================
export type ServiceStatus = 'UP' | 'DOWN' | 'DEGRADED';

export interface ServiceHealth {
  status: ServiceStatus;
  latencyMs: number;
  lastChecked: string;
}

export interface InfrastructureHealth {
  api: ServiceHealth;
  database: ServiceHealth;
  authentication: ServiceHealth;
}

// =========================
// SYSTEM METRICS (REAL-TIME)
// =========================
export interface MemoryUsage {
  used: number;
  total: number;
  percentage: number;
  free: number;
}

export interface CpuUsage {
  percentage: number;
  cores: number;
  model: string;
  loadAverage: number[];
}

export interface ProcessInfo {
  pid: number;
  uptime: number;
  nodeVersion: string;
  memoryUsage: {
    heapUsed: number;
    heapTotal: number;
    external: number;
    rss: number;
  };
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
// OVERVIEW RESPONSE TYPES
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

export interface ActivityMetrics {
  uniqueUsers: number;
  successfulLogins: number;
  loginsToday: number;
  loginTrend: LoginTrendItem[];
  trendRange: string;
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
// CARD DETAIL RESPONSE TYPES
// =========================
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

export interface FailedLoginDetail {
  id: string;
  username: string;
  fullName: string;
  ipAddress: string;
  deviceInfo: string;
  failureReason: string;
  attemptedAt: string;
}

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

export interface PasswordChangeDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  changedAt: string;
}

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

export interface UnverifiedEmailDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface PendingRoleAssignmentDetail {
  id: string;
  username: string;
  fullName: string;
  employeeCode: string;
  email: string;
  requestedAt: string;
  status: string;
}

// =========================
// EXPORT TYPES
// =========================
export interface CsvExportResult {
  filename: string;
  csv: string;
}

export interface ExportParams {
  card?: CardType;
  range?: TrendRange;
  search?: string;
  action?: string;
  status?: string;
}
