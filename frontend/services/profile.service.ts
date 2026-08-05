import { api } from '@/lib/api';

export interface OrgChainNode {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  hierarchyLevel: number;
  isEmployeeNode: boolean;
  isPositionNode: boolean;
  nodeType: { id: string; name: string; code: string };
  siblingCount: number;
  childCount: number;
  employeeName: string | null;
  positionTitle: string | null;
  gradeLevel: string | null;
  isManagerial: boolean;
}

export interface ProfileData {
  user: {
    id: string;
    username: string;
    isEmailVerified: boolean;
    lastLoginAt: string | null;
    createdAt: string;
    role: { id: string; name: string; code: string };
  };
  employee: {
    id: string;
    employee_code: string;
    manual_employee_code: string | null;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    full_name: string | null;
    gender: string | null;
    birth_date: string | null;
    email: string | null;
    phone_number: string | null;
    national_id: string | null;
    address: string | null;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    hire_date: string;
    hire_type: string | null;
    probation_end_date: string | null;
    tin_number: string | null;
    pension_number: string | null;
    profile_image_url: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    positions: { id: string; title: string; code: string | null; grade_level: string | null; is_managerial: boolean; is_executive: boolean };
    employee_statuses: { id: string; name: string; code: string };
    organization_nodes: {
      id: string; name: string; code: string | null; description: string | null; hierarchy_level: number;
      organization_node_types: { id: string; name: string; code: string };
    };
    employees: { id: string; full_name: string | null; email: string | null; phone_number: string | null; employee_code: string; positions: { title: string } } | null;
  };
  organizationChain: OrgChainNode[];
}

const getApiBaseUrl = () => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const getMyProfile = async (): Promise<ProfileData> => {
  const response = await api.get('/profile/me');
  return response.data;
};

export const updatePersonalInfo = async (data: {
  phone_number?: string;
  address?: string;
}): Promise<{ message: string }> => {
  const response = await api.patch('/profile/personal-info', data);
  return response.data;
};

export const updateEmergencyContact = async (data: {
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
}): Promise<{ message: string }> => {
  const response = await api.patch('/profile/emergency-contact', data);
  return response.data;
};

export const uploadProfileImage = async (file: File): Promise<{ message: string; profileImageUrl: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/profile/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return response.data;
};

export const removeProfileImage = async (): Promise<{ message: string }> => {
  const response = await api.delete('/profile/image');
  return response.data;
};

export const getProfileImageUrl = (fileName: string): string => {
  return `${getApiBaseUrl()}/profile/image/${fileName}`;
};