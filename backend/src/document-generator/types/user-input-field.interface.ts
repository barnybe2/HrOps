// document-generator/types/user-input-field.interface.ts
export interface UserInputField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email' | 'select' | 'textarea';
  required: boolean;
  placeholder?: string;
  description?: string;
  defaultValue?: string | number;
  options?: Array<{ value: string; label: string }>; // For select type
  validation?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
  };
}

export interface TemplateAnalysisResult {
  allVariables: string[];
  knownVariables: string[];
  unknownVariables: string[];
  suggestedUserInputFields: UserInputField[];
}
