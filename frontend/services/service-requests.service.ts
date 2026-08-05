// service-requests.service.ts (frontend)
import { api } from '@/lib/api';

export interface ServiceRequest {
  id: string;
  employee_id: string;
  service_type_id: string;
  document_template_id?: string;
  status:
    | 'PENDING'
    | 'PENDING_HR_HEAD'
    | 'APPROVED'
    | 'REJECTED'
    | 'COMPLETED'
    | 'REVOKED'
    | 'PENDING_REVOCATION';
  purpose?: string;
  request_reference?: string;
  document_number?: string;
  valid_from?: string;
  valid_to?: string;
  requested_at: string;
  approved_by_employee_id?: string;
  approved_at?: string;
  rejection_reason?: string;
  generated_file_name?: string;
  generated_file_path?: string;
  generated_at?: string;
  revoked_by_employee_id?: string;
  revoked_at?: string;
  revocation_reason?: string;
  // NEW: revocation letter metadata
  revocation_letter_name?: string;
  revocation_letter_path?: string;
  revocation_letter_uploaded_at?: string;
  completed_at?: string;
  created_at: string;
  service_types?: {
    id: string;
    name: string;
    code: string;
    requires_approval?: boolean;
    requires_previous_revocation?: boolean;
  };
  document_templates?: {
    id: string;
    template_name: string;
    template_code?: string;
  };
  employees_service_requests_employee_idToemployees?: {
    id: string;
    employee_code: string;
    full_name: string;
    email?: string;
  };
  employees_service_requests_approved_by_employee_idToemployees?: {
    id: string;
    full_name: string;
  };
  user_provided_data?: Record<string, any>;
}

export interface CreateServiceRequestDto {
  service_type_id: string;
  document_template_id?: string;
  purpose?: string;
  user_provided_data?: Record<string, any>;
}

export interface ReviewServiceRequestDto {
  status: 'APPROVED' | 'REJECTED' | 'PENDING_HR_HEAD';
  rejection_reason?: string;
  document_number?: string;
  valid_from?: string;
  valid_to?: string;
}

// Employee-side revocation now only carries the request id;
// the letter file is appended as multipart/form-data.
export interface RevokeServiceRequestDto {
  service_request_id: string;
}

export interface ReviewRevocationDto {
  action: 'APPROVE' | 'REJECT';
  rejection_reason?: string;
}

export interface CanRequestResponse {
  canRequest: boolean;
  reason?: string;
  existingRequestId?: string;
  requiresUserInput?: boolean;
  serviceType?: {
    id: string;
    name: string;
    code: string;
    auto_generate: boolean;
    requires_approval: boolean;
  };
}

