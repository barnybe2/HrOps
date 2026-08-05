// hooks/useFormValidation.ts
import { useState, useCallback } from 'react';

type ValidationRule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  min?: number;
  max?: number;
  custom?: (value: any) => string | null;
};

type ValidationSchema = Record<string, ValidationRule>;

type ValidationErrors = Record<string, string>;

export function useFormValidation<T extends Record<string, any>>(schema: ValidationSchema) {
  const [errors, setErrors] = useState<ValidationErrors>({});

  const validateField = useCallback((name: keyof T, value: any): string | null => {
    const rules = schema[name as string];
    if (!rules) return null;

    if (rules.required && (!value || (typeof value === 'string' && value.trim() === ''))) {
      return 'This field is required';
    }

    if (value && rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
      return `Must be at least ${rules.minLength} characters`;
    }

    if (value && rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
      return `Must be no more than ${rules.maxLength} characters`;
    }

    if (value && rules.pattern && !rules.pattern.test(value)) {
      return 'Invalid format';
    }

    if (value !== undefined && value !== null && rules.min !== undefined && Number(value) < rules.min) {
      return `Must be at least ${rules.min}`;
    }

    if (value !== undefined && value !== null && rules.max !== undefined && Number(value) > rules.max) {
      return `Must be no more than ${rules.max}`;
    }

    if (rules.custom) {
      return rules.custom(value);
    }

    return null;
  }, [schema]);

  const validateForm = useCallback((data: T): boolean => {
    const newErrors: ValidationErrors = {};
    let isValid = true;

    Object.keys(schema).forEach((key) => {
      const error = validateField(key as keyof T, data[key]);
      if (error) {
        newErrors[key] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  }, [schema, validateField]);

  const validateSingleField = useCallback((name: keyof T, value: any) => {
    const error = validateField(name, value);
    setErrors(prev => ({
      ...prev,
      [name]: error || '',
    }));
    return !error;
  }, [validateField]);

  const clearError = useCallback((name: keyof T) => {
    setErrors(prev => ({
      ...prev,
      [name]: '',
    }));
  }, []);

  const clearAllErrors = useCallback(() => {
    setErrors({});
  }, []);

  return {
    errors,
    validateForm,
    validateField: validateSingleField,
    clearError,
    clearAllErrors,
  };
}