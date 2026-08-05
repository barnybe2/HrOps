import { api } from '@/lib/api';

// =============================================
//   STATUSES
// =============================================

export const getAllStatuses = async () => {
  const response = await api.get('/employee-management/statuses');
  return response.data;
};

export const createStatus = async (data: {
  name: string;
  code: string;
  description?: string;
  is_active?: boolean;
}) => {
  const response = await api.post('/employee-management/statuses', data);
  return response.data;
};

export const updateStatus = async (
  id: string,
  data: {
    name?: string;
    code?: string;
    description?: string;
    is_active?: boolean;
  },
) => {
  const response = await api.patch(`/employee-management/statuses/${id}`, data);
  return response.data;
};

export const deleteStatus = async (id: string) => {
  const response = await api.delete(`/employee-management/statuses/${id}`);
  return response.data;
};

// =============================================
//   EMPLOYEES
// =============================================

export const getEmployeesWithStatus = async () => {
  const response = await api.get('/employee-management/employees');
  return response.data;
};

export const getEmployeesForDropdown = async () => {
  const response = await api.get('/employee-management/employees-dropdown');
  return response.data;
};

// =============================================
//   ASSIGN STATUS
// =============================================

export const assignStatusToEmployee = async (data: {
  employee_id: string;
  status_id: string;
  archived_reason?: string;
}) => {
  const response = await api.post('/employee-management/assign-status', data);
  return response.data;
};

// =============================================
//   HISTORY
// =============================================

export const getAllEmployeeHistory = async () => {
  const response = await api.get('/employee-management/history');
  return response.data;
};

export const getEmployeeHistoryById = async (employeeId: string) => {
  const response = await api.get(`/employee-management/history/${employeeId}`);
  return response.data;
};

// =============================================
//   STATISTICS
// =============================================

export const getEmployeeManagementStatistics = async () => {
  const response = await api.get('/employee-management/statistics');
  return response.data;
};