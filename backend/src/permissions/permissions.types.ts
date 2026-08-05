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

export interface RolePermissionsResponse {
  roleId: string;
  roleName: string;
  roleCode: string;
  permissions: PermissionRecord[];
  totalPermissions: number;
}

export interface ActorInfo {
  userId?: string;
  username?: string;
}
