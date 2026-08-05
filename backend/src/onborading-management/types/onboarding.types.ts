// types/onboarding.types.ts

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// Task Status
export interface TaskStatus {
  id: string;
  code: string;
  name: string;
  description: string | null;
  display_order: number;
  color: string | null;
  is_active: boolean;
  created_at: string;
}

// Task Priority
export interface TaskPriority {
  id: string;
  code: string;
  name: string;
  description: string | null;
  display_order: number;
  sla_multiplier: number;
  color: string | null;
  is_active: boolean;
  created_at: string;
}

// Task Type
export interface TaskType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  owner_node_id: string;
  priority_id: string;
  estimated_hours: number;
  requires_evidence: boolean;
  is_mandatory: boolean;
  default_due_days: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  organization_nodes?: {
    id: string;
    name: string;
  };
  task_priorities?: {
    id: string;
    name: string;
    code: string;
    color: string;
  };
}

// Program Task
export interface ProgramTask {
  id: string;
  onboarding_program_id: string;
  task_type_id: string;
  sequence_no: number;
  due_after_days: number | null;
  priority_id: string | null;
  is_mandatory: boolean;
  remarks: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  onboarding_task_types?: TaskType;
  task_priorities?: TaskPriority;
  onboarding_program_task_dependencies?: {
    depends_on_program_task_id: string;
    dependency_type: string;
  }[];
}

// Document Requirement
export interface DocumentRequirement {
  id: string;
  onboarding_program_id: string;
  document_type_id: string;
  is_mandatory: boolean;
  due_after_days: number;
  remarks: string | null;
  created_at: string;
  document_types?: {
    id: string;
    name: string;
    code: null;
  };
}

// Review Template
export interface ReviewTemplateQuestionOption {
  id: string;
  review_template_question_id: string;
  option_value: string;
  option_label: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface ReviewTemplateQuestion {
  id: string;
  review_template_id: string;
  question: string;
  answer_type: 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'SINGLE_SELECT' | 'MULTI_SELECT' | 'RATING';
  is_required: boolean;
  sequence_no: number;
  help_text: string | null;
  responding_program_task_id: string | null;
  created_at: string;
  review_template_question_options?: ReviewTemplateQuestionOption[];
}

export interface ReviewTemplate {
  id: string;
  code: string;
  name: string;
  description: string | null;
  trigger_after_days: number;
  trigger_type: 'AFTER_DAYS' | 'ON_COMPLETION';
  is_mandatory: boolean;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  review_template_questions?: ReviewTemplateQuestion[];
}

// Onboarding Program
export interface OnboardingProgram {
  id: string;
  code: string;
  name: string;
  description: string | null;
  version_no: number;
  duration_days: number;
  onboarding_coordinator_node_id: string | null;
  onboarding_coordinator_employee_id: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  organization_nodes?: {
    id: string;
    name: string;
  };
  employees_onboarding_programs_onboarding_coordinator_employee_idToemployees?: {
    id: string;
    full_name: string;
    employee_code: string;
  };
  active_onboarding_count: number;
  onboarding_program_tasks?: ProgramTask[];
  onboarding_program_document_requirements?: DocumentRequirement[];
  linked_review_templates?: {
    review_template_id: string;
    link_scope: 'program' | 'task' | 'mixed';
    linked_task_type_id: string;
    question_task_mappings: {
      question_id: string;
      link_type: string;
      responding_program_task_type_id: string;
    }[];
    template: ReviewTemplate;
  }[];
  versions?: {
    id: string;
    version_no: number;
    is_active: boolean;
    created_at: string;
    duration_days: number;
  }[];
}

// API Error Response
export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}