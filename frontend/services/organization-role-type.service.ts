import { api } from '@/lib/api';

// =========================
// GET ALL ROLE TYPES
// =========================
export const getRoleTypes = async () => {
  const response = await api.get('/organization-role-types');
  return response.data;
};

// =========================
// GET ONE ROLE TYPE
// =========================
export const getRoleType = async (id: string) => {
  const response = await api.get(`/organization-role-types/${id}`);
  return response.data;
};

// =========================
// CREATE ROLE TYPE
// =========================
export const createRoleType = async (payload: any) => {
  const response = await api.post('/organization-role-types', payload);
  return response.data;
};

// =========================
// UPDATE ROLE TYPE
// =========================
export const updateRoleType = async (id: string, payload: any) => {
  const response = await api.put(`/organization-role-types/${id}`, payload);
  return response.data;
};

// =========================
// TOGGLE STATUS
// =========================
export const toggleRoleTypeStatus = async (id: string) => {
  const response = await api.patch(`/organization-role-types/${id}/status`);
  return response.data;
};

// =========================
// ACTIVATE ROLE TYPE
// =========================
export const activateRoleType = async (id: string) => {
  const response = await api.patch(`/organization-role-types/${id}/activate`);
  return response.data;
};

// =========================
// DEACTIVATE ROLE TYPE
// =========================
export const deactivateRoleType = async (id: string) => {
  const response = await api.patch(`/organization-role-types/${id}/deactivate`);
  return response.data;
};