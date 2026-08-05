import { Prisma } from '@prisma/client';

// =========================
// PAGINATION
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
// FILTER TYPES
// =========================
export type UserStatus = 'active' | 'inactive' | 'locked' | 'all';
export type UserDateRange = '1d' | '7d' | '30d' | '90d' | 'all';

export interface UserFilters extends PaginationParams {
  search?: string;
  roleId?: string;
  status?: UserStatus;
  range?: UserDateRange;
}

// =========================
// USER RESPONSE TYPES
// =========================
export interface UserRecord {
  id: string;
  username: string;
  is_active: boolean;
  is_locked: boolean;
  is_email_verified: boolean;
  must_change_password: boolean;
  login_attempt_count: number;
  locked_until: string | null;
  last_login_at: string | null;
  last_failed_login_at: string | null;
  password_changed_at: string | null;
  password_expires_at: string | null;
  created_at: string;
  updated_at: string;
  role: {
    id: string;
    name: string;
    code: string;
  } | null;
  employee: {
    employee_code: string;
    full_name: string | null;
    email: string | null;
    phone_number: string | null;
    position: string | null;
    department: string | null;
    hire_date: string | null;
  } | null;
}

export interface UserListResponse extends PaginatedResponse<UserRecord> {
  summary: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    lockedUsers: number;
  };
}

// =========================
// USER DETAIL
// =========================
export interface UserDetailRecord extends UserRecord {
  employee_detail: {
    employee_code: string;
    manual_employee_code: string | null;
    full_name: string | null;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    email: string | null;
    phone_number: string | null;
    gender: string | null;
    birth_date: string | null;
    national_id: string | null;
    address: string | null;
    hire_date: string;
    hire_type: string | null;
    probation_end_date: string | null;
    tin_number: string | null;
    pension_number: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    position: string | null;
    department: string | null;
    supervisor: string | null;
    status: string | null;
  } | null;
  sessions_count: number;
}

// =========================
// ROLE TYPES
// =========================
export interface RoleOption {
  id: string;
  name: string;
  code: string;
}

// =========================
// PERMISSION TYPES
// =========================
export interface UserPermission {
  id: string;
  name: string;
  code: string;
  module: string;
}

export interface UserPermissionsResponse {
  role: string;
  roleCode: string;
  permissions: UserPermission[];
  totalPermissions: number;
}

// =========================
// SESSION TYPES
// =========================
export interface UserSession {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  rememberMe: boolean;
}

export interface UserSessionsResponse {
  userId: string;
  username: string;
  sessions: UserSession[];
  total: number;
}

// =========================
// ACTION TYPES
// =========================
export interface ActorInfo {
  userId?: string;
  username?: string;
}

// =========================
// EXPORT TYPES
// =========================
export interface CsvExportResult {
  filename: string;
  csv: string;
}

export interface UserExportParams {
  search?: string;
  roleId?: string;
  status?: UserStatus;
  range?: UserDateRange;
}
