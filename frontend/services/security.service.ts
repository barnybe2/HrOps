import { api } from '@/lib/api';
import type {
  RoleRecord,
  RoleDetailRecord,
  PermissionRecord,
  RolePermissionsResponse,
  CreateRolePayload,
  UpdateRolePayload,
  CreatePermissionPayload,
  UpdatePermissionPayload,
} from '@/types/security';

// ============================
// ROLES
// ============================
export const getRoles = async (search?: string, status?: string): Promise<RoleRecord[]> => {
  const response = await api.get<RoleRecord[]>('/roles', {
    params: { search, status },
  });
  return response.data;
};

export const getRole = async (roleId: string): Promise<RoleDetailRecord> => {
  const response = await api.get<RoleDetailRecord>(`/roles/${roleId}`);
  return response.data;
};

export const createRole = async (payload: CreateRolePayload) => {
  const response = await api.post('/roles', payload);
  return response.data;
};

export const updateRole = async (roleId: string, payload: UpdateRolePayload) => {
  const response = await api.patch(`/roles/${roleId}`, payload);
  return response.data;
};

export const deleteRole = async (roleId: string) => {
  const response = await api.delete(`/roles/${roleId}`);
  return response.data;
};

export async function activateRole(roleId: string) {
  const response = await api.patch(`/roles/${roleId}/activate`);
  return response.data;
}

export async function deactivateRole(roleId: string) {
  const response = await api.patch(`/roles/${roleId}/deactivate`);
  return response.data;
}

// ============================
// PERMISSIONS
// ============================
export const getPermissions = async (search?: string, module?: string, status?: string): Promise<PermissionRecord[]> => {
  const response = await api.get<PermissionRecord[]>('/permissions', {
    params: { search, module, status },
  });
  return response.data;
};

export const getPermissionModules = async (): Promise<string[]> => {
  const response = await api.get<string[]>('/permissions/modules');
  return response.data;
};

export const getPermission = async (permissionId: string): Promise<PermissionRecord> => {
  const response = await api.get<PermissionRecord>(`/permissions/${permissionId}`);
  return response.data;
};

export const createPermission = async (payload: CreatePermissionPayload) => {
  const response = await api.post('/permissions', payload);
  return response.data;
};

export const updatePermission = async (permissionId: string, payload: UpdatePermissionPayload) => {
  const response = await api.patch(`/permissions/${permissionId}`, payload);
  return response.data;
};

export async function activatePermission(permissionId: string) {
  const response = await api.patch(`/permissions/${permissionId}/activate`);
  return response.data;
}

export async function deactivatePermission(permissionId: string) {
  const response = await api.patch(`/permissions/${permissionId}/deactivate`);
  return response.data;
}

// ============================
// ROLE PERMISSIONS
// ============================
export const getRolePermissions = async (roleId: string): Promise<RolePermissionsResponse> => {
  const response = await api.get<RolePermissionsResponse>(`/permissions/role-permissions/${roleId}`);
  return response.data;
};

export const updateRolePermissions = async (roleId: string, permissionIds: string[]) => {
  const response = await api.put(`/permissions/role-permissions/${roleId}`, { permissionIds });
  return response.data;
};