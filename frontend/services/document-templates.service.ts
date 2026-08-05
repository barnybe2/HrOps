import { api } from '@/lib/api';

export interface DocumentTemplate {
  id: string;
  service_type_id: string;
  template_name: string;
  template_code: string;
  template_file_name: string;
  template_file_path: string;
  version_number: number;
  is_default: boolean;
  is_active: boolean;
  requires_user_input: boolean;
  user_input_fields: UserInputField[];
  created_by_employee_id?: string;
  created_at: string;
  service_types?: {
    id: string;
    name: string;
    code: string;
  };
  employees?: {
    id: string;
    full_name: string;
  };
}

export interface UserInputField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'email' | 'phone';
  required: boolean;
  placeholder?: string;
  maxLength?: number;
  options?: { value: string; label: string }[];
  validation?: {
    pattern?: string;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  };
  id?: string;
  order?: number;
  width?: 'full' | 'half' | 'third';
  rows?: number;
  section?: string;
  helpText?: string;
  defaultValue?: string | number;
  hidden?: boolean;
  disabled?: boolean;
}

export interface UserInputFieldsResponse {
  requiresUserInput: boolean;
  fields: UserInputField[];
}

export interface CreateDocumentTemplateDto {
  service_type_id: string;
  template_name: string;
  template_code: string;
  is_default?: boolean;
  is_active?: boolean;
  requires_user_input?: boolean;
  user_input_fields?: UserInputField[];
}

export interface UpdateDocumentTemplateDto {
  template_name?: string;
  is_default?: boolean;
  is_active?: boolean;
  requires_user_input?: boolean;
  user_input_fields?: UserInputField[];
}

function sanitizeFieldsForApi(fields?: UserInputField[]): any[] | undefined {
  if (!fields || fields.length === 0) return undefined;

  return fields.map((field) => {
    const clean: Record<string, any> = {
      key: field.key,
      label: field.label,
      type: field.type,
      required: Boolean(field.required),
    };

    if (field.placeholder) clean.placeholder = field.placeholder;
    if (field.maxLength !== undefined && field.maxLength !== null) clean.maxLength = Number(field.maxLength);
    if (field.options && field.options.length > 0) clean.options = field.options;
    if (field.validation && Object.keys(field.validation).length > 0) clean.validation = field.validation;
    if (field.id) clean.id = String(field.id);
    if (field.order !== undefined && field.order !== null) clean.order = Number(field.order);
    if (field.width) clean.width = String(field.width);
    if (field.rows !== undefined && field.rows !== null) clean.rows = Number(field.rows);
    if (field.section) clean.section = String(field.section);
    if (field.helpText) clean.helpText = String(field.helpText);
    if (field.defaultValue !== undefined && field.defaultValue !== null && field.defaultValue !== '') clean.defaultValue = field.defaultValue;
    if (field.hidden === true) clean.hidden = true;
    if (field.disabled === true) clean.disabled = true;

    return clean;
  });
}

// Get all templates
export const getDocumentTemplates = async (
  serviceTypeId?: string,
  includeInactive = false,
): Promise<DocumentTemplate[]> => {
  const response = await api.get('/document-templates', {
    params: { serviceTypeId, includeInactive },
  });
  return response.data;
};

// Get templates by service type
export const getTemplatesByServiceType = async (serviceTypeId: string): Promise<DocumentTemplate[]> => {
  const response = await api.get(`/document-templates/by-service-type/${serviceTypeId}`);
  return response.data;
};

// Get one template
export const getDocumentTemplate = async (id: string): Promise<DocumentTemplate> => {
  const response = await api.get(`/document-templates/${id}`);
  return response.data;
};

// Get user input fields for a specific template
export const getTemplateUserInputFields = async (templateId: string): Promise<UserInputFieldsResponse> => {
  const response = await api.get(`/document-templates/${templateId}/user-input-fields`);
  return response.data;
};

// Get user input fields by service type ID
export const getUserInputFieldsByServiceType = async (serviceTypeId: string): Promise<UserInputFieldsResponse> => {
  const response = await api.get(`/document-templates/user-input-fields/by-service-type/${serviceTypeId}`);
  return response.data;
};

