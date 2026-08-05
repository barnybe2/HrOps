import { api } from '@/lib/api';

export const getNodeTypes = async () => {
  const response = await api.get('/organization-node-types');
  return response.data;
};

export const createNodeType = async (payload: any) => {
  const response = await api.post('/organization-node-types', payload);
  return response.data;
};

export const updateNodeType = async (id: string, payload: any) => {
  const response = await api.put(`/organization-node-types/${id}`, payload);
  return response.data;
};

export const toggleNodeTypeStatus = async (id: string) => {
  const response = await api.patch(`/organization-node-types/${id}/status`);
  return response.data;
};