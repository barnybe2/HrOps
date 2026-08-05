import { api } from '@/lib/api';

// =========================
// GET ALL POSITIONS
// =========================
export const getPositions = async () => {
  const response = await api.get('/positions');
  return response.data;
};

// =========================
// GET ONE POSITION
// =========================
export const getPosition = async (id: string) => {
  const response = await api.get(`/positions/${id}`);
  return response.data;
};

// =========================
// CREATE POSITION
// =========================
export const createPosition = async (payload: any) => {
  const response = await api.post('/positions', payload);
  return response.data;
};

// =========================
// UPDATE POSITION
// =========================
export const updatePosition = async (id: string, payload: any) => {
  const response = await api.put(`/positions/${id}`, payload);
  return response.data;
};

// =========================
// TOGGLE STATUS
// =========================
export const togglePositionStatus = async (id: string) => {
  const response = await api.patch(`/positions/${id}/status`);
  return response.data;
};

// =========================
// ACTIVATE POSITION
// =========================
export const activatePosition = async (id: string) => {
  const response = await api.patch(`/positions/${id}/activate`);
  return response.data;
};

// =========================
// DEACTIVATE POSITION
// =========================
export const deactivatePosition = async (id: string) => {
  const response = await api.patch(`/positions/${id}/deactivate`);
  return response.data;
};