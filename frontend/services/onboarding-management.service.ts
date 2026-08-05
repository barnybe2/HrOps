// services/onboarding-management.service.ts
import { api } from '@/lib/api';
import type {
  TaskStatus,
  TaskPriority,
  TaskType,
  OnboardingProgram,
  ReviewTemplate,
  PaginatedResponse,
  PaginationMeta,
} from '@/types/onboarding.types';

// Pagination params
interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// Task Statuses
export const getTaskStatuses = async (params?: PaginationParams): Promise<PaginatedResponse<TaskStatus>> => {
  const res = await api.get('/onboarding-management/task-statuses', { params });
  return res.data;
};

export const createTaskStatus = async (data: Partial<TaskStatus>): Promise<TaskStatus> => {
  const res = await api.post('/onboarding-management/task-statuses', data);
  return res.data;
};

export const updateTaskStatus = async (id: string, data: Partial<TaskStatus>): Promise<TaskStatus> => {
  const res = await api.patch(`/onboarding-management/task-statuses/${id}`, data);
  return res.data;
};

// Task Priorities
export const getTaskPriorities = async (params?: PaginationParams): Promise<PaginatedResponse<TaskPriority>> => {
  const res = await api.get('/onboarding-management/task-priorities', { params });
  return res.data;
};

export const createTaskPriority = async (data: Partial<TaskPriority>): Promise<TaskPriority> => {
  const res = await api.post('/onboarding-management/task-priorities', data);
  return res.data;
};

export const updateTaskPriority = async (id: string, data: Partial<TaskPriority>): Promise<TaskPriority> => {
  const res = await api.patch(`/onboarding-management/task-priorities/${id}`, data);
  return res.data;
};

// Task Types
export const getTaskTypes = async (params?: PaginationParams): Promise<PaginatedResponse<TaskType>> => {
  const res = await api.get('/onboarding-management/task-types', { params });
  return res.data;
};

export const createTaskType = async (data: Partial<TaskType>): Promise<TaskType> => {
  const res = await api.post('/onboarding-management/task-types', data);
  return res.data;
};

export const updateTaskType = async (id: string, data: Partial<TaskType>): Promise<TaskType> => {
  const res = await api.patch(`/onboarding-management/task-types/${id}`, data);
  return res.data;
};

// Programs
export const getPrograms = async (params?: PaginationParams): Promise<PaginatedResponse<OnboardingProgram>> => {
  const res = await api.get('/onboarding-management/programs', { params });
  return res.data;
};

export const getProgram = async (id: string): Promise<OnboardingProgram> => {
  const res = await api.get(`/onboarding-management/programs/${id}`);
  return res.data;
};

export const createProgram = async (data: Partial<OnboardingProgram>): Promise<OnboardingProgram> => {
  const res = await api.post('/onboarding-management/programs', data);
  return res.data;
};

export const updateProgram = async (id: string, data: Partial<OnboardingProgram>): Promise<OnboardingProgram> => {
  const res = await api.patch(`/onboarding-management/programs/${id}`, data);
  return res.data;
};

export const validateProgram = async (id: string, data: Partial<OnboardingProgram>): Promise<{ valid: boolean; errors: string[]; warnings: string[] }> => {
  const res = await api.post(`/onboarding-management/programs/${id}/validate`, data);
  return res.data;
};

export const createNewVersion = async (id: string): Promise<OnboardingProgram> => {
  const res = await api.post(`/onboarding-management/programs/${id}/new-version`);
  return res.data;
};

export const cloneProgram = async (id: string, data: { new_code: string; new_name: string; description?: string }): Promise<OnboardingProgram> => {
  const res = await api.post(`/onboarding-management/programs/${id}/clone`, data);
  return res.data;
};

export const previewProgram = async (id: string, hireDate: string): Promise<any> => {
  const res = await api.get(`/onboarding-management/programs/${id}/preview`, {
    params: { hireDate },
  });
  return res.data;
};

// Review Templates
export const getReviewTemplates = async (params?: PaginationParams): Promise<PaginatedResponse<ReviewTemplate>> => {
  const res = await api.get('/onboarding-management/review-templates', { params });
  return res.data;
};

export const createReviewTemplate = async (data: Partial<ReviewTemplate>): Promise<ReviewTemplate> => {
  const res = await api.post('/onboarding-management/review-templates', data);
  return res.data;
};

export const updateReviewTemplate = async (id: string, data: Partial<ReviewTemplate>): Promise<ReviewTemplate> => {
  const res = await api.patch(`/onboarding-management/review-templates/${id}`, data);
  return res.data;
};

// Dropdown Options
export const getDropdownOptions = async (): Promise<{
  orgNodes: any[];
  documentTypes: any[];
  priorities: TaskPriority[];
  taskTypes: TaskType[];
  employees: any[];
}> => {
  const res = await api.get('/onboarding-management/dropdown-options');
  return res.data;
};