export interface ArchiveFilters {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ArchivePagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ArchiveResponse {
  items: ServiceRequest[];
  pagination: ArchivePagination;
}

// =========================
// Reads
// =========================

export const getServiceRequests = async (filters?: {
  status?: string;
  serviceTypeId?: string;
  employeeId?: string;
}): Promise<ServiceRequest[]> => {
  const response = await api.get('/service-requests', { params: filters });
  return response.data;
};

export const getMyServiceRequests = async (): Promise<ServiceRequest[]> => {
  const response = await api.get('/service-requests/my-requests');
  return response.data;
};

export const getMyDocuments = async (): Promise<ServiceRequest[]> => {
  const response = await api.get('/service-requests/my-documents');
  return response.data;
};

export const getPendingRequests = async (): Promise<ServiceRequest[]> => {
  const response = await api.get('/service-requests/pending');
  return response.data;
};

export const getServiceRequestStatistics = async () => {
  const response = await api.get('/service-requests/statistics');
  return response.data;
};

export const canRequestService = async (
  serviceTypeId: string,
): Promise<CanRequestResponse> => {
  const response = await api.get(
    `/service-requests/can-request/${serviceTypeId}`,
  );
  return response.data;
};

export const getServiceRequest = async (
  id: string,
): Promise<ServiceRequest> => {
  const response = await api.get(`/service-requests/${id}`);
  return response.data;
};

export const getDocumentArchive = async (
  filters?: ArchiveFilters,
): Promise<ArchiveResponse> => {
  const response = await api.get('/service-requests/archive', {
    params: filters,
  });
  return response.data;
};

// =========================
// Mutations
// =========================

export const createServiceRequest = async (
  data: CreateServiceRequestDto,
): Promise<ServiceRequest> => {
  const response = await api.post('/service-requests', data);
  return response.data;
};

export const reviewServiceRequest = async (
  id: string,
  data: ReviewServiceRequestDto,
): Promise<ServiceRequest> => {
  const response = await api.patch(`/service-requests/${id}/review`, data);
  return response.data;
};

// Multipart revocation: dto + file. We let axios set the boundary
// automatically (do not set Content-Type manually with FormData).
export const revokeServiceRequest = async (
  data: RevokeServiceRequestDto,
  file: File,
): Promise<ServiceRequest> => {
  const formData = new FormData();
  formData.append('service_request_id', data.service_request_id);
  formData.append('file', file);

  const response = await api.post('/service-requests/revoke', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const reviewRevocation = async (
  id: string,
  data: ReviewRevocationDto,
): Promise<{ message: string; status: string }> => {
  const response = await api.patch(
    `/service-requests/${id}/review-revocation`,
    data,
  );
  return response.data;
};

// =========================
// Document Download & View Helpers
// =========================

/**
 * Downloads the archived/generated document with proper authentication.
 * Fetches as blob and triggers browser download.
 */
export const downloadArchivedDocument = async (id: string, fileName?: string): Promise<void> => {
  try {
    const response = await api.get(`/service-requests/${id}/download`, {
      responseType: 'blob',
    });

    // Extract filename from Content-Disposition header if available
    const contentDisposition = response.headers['content-disposition'];
    let downloadFileName = fileName || 'document';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        downloadFileName = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    }

    // Create blob URL and trigger download
    const blob = new Blob([response.data], { type: response.headers['content-type'] });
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

/**
 * Gets a blob URL for viewing/previewing the document.
 * Returns the blob URL and mime type for rendering.
 */
export const getDocumentBlobUrl = async (
  id: string,
): Promise<{ url: string; mimeType: string; fileName: string }> => {
  try {
    const response = await api.get(`/service-requests/${id}/download`, {
      responseType: 'blob',
    });

    const mimeType = response.headers['content-type'] || 'application/octet-stream';
    
    // Extract filename from Content-Disposition header
    const contentDisposition = response.headers['content-disposition'];
    let fileName = 'document';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        fileName = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    }

    const blob = new Blob([response.data], { type: mimeType });
    const url = window.URL.createObjectURL(blob);

    return { url, mimeType, fileName };
  } catch (error) {
    console.error('Failed to get document for viewing:', error);
    throw error;
  }
};

/**
 * Opens the document in a new tab for viewing (with auth).
 * For PDFs, this works well. For other types, it will download.
 */
export const viewArchivedDocument = async (id: string): Promise<void> => {
  try {
    const { url, mimeType } = await getDocumentBlobUrl(id);
    
    // For PDFs, open in new tab; for others, this will still work
    const newWindow = window.open(url, '_blank');
    
    // Revoke the URL after a delay to free memory (but give time for the window to load)
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 60000); // 1 minute delay
    
    if (!newWindow) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }
  } catch (error) {
    console.error('Failed to view document:', error);
    throw error;
  }
};

/**
 * Downloads the revocation letter with proper authentication.
 */
export const downloadRevocationLetter = async (id: string, fileName?: string): Promise<void> => {
  try {
    const response = await api.get(`/service-requests/${id}/revocation-letter`, {
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'];
    let downloadFileName = fileName || 'revocation-letter';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        downloadFileName = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    }

    const blob = new Blob([response.data], { type: response.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Failed to download revocation letter:', error);
    throw error;
  }
};

/**
 * Gets blob URL for viewing revocation letter.
 */
export const getRevocationLetterBlobUrl = async (
  id: string,
): Promise<{ url: string; mimeType: string; fileName: string }> => {
  try {
    const response = await api.get(`/service-requests/${id}/revocation-letter`, {
      responseType: 'blob',
    });

    const mimeType = response.headers['content-type'] || 'application/octet-stream';
    
    const contentDisposition = response.headers['content-disposition'];
    let fileName = 'revocation-letter';
    
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (filenameMatch && filenameMatch[1]) {
        fileName = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''));
      }
    }

    const blob = new Blob([response.data], { type: mimeType });
    const url = window.URL.createObjectURL(blob);

    return { url, mimeType, fileName };
  } catch (error) {
    console.error('Failed to get revocation letter for viewing:', error);
    throw error;
  }
};

/**
 * Opens revocation letter in a new tab for viewing.
 */
export const viewRevocationLetter = async (id: string): Promise<void> => {
  try {
    const { url } = await getRevocationLetterBlobUrl(id);
    
    const newWindow = window.open(url, '_blank');
    
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
    }, 60000);
    
    if (!newWindow) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }
  } catch (error) {
    console.error('Failed to view revocation letter:', error);
    throw error;
  }
};