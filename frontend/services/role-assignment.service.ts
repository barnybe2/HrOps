import { api } from '@/lib/api';

// =========================
// GET PENDING COUNT
// =========================
export const getPendingAssignmentCount = async () => {
  const response = await api.get('/role-assignment/pending-count');
  return response.data;
};

// =========================
// GET PENDING ASSIGNMENTS
// =========================
export const getPendingAssignments = async () => {
  const response = await api.get('/role-assignment/pending');
  return response.data;
};

// =========================
// GET ALL ASSIGNMENTS
// =========================
export const getAllAssignments = async () => {
  const response = await api.get('/role-assignment');
  return response.data;
};

// =========================
// ASSIGN ROLE
// =========================
export const assignRoleToRequest = async (
  requestId: string,
  roleId: string,
) => {
  const response = await api.patch(
    `/role-assignment/${requestId}/assign-role`,
    { roleId },
  );
  return response.data;
};

// =========================
// GET ALL AVAILABLE ROLES
// =========================
export const getAvailableRoles = async () => {
  const response = await api.get('/role-assignment/available-roles');
  return response.data;
};