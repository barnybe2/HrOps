import { api } from '@/lib/api';

export interface ServiceType {
  id: string;
  name: string;
  code: string;
  description?: string;
  requires_approval: boolean;
  auto_generate: boolean;
  requires_hr_function_head_approval: boolean;
  allow_multiple_active_requests: boolean;
  requires_previous_revocation: boolean;
  validity_period_days?: number;
  is_active: boolean;
  created_at: string;
  document_templates?: DocumentTemplate[];
  _count?: {
    service_requests: number;
  };
}

export interface DocumentTemplate {
  id: string;
  template_name: string;
  template_code: string;
  is_default: boolean;
}

export interface CreateServiceTypeDto {
  name: string;
  code: string;
  description?: string;
  requires_approval?: boolean;
  auto_generate?: boolean;
  requires_hr_function_head_approval?: boolean;
  allow_multiple_active_requests?: boolean;
  requires_previous_revocation?: boolean;
  validity_period_days?: number;
  is_active?: boolean;
}

export interface UpdateServiceTypeDto extends Partial<CreateServiceTypeDto> {}

// Get all service types (HR Admin)
export const getServiceTypes = async (includeInactive = false): Promise<ServiceType[]> => {
  const response = await api.get('/service-types', {
    params: { includeInactive },
  });
  return response.data;
};

// Get available services for employees
export const getAvailableServices = async (): Promise<ServiceType[]> => {
  const response = await api.get('/service-types/available');
  return response.data;
};

// Get one service type
export const getServiceType = async (id: string): Promise<ServiceType> => {
  const response = await api.get(`/service-types/${id}`);
  return response.data;
};

// Get statistics
export const getServiceTypeStatistics = async () => {
  const response = await api.get('/service-types/statistics');
  return response.data;
};

// Create service type
export const createServiceType = async (data: CreateServiceTypeDto): Promise<ServiceType> => {
  const response = await api.post('/service-types', data);
  return response.data;
};

// Update service type
export const updateServiceType = async (id: string, data: UpdateServiceTypeDto): Promise<ServiceType> => {
  const response = await api.patch(`/service-types/${id}`, data);
  return response.data;
};

// Delete service type
export const deleteServiceType = async (id: string): Promise<ServiceType> => {
  const response = await api.delete(`/service-types/${id}`);
  return response.data;
};