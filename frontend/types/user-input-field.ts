// types/user-input-field.ts

export interface UserInputFieldDef {
  // === EXISTING (unchanged) ===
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

  // === NEW: Form Designer Properties ===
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