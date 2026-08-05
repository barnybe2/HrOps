// =============================================================
// TEMPLATE VARIABLES CONFIGURATION
// Aligned with actual Prisma schema models
// =============================================================

export interface TemplateVariable {
  key: string;
  label: string;
  description: string;
  source:
    | 'employee'
    | 'organization'
    | 'document'
    | 'computed'
    | 'compensation'
    | 'position_history'
    | 'user_input';
  field?: string;
  format?: 'date' | 'currency' | 'number' | 'uppercase' | 'lowercase';
  required?: boolean;
  isLoop?: boolean;
  loopKey?: string;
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

export interface VariableGroup {
  key: string;
  label: string;
  description: string;
  variables: TemplateVariable[];
  isLoop?: boolean;
  loopSyntax?: string;
  templateExample?: string;
}

export interface ServiceTypeVariables {
  serviceTypeCode: string;
  variables: TemplateVariable[];
  variableGroups?: VariableGroup[];
  userInputFields?: UserInputField[];
}

// =========================
// COMMON VARIABLES
// =========================
export const COMMON_VARIABLES: TemplateVariable[] = [
  // ── Employee Basic Info
  {
    key: 'employee_name',
    label: 'Employee Full Name',
    description:
      'Full name of the employee (auto-computed from first + middle + last)',
    source: 'employee',
    field: 'full_name',
    required: true,
  },
  {
    key: 'employee_first_name',
    label: 'First Name',
    description: 'First name',
    source: 'employee',
    field: 'first_name',
  },
  {
    key: 'employee_middle_name',
    label: 'Middle Name',
    description: 'Middle name',
    source: 'employee',
    field: 'middle_name',
  },
  {
    key: 'employee_last_name',
    label: 'Last Name',
    description: 'Last name',
    source: 'employee',
    field: 'last_name',
  },
  {
    key: 'employee_code',
    label: 'Employee Code',
    description: 'System-generated employee code',
    source: 'employee',
    field: 'employee_code',
    required: true,
  },
  {
    key: 'manual_employee_code',
    label: 'Manual Employee Code',
    description: 'Manual employee code if assigned',
    source: 'employee',
    field: 'manual_employee_code',
  },
  {
    key: 'employee_email',
    label: 'Email',
    description: 'Employee email address',
    source: 'employee',
    field: 'email',
  },
  {
    key: 'employee_phone',
    label: 'Phone',
    description: 'Phone number',
    source: 'employee',
    field: 'phone_number',
  },
  {
    key: 'employee_national_id',
    label: 'National ID',
    description: 'National identification number',
    source: 'employee',
    field: 'national_id',
  },
  {
    key: 'employee_gender',
    label: 'Gender',
    description: 'Gender',
    source: 'employee',
    field: 'gender',
  },

  // ── Gender Pronouns
  {
    key: 'gender_adjective',
    label: 'Gender Adjective (He/She)',
    description:
      'Subject pronoun based on employee gender — "He" for Male, "She" for Female',
    source: 'computed',
  },
  {
    key: 'gender_adjective_lower',
    label: 'Gender Adjective (he/she)',
    description: 'Lowercase subject pronoun',
    source: 'computed',
  },
  {
    key: 'gender_possessive',
    label: 'Gender Possessive (His/Her)',
    description: 'Possessive pronoun based on employee gender',
    source: 'computed',
  },
  {
    key: 'gender_possessive_lower',
    label: 'Gender Possessive (his/her)',
    description: 'Lowercase possessive pronoun',
    source: 'computed',
  },
  {
    key: 'gender_object',
    label: 'Gender Object (Him/Her)',
    description: 'Object pronoun based on employee gender',
    source: 'computed',
  },
  {
    key: 'gender_object_lower',
    label: 'Gender Object (him/her)',
    description: 'Lowercase object pronoun',
    source: 'computed',
  },

  // ── Personal
  {
    key: 'employee_birth_date',
    label: 'Birth Date',
    description: 'Date of birth',
    source: 'employee',
    field: 'birth_date',
    format: 'date',
  },
  {
    key: 'employee_age',
    label: 'Age',
    description: 'Current age in years (computed from birth_date)',
    source: 'computed',
  },
  {
    key: 'employee_address',
    label: 'Address',
    description: 'Current address',
    source: 'employee',
    field: 'address',
  },
  {
    key: 'tin_number',
    label: 'TIN Number',
    description: 'Employee Tax Identification Number',
    source: 'employee',
    field: 'tin_number',
  },
  {
    key: 'pension_number',
    label: 'Pension Number',
    description: 'Employee pension number',
    source: 'employee',
    field: 'pension_number',
  },
  {
    key: 'emergency_contact_name',
    label: 'Emergency Contact Name',
    description: 'Emergency contact person',
    source: 'employee',
    field: 'emergency_contact_name',
  },
  {
    key: 'emergency_contact_phone',
    label: 'Emergency Contact Phone',
    description: 'Emergency contact number',
    source: 'employee',
    field: 'emergency_contact_phone',
  },

  // ── Employment Info
  {
    key: 'employee_hire_date',
    label: 'Hire Date',
    description: 'Date of joining',
    source: 'employee',
    field: 'hire_date',
    format: 'date',
  },
  {
    key: 'employee_hire_type',
    label: 'Hire Type',
    description: 'Type of hire (e.g., Permanent, Contract)',
    source: 'employee',
    field: 'hire_type',
  },
  {
    key: 'employee_probation_end',
    label: 'Probation End Date',
    description: 'End of probation period',
    source: 'employee',
    field: 'probation_end_date',
    format: 'date',
  },
  {
    key: 'employee_termination_date',
    label: 'Termination Date',
    description: 'Date of termination',
    source: 'employee',
    field: 'termination_date',
    format: 'date',
  },
  {
    key: 'employee_resignation_date',
    label: 'Resignation Date',
    description: 'Date of resignation',
    source: 'employee',
    field: 'resignation_date',
    format: 'date',
  },

  // ── Position
  {
    key: 'employee_position',
    label: 'Position/Job Title',
    description: 'Current job title from positions.title',
    source: 'employee',
    field: 'positions.title',
    required: true,
  },
  {
    key: 'employee_position_code',
    label: 'Position Code',
    description: 'Position code from positions.code',
    source: 'employee',
    field: 'positions.code',
  },
  {
    key: 'employee_grade_level',
    label: 'Grade Level',
    description: 'Position grade level from positions.grade_level',
    source: 'employee',
    field: 'positions.grade_level',
  },
  {
    key: 'is_managerial',
    label: 'Is Managerial',
    description: 'Whether position is managerial',
    source: 'employee',
    field: 'positions.is_managerial',
  },
  {
    key: 'is_executive',
    label: 'Is Executive',
    description: 'Whether position is executive',
    source: 'employee',
    field: 'positions.is_executive',
  },
  {
    key: 'position_hierarchy_rank',
    label: 'Position Hierarchy Rank',
    description: 'Hierarchy rank of the position',
    source: 'employee',
    field: 'positions.hierarchy_rank',
  },

  // ── Department/Organization
  {
    key: 'employee_department',
    label: 'Department',
    description: 'Department/Unit name from organization_nodes.name',
    source: 'employee',
    field: 'organization_nodes.name',
    required: true,
  },
  {
    key: 'employee_department_code',
    label: 'Department Code',
    description: 'Department code from organization_nodes.code',
    source: 'employee',
    field: 'organization_nodes.code',
  },
  {
    key: 'employee_department_description',
    label: 'Department Description',
    description: 'Department description',
    source: 'employee',
    field: 'organization_nodes.description',
  },
  {
    key: 'org_hierarchy_level',
    label: 'Organization Hierarchy Level',
    description: 'Hierarchy level of the org node',
    source: 'employee',
    field: 'organization_nodes.hierarchy_level',
  },

  // ── Employee Status
  {
    key: 'employee_status',
    label: 'Employee Status',
    description: 'Current status name',
    source: 'employee',
    field: 'employee_statuses.name',
  },
  {
    key: 'employee_status_code',
    label: 'Status Code',
    description: 'Status code',
    source: 'employee',
    field: 'employee_statuses.code',
  },
  {
    key: 'is_active',
    label: 'Is Active',
    description: 'Whether employee is currently active',
    source: 'employee',
    field: 'is_active',
  },

  // ── Supervisor
  {
    key: 'supervisor_name',
    label: 'Supervisor Name',
    description: 'Direct supervisor full name',
    source: 'employee',
    field: 'supervisor.full_name',
  },
  {
    key: 'supervisor_position',
    label: 'Supervisor Position',
    description: 'Supervisor job title',
    source: 'employee',
    field: 'supervisor.positions.title',
  },
  {
    key: 'supervisor_email',
    label: 'Supervisor Email',
    description: 'Supervisor email address',
    source: 'employee',
    field: 'supervisor.email',
  },

  // ── Compensation
  {
    key: 'basic_salary',
    label: 'Basic Salary',
    description: 'Current basic monthly salary',
    source: 'compensation',
    format: 'currency',
  },
  {
    key: 'salary_currency',
    label: 'Salary Currency',
    description: 'Currency code (default: ETB)',
    source: 'compensation',
  },
  {
    key: 'salary_effective_from',
    label: 'Salary Effective From',
    description: 'Current salary effective date',
    source: 'compensation',
    format: 'date',
  },
  {
    key: 'salary_effective_to',
    label: 'Salary Effective To',
    description: 'Current salary end date',
    source: 'compensation',
    format: 'date',
  },
  {
    key: 'salary_change_reason',
    label: 'Salary Change Reason',
    description: 'Reason for last salary change',
    source: 'compensation',
  },
  {
    key: 'salary_in_words',
    label: 'Salary in Words',
    description: 'Salary amount in words (computed)',
    source: 'computed',
  },

  // ── Organization Info
  {
    key: 'company_name',
    label: 'Company Name',
    description: 'Organization name',
    source: 'organization',
    required: true,
  },
  {
    key: 'company_address',
    label: 'Company Address',
    description: 'Registered address',
    source: 'organization',
  },
  {
    key: 'company_phone',
    label: 'Company Phone',
    description: 'Main phone number',
    source: 'organization',
  },
  {
    key: 'company_email',
    label: 'Company Email',
    description: 'Official email',
    source: 'organization',
  },
  {
    key: 'company_tin',
    label: 'Company TIN',
    description: 'Tax identification number',
    source: 'organization',
  },
  {
    key: 'hr_manager_name',
    label: 'HR Manager Name',
    description: 'Name of HR Manager',
    source: 'organization',
  },
  {
    key: 'ceo_name',
    label: 'CEO Name',
    description: 'Name of CEO/Managing Director',
    source: 'organization',
  },

  // ── Document Info
  {
    key: 'document_number',
    label: 'Document Number',
    description: 'Unique document reference',
    source: 'document',
    required: true,
  },
  {
    key: 'reference_number',
    label: 'Reference Number',
    description: 'Document reference number (auto-generated)',
    source: 'document',
    required: true,
  },
  {
    key: 'document_date',
    label: 'Issue Date',
    description: 'Date of issue',
    source: 'document',
    format: 'date',
    required: true,
  },
  {
    key: 'approval_date',
    label: 'Approval Date',
    description: 'Date when the document was approved by HR',
    source: 'document',
    format: 'date',
  },
  {
    key: 'valid_from',
    label: 'Valid From',
    description: 'Start of validity',
    source: 'document',
    format: 'date',
  },
  {
    key: 'valid_to',
    label: 'Valid Until',
    description: 'End of validity',
    source: 'document',
    format: 'date',
  },
  {
    key: 'request_reference',
    label: 'Request Reference',
    description: 'Original request reference',
    source: 'document',
  },
  {
    key: 'purpose',
    label: 'Purpose',
    description: 'Purpose of request',
    source: 'document',
  },

  // ── Computed/Dynamic
  {
    key: 'current_date',
    label: 'Current Date',
    description: "Today's date at time of generation",
    source: 'computed',
    format: 'date',
  },
  {
    key: 'current_date_formatted',
    label: 'Current Date (DD/MM/YYYY)',
    description: "Today's date in DD/MM/YYYY format",
    source: 'computed',
    format: 'date',
  },
  {
    key: 'current_date_long',
    label: 'Current Date (Long)',
    description: "Today's date in long format (e.g., January 15, 2025)",
    source: 'computed',
    format: 'date',
  },
  {
    key: 'current_year',
    label: 'Current Year',
    description: 'Current year (e.g., 2025)',
    source: 'computed',
  },
  {
    key: 'current_month',
    label: 'Current Month',
    description: 'Current month name (e.g., January)',
    source: 'computed',
  },
  {
    key: 'current_day',
    label: 'Current Day',
    description: 'Current day of month (e.g., 15)',
    source: 'computed',
  },
  {
    key: 'years_of_service',
    label: 'Years of Service',
    description: 'Total years from hire_date to now (computed)',
    source: 'computed',
  },
  {
    key: 'months_of_service',
    label: 'Months of Service',
    description: 'Total months from hire_date to now (computed)',
    source: 'computed',
  },
  {
    key: 'service_duration',
    label: 'Service Duration',
    description: 'Formatted duration (e.g., 2 years and 3 months)',
    source: 'computed',
  },
  {
    key: 'total_service_duration',
    label: 'Total Service Duration (All Positions)',
    description: 'Total computed duration across all positions held',
    source: 'computed',
  },

  // ── Position History Single Lookups
  {
    key: 'previous_position',
    label: 'Previous Position',
    description:
      'Most recent previous job title from employee_position_history',
    source: 'position_history',
  },
  {
    key: 'previous_position_start_date',
    label: 'Previous Position Start Date',
    description: 'Start date of previous position',
    source: 'position_history',
    format: 'date',
  },
  {
    key: 'previous_position_end_date',
    label: 'Previous Position End Date',
    description: 'End date of previous position',
    source: 'position_history',
    format: 'date',
  },
  {
    key: 'previous_department',
    label: 'Previous Department',
    description: 'Previous department name',
    source: 'position_history',
  },
  {
    key: 'promotion_date',
    label: 'Last Promotion Date',
    description: 'Date of last PROMOTION record',
    source: 'position_history',
    format: 'date',
  },
  {
    key: 'total_promotions',
    label: 'Total Promotions',
    description: 'Count of PROMOTION records',
    source: 'position_history',
  },
  {
    key: 'position_history_summary',
    label: 'Position History Summary',
    description:
      'Comma-separated summary of all positions held with date ranges',
    source: 'position_history',
  },
  {
    key: 'position_history_formatted',
    label: 'Position History (Formatted Paragraph)',
    description:
      'Human-readable position history for letters — e.g., "Digital Marketing from September 2022 to August 2024, Marketing Manager from September 2024 - Present". Shows only current position if no history.',
    source: 'position_history',
  },
  {
    key: 'positions_held_count',
    label: 'Total Positions Held',
    description: 'Count of all position records in employee_position_history',
    source: 'position_history',
  },
  {
    key: 'departments_worked_summary',
    label: 'Departments Worked (Summary)',
    description: 'Distinct departments from position history',
    source: 'position_history',
  },
  {
    key: 'first_position_title',
    label: 'First Position Title',
    description:
      'The very first position the employee held (from earliest position history record)',
    source: 'position_history',
  },
  {
    key: 'first_position_start_date',
    label: 'First Position Start Date',
    description: 'Start date of the first position held',
    source: 'position_history',
    format: 'date',
  },
  {
    key: 'latest_position_title',
    label: 'Latest/Current Position Title',
    description: 'The most recent position (last in history or current)',
    source: 'position_history',
  },

  // ── Photo
  {
    key: 'employee_photo_url',
    label: 'Employee Photo URL',
    description: 'Profile image URL',
    source: 'employee',
    field: 'profile_image_url',
  },
];

// =========================
// LOOP VARIABLE GROUPS
// =========================
export const LOOP_VARIABLE_GROUPS: VariableGroup[] = [
  {
    key: 'position_history_list',
    label: 'Position History List (Loop)',
    description:
      'Loop through ALL positions held by the employee, ordered by start date ascending. Each iteration is one record from employee_position_history joined with positions and organization_nodes. The current position is automatically included as the last entry with end_date = "Present". Use this for Work Experience Letters, Experience Certificates, and any document that needs a chronological list of roles.',
    isLoop: true,
    loopSyntax:
      '{{#position_history_list}}\n  {{ph_position_title}} | {{ph_department}} | {{ph_start_date}} – {{ph_end_date}} | {{ph_duration}}\n{{/position_history_list}}',
    templateExample:
      '──────────────────────────────────────────────────\nWORK EXPERIENCE RECORD\n──────────────────────────────────────────────────\n{{#position_history_list}}\n{{ph_index}}. {{ph_position_title}}\n   Department : {{ph_department}}\n   Grade      : {{ph_position_grade}}\n   Period     : {{ph_start_date}} – {{ph_end_date}}\n   Duration   : {{ph_duration}}\n   Type       : {{ph_change_type}}\n{{/position_history_list}}\n──────────────────────────────────────────────────',
    variables: [
      {
        key: 'ph_index',
        label: 'Row Number',
        description: 'Sequential row number (1, 2, 3 …)',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_position_title',
        label: 'Position Title',
        description:
          'Job title in this history record (positions.title via position_id)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_position_code',
        label: 'Position Code',
        description: 'Position code (positions.code)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_position_grade',
        label: 'Grade Level',
        description: 'Grade level of position (positions.grade_level)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_is_managerial',
        label: 'Is Managerial',
        description: 'Yes / No — whether this was a managerial position',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_is_executive',
        label: 'Is Executive',
        description: 'Yes / No — whether this was an executive position',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_department',
        label: 'Department',
        description:
          'Department at that time (organization_nodes.name via organization_node_id)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_department_code',
        label: 'Department Code',
        description: 'Department code (organization_nodes.code)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_org_type',
        label: 'Organization Node Type',
        description: 'Type of org unit (e.g., Department, Division, Branch)',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_start_date',
        label: 'Start Date',
        description: 'Position start date',
        source: 'position_history',
        format: 'date',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_end_date',
        label: 'End Date',
        description:
          'Position end date — shows "Present" if employee is still in this role',
        source: 'position_history',
        format: 'date',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_duration',
        label: 'Duration',
        description: 'Computed duration in this role (e.g., "2 yrs 4 mos")',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_duration_years',
        label: 'Duration Years',
        description: 'Number of full years in this position',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_duration_months',
        label: 'Duration Months',
        description: 'Remaining months after full years',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_change_type',
        label: 'Change Type',
        description:
          'How employee entered this role: INITIAL, PROMOTION, TRANSFER, etc.',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_change_type_label',
        label: 'Change Type (Human Readable)',
        description:
          'Formatted change type label — e.g., "Promotion", "Transfer"',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_remarks',
        label: 'Remarks',
        description: 'Remarks for this position change',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_is_current',
        label: 'Is Current Position',
        description: '"Yes" if this is the employee\'s current active position',
        source: 'computed',
        loopKey: 'position_history_list',
      },
      {
        key: 'ph_hierarchy_rank',
        label: 'Position Hierarchy Rank',
        description: 'Hierarchy rank number of the position',
        source: 'position_history',
        loopKey: 'position_history_list',
      },
    ],
  },
  {
    key: 'compensation_history_list',
    label: 'Compensation History List (Loop)',
    description:
      'Loop through all compensation records ordered by effective_from descending.',
    isLoop: true,
    loopSyntax:
      '{{#compensation_history_list}}\n  {{comp_basic_salary}} {{comp_currency}} | From: {{comp_effective_from}} | {{comp_change_reason}}\n{{/compensation_history_list}}',
    templateExample:
      '──────────────────────────────────────────────────\nCOMPENSATION HISTORY\n──────────────────────────────────────────────────\n{{#compensation_history_list}}\n{{comp_index}}. {{comp_basic_salary}} {{comp_currency}}\n   Effective : {{comp_effective_from}} – {{comp_effective_to}}\n   Reason    : {{comp_change_reason}}\n   Status    : {{comp_is_active}}\n{{/compensation_history_list}}\n──────────────────────────────────────────────────',
    variables: [
      {
        key: 'comp_index',
        label: 'Row Number',
        description: 'Sequential number (1, 2, 3…)',
        source: 'computed',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_basic_salary',
        label: 'Basic Salary',
        description: 'Basic salary in this record',
        source: 'compensation',
        format: 'currency',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_salary_in_words',
        label: 'Salary in Words',
        description: 'Basic salary amount written out in words',
        source: 'computed',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_currency',
        label: 'Currency',
        description: 'Currency code',
        source: 'compensation',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_effective_from',
        label: 'Effective From',
        description: 'Salary effective start date',
        source: 'compensation',
        format: 'date',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_effective_to',
        label: 'Effective To',
        description: 'Salary effective end date — "Present" if null',
        source: 'compensation',
        format: 'date',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_change_reason',
        label: 'Change Reason',
        description: 'Reason for this salary change',
        source: 'compensation',
        loopKey: 'compensation_history_list',
      },
      {
        key: 'comp_is_active',
        label: 'Is Active',
        description: '"Yes" if this is current active compensation',
        source: 'compensation',
        loopKey: 'compensation_history_list',
      },
    ],
  },
];

// =========================
// SERVICE-SPECIFIC VARIABLES
// =========================
export const SERVICE_SPECIFIC_VARIABLES: ServiceTypeVariables[] = [
  {
    serviceTypeCode: 'EXPERIENCE_LETTER',
    variables: [
      {
        key: 'last_working_day',
        label: 'Last Working Day',
        description: 'Termination or resignation date — empty if still active',
        source: 'employee',
        field: 'termination_date',
        format: 'date',
      },
      {
        key: 'employment_status_text',
        label: 'Employment Status Text',
        description:
          '"is currently employed" or "was employed" (computed from is_active)',
        source: 'computed',
      },
      {
        key: 'positions_held_count',
        label: 'Total Positions Held',
        description:
          'Count of all position records in employee_position_history',
        source: 'position_history',
      },
      {
        key: 'departments_worked_summary',
        label: 'Departments Worked (Summary)',
        description:
          'Distinct departments from position history as a comma-separated string',
        source: 'position_history',
      },
      {
        key: 'total_service_duration',
        label: 'Total Service Duration',
        description: 'Total duration from hire_date to now/termination',
        source: 'computed',
      },
      {
        key: 'first_position_title',
        label: 'First Position Title',
        description: 'The very first position the employee held',
        source: 'position_history',
      },
      {
        key: 'first_position_start_date',
        label: 'First Position Start Date',
        description: 'Start date of the first position held',
        source: 'position_history',
        format: 'date',
      },
      {
        key: 'latest_position_title',
        label: 'Latest/Current Position Title',
        description: 'The most recent or current position title',
        source: 'position_history',
      },
      {
        key: 'total_promotions',
        label: 'Total Promotions',
        description: 'Total number of PROMOTION entries in position history',
        source: 'position_history',
      },
      {
        key: 'position_history_formatted',
        label: 'Position History (Formatted Paragraph)',
        description:
          'Human-readable chronological position list for work experience letters — "Title from Month Year to Month Year, Title from Month Year - Present"',
        source: 'position_history',
      },
    ],
    variableGroups: [LOOP_VARIABLE_GROUPS[0]],
  },
  {
    serviceTypeCode: 'SALARY_CERTIFICATE',
    variables: [
      {
        key: 'salary_month',
        label: 'Salary Month',
        description: 'Month of salary (e.g., January 2024)',
        source: 'computed',
      },
      {
        key: 'salary_year',
        label: 'Salary Year',
        description: 'Year of salary',
        source: 'computed',
      },
      {
        key: 'annual_salary',
        label: 'Annual Salary',
        description: 'Annual gross salary (basic_salary × 12)',
        source: 'compensation',
        format: 'currency',
      },
      {
        key: 'annual_salary_in_words',
        label: 'Annual Salary in Words',
        description: 'Annual salary in words (computed)',
        source: 'computed',
      },
    ],
    variableGroups: [LOOP_VARIABLE_GROUPS[1]],
  },
  {
    serviceTypeCode: 'EMPLOYMENT_CERTIFICATE',
    variables: [
      {
        key: 'employment_status_text',
        label: 'Employment Status Text',
        description: 'Currently employed / Was employed',
        source: 'computed',
      },
      {
        key: 'employment_type',
        label: 'Employment Type',
        description: 'Full-time, Part-time, Contract',
        source: 'employee',
        field: 'hire_type',
      },
      {
        key: 'total_service_duration',
        label: 'Total Service Duration',
        description: 'Total duration from hire_date',
        source: 'computed',
      },
    ],
  },
  {
    serviceTypeCode: 'ID_CARD',
    variables: [
      {
        key: 'id_card_issue_date',
        label: 'ID Card Issue Date',
        description: 'When ID card was issued',
        source: 'document',
        format: 'date',
      },
      {
        key: 'id_card_expiry_date',
        label: 'ID Card Expiry Date',
        description: 'ID card expiration',
        source: 'document',
        format: 'date',
      },
    ],
  },
  {
    serviceTypeCode: 'GUARANTEE_LETTER',
    variables: [
      {
        key: 'beneficiary_name',
        label: 'Beneficiary Name',
        description: 'Name of the person being guaranteed',
        source: 'user_input',
        required: true,
      },
      {
        key: 'beneficiary_national_id',
        label: 'Beneficiary National ID',
        description: 'National ID of the beneficiary',
        source: 'user_input',
      },
      {
        key: 'beneficiary_organization',
        label: 'Beneficiary Organization',
        description: 'Organization requesting the guarantee',
        source: 'user_input',
        required: true,
      },
      {
        key: 'guarantee_amount',
        label: 'Guarantee Amount',
        description: 'Amount being guaranteed',
        source: 'user_input',
        format: 'currency',
      },
      {
        key: 'guarantee_amount_in_words',
        label: 'Guarantee Amount in Words',
        description: 'Amount in words (computed)',
        source: 'computed',
      },
      {
        key: 'guarantee_purpose',
        label: 'Purpose of Guarantee',
        description: 'Why the guarantee is needed',
        source: 'user_input',
        required: true,
      },
      {
        key: 'relationship_to_beneficiary',
        label: 'Relationship to Beneficiary',
        description: 'How the employee is related to beneficiary',
        source: 'user_input',
      },
      {
        key: 'guarantee_duration',
        label: 'Guarantee Duration',
        description: 'How long the guarantee is valid',
        source: 'user_input',
      },
    ],
    userInputFields: [
      {
        key: 'beneficiary_name',
        label: 'Beneficiary Full Name',
        type: 'text',
        required: true,
        placeholder: 'Enter the full name of the person you are guaranteeing',
        maxLength: 200,
        width: 'full',
        order: 0,
        section: 'Beneficiary Information',
      },
      {
        key: 'beneficiary_national_id',
        label: 'Beneficiary National ID',
        type: 'text',
        required: false,
        placeholder: 'National ID number',
        maxLength: 50,
        width: 'half',
        order: 1,
        section: 'Beneficiary Information',
      },
      {
        key: 'beneficiary_organization',
        label: 'Requesting Organization',
        type: 'text',
        required: true,
        placeholder: 'Organization name (e.g., Bank, Company)',
        maxLength: 200,
        width: 'half',
        order: 2,
        section: 'Beneficiary Information',
      },
      {
        key: 'guarantee_amount',
        label: 'Guarantee Amount (ETB)',
        type: 'number',
        required: false,
        placeholder: '0.00',
        validation: { min: 0 },
        width: 'half',
        order: 3,
        section: 'Guarantee Details',
      },
      {
        key: 'guarantee_purpose',
        label: 'Purpose of Guarantee',
        type: 'textarea',
        required: true,
        placeholder: 'Describe why this guarantee is needed',
        maxLength: 500,
        rows: 3,
        width: 'full',
        order: 4,
        section: 'Guarantee Details',
      },
      {
        key: 'relationship_to_beneficiary',
        label: 'Relationship to Beneficiary',
        type: 'select',
        required: false,
        width: 'half',
        order: 5,
        section: 'Guarantee Details',
        options: [
          { value: 'SPOUSE', label: 'Spouse' },
          { value: 'CHILD', label: 'Child' },
          { value: 'PARENT', label: 'Parent' },
          { value: 'SIBLING', label: 'Sibling' },
          { value: 'RELATIVE', label: 'Other Relative' },
          { value: 'FRIEND', label: 'Friend' },
          { value: 'COLLEAGUE', label: 'Colleague' },
          { value: 'OTHER', label: 'Other' },
        ],
      },
      {
        key: 'guarantee_duration',
        label: 'Guarantee Duration',
        type: 'select',
        required: false,
        width: 'half',
        order: 6,
        section: 'Guarantee Details',
        options: [
          { value: '6_MONTHS', label: '6 Months' },
          { value: '1_YEAR', label: '1 Year' },
          { value: '2_YEARS', label: '2 Years' },
          { value: '3_YEARS', label: '3 Years' },
          { value: 'UNTIL_COMPLETION', label: 'Until Completion' },
          { value: 'UNLIMITED', label: 'Unlimited' },
        ],
      },
    ],
  },
  {
    serviceTypeCode: 'BANK_LETTER',
    variables: [
      {
        key: 'bank_name_input',
        label: 'Bank Name',
        description: 'Name of the bank',
        source: 'user_input',
        required: true,
      },
      {
        key: 'bank_branch_input',
        label: 'Bank Branch',
        description: 'Branch name or location',
        source: 'user_input',
      },
      {
        key: 'account_type',
        label: 'Account Type',
        description: 'Type of account being opened',
        source: 'user_input',
      },
      {
        key: 'letter_purpose',
        label: 'Letter Purpose',
        description: 'Purpose of the bank letter',
        source: 'user_input',
        required: true,
      },
      {
        key: 'loan_amount',
        label: 'Loan Amount',
        description: 'Requested loan amount',
        source: 'user_input',
        format: 'currency',
      },
      {
        key: 'loan_amount_in_words',
        label: 'Loan Amount in Words',
        description: 'Loan amount in words (computed)',
        source: 'computed',
      },
    ],
    userInputFields: [
      {
        key: 'bank_name_input',
        label: 'Bank Name',
        type: 'text',
        required: true,
        placeholder: 'e.g., Commercial Bank of Ethiopia',
        maxLength: 200,
        width: 'full',
        order: 0,
        section: 'Bank Information',
      },
      {
        key: 'bank_branch_input',
        label: 'Bank Branch',
        type: 'text',
        required: false,
        placeholder: 'Branch name or location',
        maxLength: 200,
        width: 'half',
        order: 1,
        section: 'Bank Information',
      },
      {
        key: 'account_type',
        label: 'Account Type',
        type: 'select',
        required: false,
        width: 'half',
        order: 2,
        section: 'Bank Information',
        options: [
          { value: 'SAVINGS', label: 'Savings Account' },
          { value: 'CURRENT', label: 'Current Account' },
          { value: 'LOAN', label: 'Loan Account' },
          { value: 'MORTGAGE', label: 'Mortgage Account' },
          { value: 'OTHER', label: 'Other' },
        ],
      },
      {
        key: 'letter_purpose',
        label: 'Purpose of Letter',
        type: 'select',
        required: true,
        width: 'full',
        order: 3,
        section: 'Request Details',
        options: [
          { value: 'ACCOUNT_OPENING', label: 'Account Opening' },
          { value: 'LOAN_APPLICATION', label: 'Loan Application' },
          { value: 'MORTGAGE_APPLICATION', label: 'Mortgage Application' },
          { value: 'SALARY_TRANSFER', label: 'Salary Transfer Setup' },
          { value: 'CREDIT_CARD', label: 'Credit Card Application' },
          { value: 'REFERENCE', label: 'Bank Reference' },
          { value: 'OTHER', label: 'Other Purpose' },
        ],
      },
      {
        key: 'loan_amount',
        label: 'Loan/Mortgage Amount (ETB)',
        type: 'number',
        required: false,
        placeholder: '0.00 (if applicable)',
        validation: { min: 0 },
        width: 'half',
        order: 4,
        section: 'Request Details',
        helpText: 'Only fill this if applying for a loan or mortgage',
      },
    ],
  },
  {
    serviceTypeCode: 'VISA_LETTER',
    variables: [
      {
        key: 'destination_country',
        label: 'Destination Country',
        description: 'Country the employee is traveling to',
        source: 'user_input',
        required: true,
      },
      {
        key: 'embassy_name',
        label: 'Embassy Name',
        description: 'Name of the embassy',
        source: 'user_input',
      },
      {
        key: 'travel_start_date',
        label: 'Travel Start Date',
        description: 'Expected travel start date',
        source: 'user_input',
        format: 'date',
      },
      {
        key: 'travel_end_date',
        label: 'Travel End Date',
        description: 'Expected return date',
        source: 'user_input',
        format: 'date',
      },
      {
        key: 'travel_purpose',
        label: 'Travel Purpose',
        description: 'Purpose of travel',
        source: 'user_input',
        required: true,
      },
      {
        key: 'visa_type',
        label: 'Visa Type',
        description: 'Type of visa being applied for',
        source: 'user_input',
      },
    ],
    userInputFields: [
      {
        key: 'destination_country',
        label: 'Destination Country',
        type: 'text',
        required: true,
        placeholder: 'e.g., United States, Germany',
        maxLength: 100,
        width: 'half',
        order: 0,
        section: 'Travel Information',
      },
      {
        key: 'embassy_name',
        label: 'Embassy/Consulate Name',
        type: 'text',
        required: false,
        placeholder: 'e.g., US Embassy Addis Ababa',
        maxLength: 200,
        width: 'half',
        order: 1,
        section: 'Travel Information',
      },
      {
        key: 'travel_start_date',
        label: 'Expected Travel Date',
        type: 'date',
        required: false,
        width: 'half',
        order: 2,
        section: 'Travel Information',
      },
      {
        key: 'travel_end_date',
        label: 'Expected Return Date',
        type: 'date',
        required: false,
        width: 'half',
        order: 3,
        section: 'Travel Information',
      },
      {
        key: 'travel_purpose',
        label: 'Purpose of Travel',
        type: 'select',
        required: true,
        width: 'half',
        order: 4,
        section: 'Visa Details',
        options: [
          { value: 'BUSINESS', label: 'Business/Work' },
          { value: 'CONFERENCE', label: 'Conference/Training' },
          { value: 'VACATION', label: 'Vacation/Personal' },
          { value: 'MEDICAL', label: 'Medical Treatment' },
          { value: 'EDUCATION', label: 'Education/Study' },
          { value: 'FAMILY_VISIT', label: 'Family Visit' },
          { value: 'OFFICIAL', label: 'Official/Government' },
          { value: 'OTHER', label: 'Other' },
        ],
      },
      {
        key: 'visa_type',
        label: 'Visa Type',
        type: 'select',
        required: false,
        width: 'half',
        order: 5,
        section: 'Visa Details',
        options: [
          { value: 'TOURIST', label: 'Tourist Visa' },
          { value: 'BUSINESS', label: 'Business Visa' },
          { value: 'WORK', label: 'Work Visa' },
          { value: 'STUDENT', label: 'Student Visa' },
          { value: 'TRANSIT', label: 'Transit Visa' },
          { value: 'MEDICAL', label: 'Medical Visa' },
          { value: 'OTHER', label: 'Other' },
        ],
      },
      {
        key: 'sponsor_details',
        label: 'Sponsor/Host Details',
        type: 'textarea',
        required: false,
        placeholder:
          'Name and contact of sponsor or host organization (if any)',
        maxLength: 500,
        rows: 3,
        width: 'full',
        order: 6,
        section: 'Visa Details',
      },
    ],
  },
  {
    serviceTypeCode: 'TRANSFER_LETTER',
    variables: [
      {
        key: 'transfer_from_department',
        label: 'Transfer From Department',
        description: 'Current department',
        source: 'employee',
        field: 'organization_nodes.name',
      },
      {
        key: 'transfer_to_department',
        label: 'Transfer To Department',
        description: 'New department',
        source: 'user_input',
        required: true,
      },
      {
        key: 'transfer_from_position',
        label: 'Transfer From Position',
        description: 'Current position',
        source: 'employee',
        field: 'positions.title',
      },
      {
        key: 'transfer_to_position',
        label: 'Transfer To Position',
        description: 'New position',
        source: 'user_input',
      },
      {
        key: 'transfer_effective_date',
        label: 'Transfer Effective Date',
        description: 'When transfer takes effect',
        source: 'user_input',
        format: 'date',
        required: true,
      },
      {
        key: 'transfer_reason',
        label: 'Transfer Reason',
        description: 'Reason for transfer',
        source: 'user_input',
      },
    ],
    userInputFields: [
      {
        key: 'transfer_to_department',
        label: 'New Department',
        type: 'text',
        required: true,
        placeholder: 'Enter new department name',
        maxLength: 200,
        width: 'half',
        order: 0,
      },
      {
        key: 'transfer_to_position',
        label: 'New Position',
        type: 'text',
        required: false,
        placeholder: 'Enter new position (if changing)',
        maxLength: 200,
        width: 'half',
        order: 1,
      },
      {
        key: 'transfer_effective_date',
        label: 'Effective Date',
        type: 'date',
        required: true,
        width: 'half',
        order: 2,
      },
      {
        key: 'transfer_reason',
        label: 'Reason for Transfer',
        type: 'textarea',
        required: false,
        placeholder: 'Briefly explain the reason for transfer',
        maxLength: 500,
        rows: 3,
        width: 'full',
        order: 3,
      },
    ],
  },
  {
    serviceTypeCode: 'PROMOTION_LETTER',
    variables: [
      {
        key: 'old_position',
        label: 'Previous Position',
        description: 'Position before promotion',
        source: 'position_history',
      },
      {
        key: 'new_position',
        label: 'New Position',
        description: 'Position after promotion',
        source: 'employee',
        field: 'positions.title',
      },
      {
        key: 'old_grade',
        label: 'Previous Grade',
        description: 'Grade level before promotion',
        source: 'position_history',
      },
      {
        key: 'new_grade',
        label: 'New Grade',
        description: 'Grade level after promotion',
        source: 'employee',
        field: 'positions.grade_level',
      },
      {
        key: 'old_salary',
        label: 'Previous Salary',
        description: 'Salary before promotion',
        source: 'position_history',
        format: 'currency',
      },
      {
        key: 'new_salary',
        label: 'New Salary',
        description: 'Current basic_salary',
        source: 'compensation',
        format: 'currency',
      },
      {
        key: 'salary_increment',
        label: 'Salary Increment',
        description: 'Amount of salary increase (computed)',
        source: 'computed',
        format: 'currency',
      },
      {
        key: 'salary_increment_percentage',
        label: 'Salary Increment %',
        description: 'Percentage of salary increase (computed)',
        source: 'computed',
      },
      {
        key: 'promotion_effective_date',
        label: 'Promotion Effective Date',
        description: 'When promotion takes effect',
        source: 'document',
        format: 'date',
      },
    ],
  },
  {
    serviceTypeCode: 'TERMINATION_LETTER',
    variables: [
      {
        key: 'last_working_day',
        label: 'Last Working Day',
        description: 'Final day of employment',
        source: 'employee',
        field: 'termination_date',
        format: 'date',
      },
    ],
  },
  {
    serviceTypeCode: 'WARNING_LETTER',
    variables: [
      {
        key: 'warning_type',
        label: 'Warning Type',
        description: 'Type of warning',
        source: 'user_input',
        required: true,
      },
      {
        key: 'warning_reason',
        label: 'Warning Reason',
        description: 'Reason for the warning',
        source: 'user_input',
        required: true,
      },
      {
        key: 'incident_date',
        label: 'Incident Date',
        description: 'When the incident occurred',
        source: 'user_input',
        format: 'date',
      },
      {
        key: 'incident_description',
        label: 'Incident Description',
        description: 'Details of the incident',
        source: 'user_input',
      },
      {
        key: 'improvement_expected',
        label: 'Expected Improvement',
        description: 'Expected behavior improvement',
        source: 'user_input',
      },
      {
        key: 'consequences',
        label: 'Consequences',
        description: 'Consequences if behavior continues',
        source: 'user_input',
      },
    ],
    userInputFields: [
      {
        key: 'warning_type',
        label: 'Warning Type',
        type: 'select',
        required: true,
        width: 'half',
        order: 0,
        section: 'Warning Details',
        options: [
          { value: 'VERBAL', label: 'Verbal Warning' },
          { value: 'FIRST_WRITTEN', label: 'First Written Warning' },
          { value: 'SECOND_WRITTEN', label: 'Second Written Warning' },
          { value: 'FINAL', label: 'Final Warning' },
        ],
      },
      {
        key: 'warning_reason',
        label: 'Reason for Warning',
        type: 'select',
        required: true,
        width: 'half',
        order: 1,
        section: 'Warning Details',
        options: [
          { value: 'ATTENDANCE', label: 'Attendance Issues' },
          { value: 'PERFORMANCE', label: 'Poor Performance' },
          { value: 'CONDUCT', label: 'Misconduct' },
          { value: 'POLICY_VIOLATION', label: 'Policy Violation' },
          { value: 'INSUBORDINATION', label: 'Insubordination' },
          { value: 'SAFETY', label: 'Safety Violation' },
          { value: 'OTHER', label: 'Other' },
        ],
      },
      {
        key: 'incident_date',
        label: 'Incident Date',
        type: 'date',
        required: false,
        width: 'half',
        order: 2,
        section: 'Incident Information',
      },
      {
        key: 'incident_description',
        label: 'Incident Description',
        type: 'textarea',
        required: false,
        placeholder: 'Describe the incident in detail',
        maxLength: 1000,
        rows: 4,
        width: 'full',
        order: 3,
        section: 'Incident Information',
      },
      {
        key: 'improvement_expected',
        label: 'Expected Improvement',
        type: 'textarea',
        required: false,
        placeholder: 'Describe expected behavior or performance improvement',
        maxLength: 500,
        rows: 3,
        width: 'full',
        order: 4,
        section: 'Action Required',
      },
      {
        key: 'consequences',
        label: 'Consequences',
        type: 'textarea',
        required: false,
        placeholder: 'Consequences if behavior continues',
        maxLength: 500,
        rows: 3,
        width: 'full',
        order: 5,
        section: 'Action Required',
      },
    ],
  },
];

// =========================
// HELPER FUNCTIONS
// =========================

export function getVariablesForServiceType(
  serviceTypeCode: string,
): TemplateVariable[] {
  const specific = SERVICE_SPECIFIC_VARIABLES.find(
    (s) => s.serviceTypeCode === serviceTypeCode,
  );
  const specificLoopVars =
    specific?.variableGroups?.flatMap((g) => g.variables) || [];
  return [
    ...COMMON_VARIABLES,
    ...(specific?.variables || []),
    ...specificLoopVars,
  ];
}

export function getVariableGroupsForServiceType(
  serviceTypeCode: string,
): VariableGroup[] {
  const specific = SERVICE_SPECIFIC_VARIABLES.find(
    (s) => s.serviceTypeCode === serviceTypeCode,
  );
  return specific?.variableGroups || [];
}

export function getAllLoopGroups(): VariableGroup[] {
  return LOOP_VARIABLE_GROUPS;
}

export function getUserInputFieldsForServiceType(
  serviceTypeCode: string,
): UserInputField[] {
  const specific = SERVICE_SPECIFIC_VARIABLES.find(
    (s) => s.serviceTypeCode === serviceTypeCode,
  );
  return specific?.userInputFields || [];
}

export function serviceTypeRequiresUserInput(serviceTypeCode: string): boolean {
  const specific = SERVICE_SPECIFIC_VARIABLES.find(
    (s) => s.serviceTypeCode === serviceTypeCode,
  );
  return (
    specific?.userInputFields !== undefined &&
    specific.userInputFields.length > 0
  );
}

export function getAllVariableKeys(): string[] {
  const loopVarKeys = LOOP_VARIABLE_GROUPS.flatMap((g) =>
    g.variables.map((v) => v.key),
  );
  const allVars = [
    ...COMMON_VARIABLES,
    ...SERVICE_SPECIFIC_VARIABLES.flatMap((s) => s.variables),
    ...SERVICE_SPECIFIC_VARIABLES.flatMap(
      (s) => s.variableGroups?.flatMap((g) => g.variables) || [],
    ),
  ];
  return [...new Set([...allVars.map((v) => v.key), ...loopVarKeys])];
}

export function getAllUserInputKeys(): string[] {
  const allFields = SERVICE_SPECIFIC_VARIABLES.flatMap(
    (s) => s.userInputFields || [],
  );
  return [...new Set(allFields.map((f) => f.key))];
}

export function getVariablesBySource(
  serviceTypeCode: string,
  source: TemplateVariable['source'],
): TemplateVariable[] {
  const allVars = getVariablesForServiceType(serviceTypeCode);
  return allVars.filter((v) => v.source === source);
}

export function getRequiredVariables(
  serviceTypeCode: string,
): TemplateVariable[] {
  const allVars = getVariablesForServiceType(serviceTypeCode);
  return allVars.filter((v) => v.required);
}
