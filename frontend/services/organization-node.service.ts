import { api } from '@/lib/api';

export const getOrganizationNodes = async () => {
  const response = await api.get('/organization-nodes');
  return response.data;
};

export const getOrganizationTree = async () => {
  const response = await api.get('/organization-nodes/tree');
  return response.data;
};

export const getOrganizationNode = async (id: string) => {
  const response = await api.get(`/organization-nodes/${id}`);
  return response.data;
};

export const createOrganizationNode = async (payload: any) => {
  const response = await api.post('/organization-nodes', payload);
  return response.data;
};

export const updateOrganizationNode = async (id: string, payload: any) => {
  const response = await api.put(`/organization-nodes/${id}`, payload);
  return response.data;
};

export const toggleOrganizationNodeStatus = async (id: string) => {
  const response = await api.patch(`/organization-nodes/${id}/status`);
  return response.data;
};