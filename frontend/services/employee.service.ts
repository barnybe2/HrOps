import { api } from '@/lib/api';

export const getEmployees = async () => {
  const response = await api.get('/employees');
  return response.data;
};

export const getEmployee = async (id: string) => {
  const response = await api.get(`/employees/${id}`);
  return response.data;
};

export const getOrganizationOptions = async () => {
  const response = await api.get('/employees/organization-options');
  return response.data;
};

export const getOrganizationRoleTypes = async () => {
  const response = await api.get('/employees/organization-role-types');
  return response.data;
};

export const getNodeTypesForRole = async (roleTypeId: string) => {
  const response = await api.get('/employees/organization-node-types-for-role', {
    params: { roleTypeId },
  });
  return response.data;
};

export const getRootNodeTypes = async () => {
  const response = await api.get('/employees/organization-root-node-types');
  return response.data;
};

export const getNodesByType = async (nodeTypeId: string, parentNodeId?: string) => {
  const response = await api.get('/employees/organization-nodes-by-type', {
    params: { nodeTypeId, ...(parentNodeId ? { parentNodeId } : {}) },
  });
  return response.data;
};

export const getChildNodeTypes = async (parentNodeId: string) => {
  const response = await api.get('/employees/organization-child-node-types', {
    params: { parentNodeId },
  });
  return response.data;
};

export const getOrganizationTree = async () => {
  const response = await api.get('/employees/organization-tree');
  return response.data;
};

export const getSupervisorsByNode = async (
  organizationNodeId: string,
  organizationRoleTypeId?: string,
  employeeId?: string,
) => {
  const response = await api.get('/employees/supervisors-by-node', {
    params: {
      organizationNodeId,
      ...(organizationRoleTypeId ? { organizationRoleTypeId } : {}),
      ...(employeeId ? { employeeId } : {}),
    },
  });
  return response.data;
};

export const createEmployee = async (data: any) => {
  const response = await api.post('/employees', data);
  return response.data;
};

export const updateEmployee = async (id: string, data: any) => {
  const response = await api.patch(`/employees/${id}`, data);
  return response.data;
};

export const activateEmployee = async (id: string) => {
  const response = await api.patch(`/employees/${id}/activate`);
  return response.data;
};

export const deactivateEmployee = async (id: string) => {
  const response = await api.patch(`/employees/${id}/deactivate`);
  return response.data;
};

export const bulkUploadEmployees = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/employees/bulk-upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const validateBulkUpload = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/employees/bulk-upload/validate', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const commitBulkUpload = async (rows: any[]) => {
  const response = await api.post('/employees/bulk-upload/commit', { rows });
  return response.data;
};

export const downloadBulkUploadTemplate = async () => {
  const response = await api.get('/employees/bulk-upload-template', {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'employee_bulk_upload_template.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};