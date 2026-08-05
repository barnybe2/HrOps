import { api } from '@/lib/api';

// =========================
// DOCUMENT TYPES
// =========================

export const getDocumentTypes = async (includeInactive = false) => {
  const response = await api.get('/document-types', {
    params: { includeInactive },
  });
  return response.data;
};

export const getActiveDocumentTypes = async () => {
  const response = await api.get('/document-types/employee-active');
  return response.data;
};

export const getDocumentType = async (id: string) => {
  const response = await api.get(`/document-types/${id}`);
  return response.data;
};

export const createDocumentType = async (data: {
  name: string;
  code: string;
  description?: string;
  is_mandatory?: boolean;
}) => {
  const response = await api.post('/document-types', data);
  return response.data;
};

export const updateDocumentType = async (
  id: string,
  data: {
    name?: string;
    code?: string;
    description?: string;
    is_mandatory?: boolean;
  },
) => {
  const response = await api.put(`/document-types/${id}`, data);
  return response.data;
};

export const activateDocumentType = async (id: string) => {
  const response = await api.patch(`/document-types/${id}/activate`);
  return response.data;
};

export const deactivateDocumentType = async (id: string) => {
  const response = await api.patch(`/document-types/${id}/deactivate`);
  return response.data;
};

export const toggleDocumentTypeStatus = async (id: string) => {
  const response = await api.patch(`/document-types/${id}/status`);
  return response.data;
};

// =========================
// EMPLOYEE DOCUMENTS
// =========================

export const getEmployeeDocuments = async (filters?: {
  status?: string;
  employeeId?: string;
  documentTypeId?: string;
}) => {
  const response = await api.get('/employee-documents', { params: filters });
  return response.data;
};

export const getDocumentsByEmployee = async (employeeId: string) => {
  const response = await api.get(`/employee-documents/employee/${employeeId}`);
  return response.data;
};

export const getMyDocuments = async () => {
  const response = await api.get('/employee-documents/my-documents');
  return response.data;
};

export const getPendingDocuments = async () => {
  const response = await api.get('/employee-documents/pending');
  return response.data;
};

export const getDocumentStatistics = async () => {
  const response = await api.get('/employee-documents/statistics');
  return response.data;
};

export const getEmployeesForUpload = async () => {
  const response = await api.get('/employee-documents/employees');
  return response.data;
};

export const getDocument = async (id: string) => {
  const response = await api.get(`/employee-documents/${id}`);
  return response.data;
};

export const uploadDocument = async (data: {
  employee_id: string;
  document_type_id: string;
  file: File;
  document_number?: string;
  issue_date?: string;
  expiry_date?: string;
  remarks?: string;
}) => {
  const formData = new FormData();
  formData.append('file', data.file);
  formData.append('employee_id', data.employee_id);
  formData.append('document_type_id', data.document_type_id);
  if (data.document_number) formData.append('document_number', data.document_number);
  if (data.issue_date) formData.append('issue_date', data.issue_date);
  if (data.expiry_date) formData.append('expiry_date', data.expiry_date);
  if (data.remarks) formData.append('remarks', data.remarks);

  const response = await api.post('/employee-documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const uploadMyDocument = async (data: {
  document_type_id: string;
  file: File;
  document_number?: string;
  issue_date?: string;
  expiry_date?: string;
  remarks?: string;
}) => {
  const formData = new FormData();
  formData.append('file', data.file);
  formData.append('document_type_id', data.document_type_id);
  if (data.document_number) formData.append('document_number', data.document_number);
  if (data.issue_date) formData.append('issue_date', data.issue_date);
  if (data.expiry_date) formData.append('expiry_date', data.expiry_date);
  if (data.remarks) formData.append('remarks', data.remarks);

  const response = await api.post('/employee-documents/upload-my-document', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const reviewDocument = async (
  id: string,
  data: { status: 'APPROVED' | 'REJECTED' | 'PENDING'; remarks?: string },
) => {
  const response = await api.patch(`/employee-documents/${id}/review`, data);
  return response.data;
};

export const deleteDocument = async (id: string) => {
  const response = await api.delete(`/employee-documents/${id}`);
  return response.data;
};

// =========================
// PREVIEW & DOWNLOAD TOKENS
// =========================

export const getPreviewToken = async (id: string): Promise<{
  token: string;
  expiresAt: string;
  mimeType: string;
  fileName: string;
}> => {
  const response = await api.get(`/employee-documents/${id}/preview-token`);
  return response.data;
};

export const getDownloadToken = async (id: string): Promise<{
  token: string;
  expiresAt: string;
}> => {
  const response = await api.get(`/employee-documents/${id}/download-token`);
  return response.data;
};

const getApiBaseUrl = () => {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
};

export const getPreviewUrl = (token: string) => {
  return `${getApiBaseUrl()}/employee-documents/preview/${token}`;
};

export const getDownloadUrl = (token: string) => {
  return `${getApiBaseUrl()}/employee-documents/download/${token}`;
};

// =========================
// GET APPROVED DOCUMENTS (FOR HR ADMIN SEARCH TAB)
// =========================
export const getApprovedDocuments = async (params?: {
  search?: string;
  document_type_id?: string;
}) => {
  const queryParams = new URLSearchParams();
  if (params?.search) queryParams.append('search', params.search);
  if (params?.document_type_id) queryParams.append('document_type_id', params.document_type_id);

  const response = await api.get(`/employee-documents/approved?${queryParams.toString()}`);
  return response.data;
};

// =========================
// DOWNLOAD DOCUMENT (TOKEN-BASED)
// =========================
export const downloadDocument = async (documentId: string, fileName?: string): Promise<void> => {
  try {
    // Step 1: Get download token
    const { token } = await getDownloadToken(documentId);
    
    // Step 2: Download file using token (public endpoint)
    const downloadUrl = getDownloadUrl(token);
    const response = await fetch(downloadUrl);
    
    if (!response.ok) {
      throw new Error('Failed to download document');
    }
    
    const blob = await response.blob();
    
    // Extract filename from Content-Disposition header if available
    const contentDisposition = response.headers.get('content-disposition');
    let downloadFileName = fileName || 'document';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        downloadFileName = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    }
    
    // Create blob URL and trigger download
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to download document:', error);
    throw error;
  }
};

// =========================
// PREVIEW DOCUMENT (TOKEN-BASED) - Returns blob URL for preview
// =========================
export const getDocumentPreviewData = async (
  documentId: string,
): Promise<{ url: string; mimeType: string; fileName: string }> => {
  try {
    // Step 1: Get preview token with metadata
    const { token, mimeType, fileName } = await getPreviewToken(documentId);
    
    // Step 2: Fetch file using token (public endpoint)
    const previewUrl = getPreviewUrl(token);
    const response = await fetch(previewUrl);
    
    if (!response.ok) {
      throw new Error('Failed to load document for preview');
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    
    return {
      url,
      mimeType: mimeType || 'application/octet-stream',
      fileName: fileName || 'document',
    };
  } catch (error) {
    console.error('Failed to get document preview:', error);
    throw error;
  }
};

// =========================
// VIEW DOCUMENT IN NEW TAB (TOKEN-BASED)
// =========================
export const viewDocumentInNewTab = async (documentId: string): Promise<void> => {
  try {
    const { token } = await getPreviewToken(documentId);
    const previewUrl = getPreviewUrl(token);
    window.open(previewUrl, '_blank');
  } catch (error) {
    console.error('Failed to view document:', error);
    throw error;
  }
};