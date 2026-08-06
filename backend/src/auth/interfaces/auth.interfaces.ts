/**
 * Authentication Interfaces
 * Shared types and interfaces for the auth module
 */

// =========================
// JWT PAYLOAD
// =========================
export interface JwtPayload {
  sub: string;
  username: string;
  employeeId: string;
  role: string;
  organizationNodeCode?: string;
  isITDepartment?: boolean;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload extends JwtPayload {
  type: 'refresh';
}

// =========================
// AUTHENTICATED USER
// Attached to request after JWT validation
// =========================
export interface AuthUser {
  userId: string;
  username: string;
  role: string;
  roleId: string;
  employeeId: string;
  permissions: string[];
  organizationNodeCode?: string;
  organizationNodeName?: string;
  isITDepartment?: boolean;
}

// =========================
// DEVICE INFO
// =========================
export interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: string;
  deviceVendor: string;
  deviceModel: string;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}

// =========================
// LOGIN ATTEMPT DATA
// =========================
export interface LoginAttemptData {
  userId?: string;
  username: string;
  status: 'SUCCESS' | 'FAILED';
  ipAddress: string;
  userAgent?: string;
  deviceInfo?: string;
  failureReason?: string;
}

// =========================
// ORGANIZATION NODE INFO
// =========================
export interface OrganizationNodeInfo {
  id: string;
  code: string | null;
  name: string;
  node_type_id: string;
  organization_node_types?: {
    code: string;
    name: string;
  };
}

// =========================
// ORGANIZATION NODE ROLE INFO
// =========================
export interface OrganizationNodeRoleInfo {
  id: string;
  organization_node_id: string;
  role_type_id: string;
  is_primary: boolean;
  is_active: boolean;
  organization_nodes: OrganizationNodeInfo;
  organization_role_types: {
    code: string;
    name: string;
  };
}

// =========================
// EMPLOYEE INFO
// =========================
export interface EmployeeInfo {
  id: string;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string | null;
  organization_node_id: string;
  organization_nodes: OrganizationNodeInfo;
  organization_node_roles: OrganizationNodeRoleInfo[];
}

// =========================
// USER WITH ROLE (FROM PRISMA)
// =========================
export interface UserWithRole {
  id: string;
  employee_id: string;
  username: string;
  password_hash: string;
  login_attempt_count: number;
  is_locked: boolean;
  locked_until: Date | null;
  must_change_password: boolean;
  password_changed_at: Date | null;
  password_expires_at: Date | null;
  last_login_at: Date | null;
  last_failed_login_at: Date | null;
  is_email_verified: boolean;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  role_id: string;
  roles: RoleWithPermissions;
  employees?: EmployeeInfo;
}

export interface RoleWithPermissions {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_system_role: boolean;
  is_active: boolean;
  created_at: Date;
  role_permissions: RolePermissionWithPermission[];
}

export interface RolePermissionWithPermission {
  id: string;
  role_id: string;
  permission_id: string;
  created_at: Date;
  permissions: Permission;
}

export interface Permission {
  id: string;
  name: string;
  code: string;
  module_name: string;
  description: string | null;
  is_active: boolean;
  created_at: Date;
}

// =========================
// SESSION INFO
// =========================
export interface SessionInfo {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: Date;
  expiresAt: Date;
  isCurrent?: boolean;
}

// =========================
// LOGIN CONTEXT
// =========================
export interface LoginContext {
  ipAddress: string;
  userAgent: string;
  deviceInfo: DeviceInfo;
  deviceInfoString: string;
}

// =========================
// TRANSACTION CLIENT TYPE
// =========================
export type TransactionClient = Parameters<
  Parameters<import('@prisma/client').PrismaClient['$transaction']>[0]
>[0];
