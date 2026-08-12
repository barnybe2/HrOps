import { api } from '@/lib/api';

export const assignOnboarding = async (data: any) => {
  const r = await api.post('/onboarding/assign', data);
  return r.data;
};

export const getActiveOnboardings = async (params?: { status?: string; search?: string }) => {
  const r = await api.get('/onboarding/active', { params });
  return r.data;
};

export const getOnboarding = async (id: string) => {
  const r = await api.get(`/onboarding/${id}`);
  return r.data;
};

export const getAvailablePrograms = async () => {
  const r = await api.get('/onboarding/available-programs');
  return r.data;
};

export const getTaskStatuses = async () => {
  const r = await api.get('/onboarding/task-statuses');
  return r.data;
};

export const getAvailableRoles = async () => {
  const r = await api.get('/onboarding/available-roles');
  return r.data;
};

export const getMyOnboardingTasks = async () => {
  const r = await api.get('/onboarding/my-tasks');
  return r.data;
};

export const getITDepartmentTasks = async () => {
  const r = await api.get('/onboarding/it-tasks');
  return r.data;
};

export const updateTaskStatus = async (taskId: string, data: { status: string; completion_percentage: number; remarks?: string }) => {
  const r = await api.patch(`/onboarding/tasks/${taskId}/status`, data);
  return r.data;
};

export const checkAdminTask = async (taskId: string) => {
  const r = await api.get(`/onboarding/tasks/${taskId}/admin-check`);
  return r.data;
};

export const checkTaskDependencies = async (taskId: string) => {
  const r = await api.get(`/onboarding/tasks/${taskId}/dependencies`);
  return r.data;
};

export const adminCompleteTask = async (taskId: string, data: { username: string; role_id: string; email?: string; remarks?: string }) => {
  const r = await api.patch(`/onboarding/tasks/${taskId}/admin-complete`, data);
  return r.data;
};

export const itCompleteTask = async (taskId: string, data: { email: string; status: string; completion_percentage: number; remarks?: string }) => {
  const r = await api.patch(`/onboarding/tasks/${taskId}/it-complete`, data);
  return r.data;
};

export const getTaskEmployeeEmail = async (taskId: string) => {
  const r = await api.get(`/onboarding/tasks/${taskId}/employee-email`);
  return r.data;
};

export const checkOverdueTasks = async () => {
  const r = await api.get('/onboarding/overdue-check');
  return r.data;
};

export const debugMyTasks = async () => {
  const r = await api.get('/onboarding/my-tasks/debug');
  return r.data;
};

export const getUsernameConfig = async () => {
  const r = await api.get('/onboarding/username-config');
  return r.data;
};

export const saveUsernameConfig = async (data: { patterns: any[]; default_pattern_code?: string }) => {
  const r = await api.post('/onboarding/username-config', data);
  return r.data;
};

export const getUsernameSuggestions = async (employeeId: string) => {
  const r = await api.get(`/onboarding/username-suggestions/${employeeId}`);
  return r.data;
};

export const resendActivationEmail = async (userId: string) => {
  const r = await api.post('/auth/activate/resend', { userId });
  return r.data;
};

export const getActivationStatus = async (userId: string) => {
  const r = await api.get(`/auth/activate/status/${userId}`);
  return r.data;
};

export const getInvitedUsers = async () => {
  const r = await api.get('/auth/invited-users');
  return r.data;
};

