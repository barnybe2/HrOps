import { api } from '@/lib/api';
import type {
  UserListResponse,
  UserDetailRecord,
  UserPermissionsResponse,
  UserSessionsResponse,
  RoleOption,
  UserStatus,
  UserDateRange,
  UserExportParams,
} from '@/types/user';

// =========================
// GET USERS (PAGINATED)
// =========================
export const getUsers = async (
  page = 1,
  limit = 20,
  filters: {
    search?: string;
    roleId?: string;
    status?: UserStatus;
    range?: UserDateRange;
  } = {},
): Promise<UserListResponse> => {
  const response = await api.get<UserListResponse>('/users', {
    params: { page, limit, ...filters },
  });
  return response.data;
};

// =========================
// GET USER DETAIL
// =========================
export const getUserById = async (userId: string): Promise<UserDetailRecord> => {
  const response = await api.get<UserDetailRecord>(`/users/${userId}`);
  return response.data;
};

// =========================
// GET ROLES
// =========================
export const getRoles = async (): Promise<RoleOption[]> => {
  const response = await api.get<RoleOption[]>('/users/roles');
  return response.data;
};

// =========================
// ASSIGN ROLE
// =========================
export async function assignRole(userId: string, roleId: string) {
  const response = await api.patch(`/users/${userId}/role`, { roleId });
  return response.data;
}

// =========================
// GET USER PERMISSIONS
// =========================
export async function getUserPermissions(userId: string): Promise<UserPermissionsResponse> {
  const response = await api.get<UserPermissionsResponse>(`/users/${userId}/permissions`);
  return response.data;
}

// =========================
// RESET PASSWORD
// =========================
export async function resetPassword(userId: string, temporaryPassword: string) {
  const response = await api.post(`/users/${userId}/reset-password`, { temporaryPassword });
  return response.data;
}

// =========================
// ACTIVATE USER
// =========================
export async function activateUser(userId: string) {
  const response = await api.patch(`/users/${userId}/activate`);
  return response.data;
}

// =========================
// DEACTIVATE USER
// =========================
export async function deactivateUser(userId: string) {
  const response = await api.patch(`/users/${userId}/deactivate`);
  return response.data;
}

// =========================
// UNLOCK USER
// =========================
export async function unlockUser(userId: string) {
  const response = await api.patch(`/users/${userId}/unlock`);
  return response.data;
}

// =========================
// SESSION MANAGEMENT
// =========================
export async function getUserSessions(userId: string): Promise<UserSessionsResponse> {
  const response = await api.get<UserSessionsResponse>(`/users/${userId}/sessions`);
  return response.data;
}

export async function revokeUserSession(userId: string, sessionId: string) {
  const response = await api.delete(`/users/${userId}/sessions/${sessionId}`);
  return response.data;
}

export async function revokeAllUserSessions(userId: string) {
  const response = await api.post(`/users/${userId}/sessions/revoke-all`);
  return response.data;
}

// =========================
// EXPORT USERS (Authenticated blob download)
// =========================
export const exportUsers = async (params: UserExportParams = {}): Promise<void> => {
  try {
    const response = await api.get('/users/export', {
      params: {
        search: params.search || undefined,
        roleId: params.roleId || undefined,
        status: params.status || undefined,
        range: params.range || undefined,
      },
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'];
    let filename = 'users.csv';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename="?(.+?)"?$/);
      if (match) filename = match[1];
    }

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
    console.error('Failed to export users:', error);
    throw error;
  }
};