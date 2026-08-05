// =========================
// ROLE TYPES
// =========================
export interface RoleRecord {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  user_count: number;
}

export interface RoleDetailRecord extends RoleRecord {
  permissions: PermissionRecord[];
}

// =========================
// PERMISSION TYPES
// =========================
export interface PermissionRecord {
  id: string;
  name: string;
  code: string;
  module_name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

// =========================
// ROLE PERMISSIONS RESPONSE
// =========================
export interface RolePermissionsResponse {
  roleId: string;
  roleName: string;
  roleCode: string;
  permissions: PermissionRecord[];
  totalPermissions: number;
}

// =========================
// CREATE/UPDATE PAYLOADS
// =========================
export interface CreateRolePayload {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  code?: string;
  description?: string;
}

export interface CreatePermissionPayload {
  name: string;
  code: string;
  module_name: string;
  description?: string;
}

export interface UpdatePermissionPayload {
  name?: string;
  code?: string;
  module_name?: string;
  description?: string;
}