// Upload/Create template
export const createDocumentTemplate = async (
  data: CreateDocumentTemplateDto,
  file: File,
): Promise<DocumentTemplate> => {
  const formData = new FormData();
  formData.append('service_type_id', data.service_type_id);
  formData.append('template_name', data.template_name);
  formData.append('template_code', data.template_code);
  if (data.is_default !== undefined) formData.append('is_default', String(data.is_default));
  if (data.is_active !== undefined) formData.append('is_active', String(data.is_active));
  if (data.requires_user_input !== undefined) formData.append('requires_user_input', String(data.requires_user_input));

  const sanitized = sanitizeFieldsForApi(data.user_input_fields);
  if (sanitized && sanitized.length > 0) {
    formData.append('user_input_fields', JSON.stringify(sanitized));
  }

  formData.append('file', file);

  const response = await api.post('/document-templates', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

// Update template metadata
export const updateDocumentTemplate = async (
  id: string,
  data: UpdateDocumentTemplateDto,
): Promise<DocumentTemplate> => {
  const payload: any = { ...data };

  if (data.user_input_fields) {
    payload.user_input_fields = sanitizeFieldsForApi(data.user_input_fields);
  }

  const response = await api.patch(`/document-templates/${id}`, payload);
  return response.data;
};

// Upload new version
export const uploadTemplateVersion = async (id: string, file: File): Promise<DocumentTemplate> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post(`/document-templates/${id}/upload-version`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

// Delete template (soft)
export const deleteDocumentTemplate = async (id: string): Promise<DocumentTemplate> => {
  const response = await api.delete(`/document-templates/${id}`);
  return response.data;
};

// =========================
// DOWNLOAD TEMPLATE (with auth token)
// =========================
export const downloadTemplate = async (id: string, fileName?: string): Promise<void> => {
  try {
    const response = await api.get(`/document-templates/${id}/download`, {
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'];
    let downloadFileName = fileName || 'template';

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
    console.error('Failed to download template:', error);
    throw error;
  }
};

// Legacy helper — kept for backward compatibility but use downloadTemplate instead
export const getTemplateDownloadUrl = (id: string): string => {
  return `${api.defaults.baseURL}/document-templates/${id}/download`;
};

// =========================
// VERSION HISTORY
// =========================
export interface TemplateVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  filePath: string;
  fileSize: number | null;
  changeNote: string | null;
  uploadedBy: string | null;
  uploadedByCode: string | null;
  createdAt: string;
  isCurrent: boolean;
}

export interface VersionHistoryResponse {
  template: {
    id: string;
    template_name: string;
    template_code: string;
    current_version: number;
  };
  versions: TemplateVersion[];
}

export const getVersionHistory = async (templateId: string): Promise<VersionHistoryResponse> => {
  const response = await api.get(`/document-templates/${templateId}/versions`);
  return response.data;
};

export const downloadVersion = async (versionId: string, fileName?: string): Promise<void> => {
  try {
    const response = await api.get(`/document-templates/versions/${versionId}/download`, { responseType: 'blob' });
    const contentDisposition = response.headers['content-disposition'];
    let downloadFileName = fileName || 'template';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) downloadFileName = decodeURIComponent(match[1].replace(/['"]/g, ''));
    }
    const blob = new Blob([response.data], { type: response.headers['content-type'] });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = downloadFileName;
    document.body.appendChild(link); link.click();
    document.body.removeChild(link); window.URL.revokeObjectURL(url);
  } catch (error) { console.error('Failed to download version:', error); throw error; }
};

export const rollbackToVersion = async (templateId: string, versionId: string): Promise<DocumentTemplate> => {
  const response = await api.post(`/document-templates/${templateId}/rollback/${versionId}`);
  return response.data;
};

export const uploadTemplateVersionWithNote = async (id: string, file: File, changeNote?: string): Promise<DocumentTemplate> => {
  const formData = new FormData();
  formData.append('file', file);
  if (changeNote) formData.append('change_note', changeNote);
  const response = await api.post(`/document-templates/${id}/upload-version`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return response.data;
};