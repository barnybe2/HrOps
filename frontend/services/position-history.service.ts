// position-history.service.ts

import { api } from '@/lib/api';

// =========================
// GET ALL POSITION HISTORY
// =========================
export const getAllPositionHistory = async () => {
  const response = await api.get('/position-history');
  return response.data;
};

// =========================
// GET CURRENT POSITIONS
// =========================
export const getCurrentPositions = async () => {
  const response = await api.get('/position-history/current');
  return response.data;
};

// =========================
// GET POSITION HISTORY BY EMPLOYEE
// =========================
export const getPositionHistoryByEmployee = async (employeeId: string) => {
  const response = await api.get(`/position-history/employee/${employeeId}`);
  return response.data;
};

// =========================
// GET STATISTICS
// =========================
export const getPositionHistoryStatistics = async () => {
  const response = await api.get('/position-history/statistics');
  return response.data;
};

// =========================
// GET EMPLOYEES FOR DROPDOWN (WITH SEARCH & EXCLUDING SUPER ADMIN)
// =========================
export const getEmployeesForPositionChange = async (search?: string) => {
  const params = new URLSearchParams();
  if (search) {
    params.append('search', search);
  }
  const response = await api.get(`/position-history/employees-dropdown?${params.toString()}`);
  return response.data;
};

// =========================
// GET POSITIONS FOR DROPDOWN (WITH SEARCH & OCCUPANCY STATUS)
// =========================
export const getPositionsForDropdown = async (search?: string) => {
  const params = new URLSearchParams();
  if (search) {
    params.append('search', search);
  }
  const response = await api.get(`/position-history/positions-dropdown?${params.toString()}`);
  return response.data;
};

// =========================
// GET ORGANIZATION NODES FOR DROPDOWN (WITH HIERARCHY)
// =========================
export const getOrganizationNodesForDropdown = async (parentId?: string) => {
  const params = new URLSearchParams();
  if (parentId) {
    params.append('parent_id', parentId);
  }
  const response = await api.get(`/position-history/organization-nodes-dropdown?${params.toString()}`);
  return response.data;
};

// =========================
// GET CHILD ORGANIZATION NODES (DEPARTMENTS UNDER FUNCTION)
// =========================
export const getChildOrganizationNodes = async (parentId: string) => {
  const response = await api.get(`/position-history/organization-nodes-dropdown?parent_id=${parentId}`);
  return response.data;
};

// =========================
// CREATE POSITION HISTORY
// =========================
export const createPositionHistory = async (data: {
  employee_id: string;
  position_id: string;
  organization_node_id: string;
  start_date: string;
  end_date?: string;
  change_type: string;
  remarks?: string;
}) => {
  const response = await api.post('/position-history', data);
  return response.data;
};

// =========================
// CHANGE EMPLOYEE POSITION
// =========================
export const changeEmployeePosition = async (data: {
  employee_id: string;
  new_position_id: string;
  new_organization_node_id: string;
  effective_date: string;
  change_type: string;
  remarks?: string;
}) => {
  const response = await api.post('/position-history/change-position', data);
  return response.data;
};

// =========================
// UPDATE POSITION HISTORY
// =========================
export const updatePositionHistory = async (
  id: string,
  data: {
    position_id?: string;
    organization_node_id?: string;
    start_date?: string;
    end_date?: string;
    change_type?: string;
    remarks?: string;
  },
) => {
  const response = await api.patch(`/position-history/${id}`, data);
  return response.data;
};

// =========================
// DELETE POSITION HISTORY
// =========================
export const deletePositionHistory = async (id: string) => {
  const response = await api.delete(`/position-history/${id}`);
  return response.data;
};