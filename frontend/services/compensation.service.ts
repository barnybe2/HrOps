import { api } from '@/lib/api';

// =========================
// GET ALL COMPENSATIONS
// =========================
export const getAllCompensations = async () => {
  const response = await api.get('/compensations');
  return response.data;
};

// =========================
// GET ACTIVE COMPENSATIONS
// =========================
export const getActiveCompensations = async () => {
  const response = await api.get('/compensations/active');
  return response.data;
};

// =========================
// GET COMPENSATION BY ID
// =========================
export const getCompensation = async (id: string) => {
  const response = await api.get(`/compensations/${id}`);
  return response.data;
};

// =========================
// GET COMPENSATIONS BY EMPLOYEE
// =========================
export const getCompensationsByEmployee = async (employeeId: string) => {
  const response = await api.get(`/compensations/employee/${employeeId}`);
  return response.data;
};

// =========================
// GET EMPLOYEES FOR DROPDOWN
// =========================
export const getEmployeesForCompensation = async () => {
  const response = await api.get('/compensations/employees-dropdown');
  return response.data;
};

// =========================
// GET STATISTICS
// =========================
export const getCompensationStatistics = async () => {
  const response = await api.get('/compensations/statistics');
  return response.data;
};

// =========================
// CREATE COMPENSATION
// =========================
export const createCompensation = async (data: {
  employee_id: string;
  basic_salary: number;
  currency?: string;
  effective_from: string;
  effective_to?: string;
  change_reason?: string;
}) => {
  const response = await api.post('/compensations', data);
  return response.data;
};

// =========================
// UPDATE COMPENSATION
// =========================
export const updateCompensation = async (
  id: string,
  data: {
    basic_salary?: number;
    currency?: string;
    effective_from?: string;
    effective_to?: string;
    change_reason?: string;
    is_active?: boolean;
  },
) => {
  const response = await api.patch(`/compensations/${id}`, data);
  return response.data;
};

// =========================
// DEACTIVATE COMPENSATION
// =========================
export const deactivateCompensation = async (id: string) => {
  const response = await api.patch(`/compensations/${id}/deactivate`);
  return response.data;
};