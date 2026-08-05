// components/DynamicUserInputForm.tsx

'use client';

import { AlertCircle, Info, HelpCircle } from 'lucide-react';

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

interface DynamicUserInputFormProps {
  fields: UserInputField[];
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
  errors: Record<string, string>;
}

function getSections(fields: UserInputField[]): string[] {
  const sections = fields
    .map((f) => f.section || '')
    .filter((s, i, arr) => arr.indexOf(s) === i);
  return sections;
}

export default function DynamicUserInputForm({
  fields,
  values,
  onChange,
  errors,
}: DynamicUserInputFormProps) {
  const handleFieldChange = (key: string, value: any) => {
    onChange({ ...values, [key]: value });
  };

  if (!fields || fields.length === 0) return null;

  // Sort by order, filter out hidden
  const visibleFields = [...fields]
    .filter((f) => !f.hidden)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const sections = getSections(visibleFields);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000000',
    outline: 'none',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box',
  };

  const inputErrorStyle: React.CSSProperties = {
    ...inputStyle,
    borderColor: '#dc2626',
    backgroundColor: '#fef2f2',
  };

  const inputDisabledStyle: React.CSSProperties = {
    ...inputStyle,
    backgroundColor: '#f3f4f6',
    color: '#9ca3af',
    cursor: 'not-allowed',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  const widthMap: Record<string, string> = {
    full: '100%',
    half: 'calc(50% - 8px)',
    third: 'calc(33.333% - 11px)',
  };

  const renderField = (field: UserInputField) => {
    const hasError = !!errors[field.key];
    const isDisabled = field.disabled || false;
    const currentStyle = isDisabled
      ? inputDisabledStyle
      : hasError
        ? inputErrorStyle
        : inputStyle;
    const w = widthMap[field.width || 'full'] || '100%';
    const currentValue = values[field.key] ?? field.defaultValue ?? '';

    return (
      <div key={field.key} style={{ width: w, minWidth: 0 }}>
        <label style={labelStyle}>
          {field.label}
          {field.required && (
            <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>
          )}
        </label>

        {/* Text Input */}
        {field.type === 'text' && (
          <input
            type="text"
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            maxLength={field.maxLength}
            disabled={isDisabled}
            style={currentStyle}
          />
        )}

        {/* Email Input */}
        {field.type === 'email' && (
          <input
            type="email"
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || 'email@example.com'}
            disabled={isDisabled}
            style={currentStyle}
          />
        )}

        {/* Phone Input */}
        {field.type === 'phone' && (
          <input
            type="tel"
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || '+251-xxx-xxx-xxxx'}
            disabled={isDisabled}
            style={currentStyle}
          />
        )}

        {/* Number Input */}
        {field.type === 'number' && (
          <input
            type="number"
            value={currentValue}
            onChange={(e) =>
              handleFieldChange(
                field.key,
                e.target.value ? Number(e.target.value) : '',
              )
            }
            placeholder={field.placeholder || '0'}
            min={field.validation?.min}
            max={field.validation?.max}
            disabled={isDisabled}
            style={currentStyle}
          />
        )}

        {/* Date Input */}
        {field.type === 'date' && (
          <input
            type="date"
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            disabled={isDisabled}
            style={currentStyle}
          />
        )}

        {/* Textarea */}
        {field.type === 'textarea' && (
          <textarea
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            maxLength={field.maxLength}
            rows={field.rows || 3}
            disabled={isDisabled}
            style={{ ...currentStyle, resize: 'vertical' }}
          />
        )}

        {/* Select */}
        {field.type === 'select' && (
          <select
            value={currentValue}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            disabled={isDisabled}
            style={currentStyle}
          >
            <option value="">
              {field.placeholder || `Select ${field.label.toLowerCase()}...`}
            </option>
            {field.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {/* Help Text */}
        {field.helpText && (
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '11px',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <HelpCircle size={10} /> {field.helpText}
          </p>
        )}

        {/* Max Length Indicator */}
        {field.maxLength &&
          (field.type === 'text' || field.type === 'textarea') && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: '10px',
                color: '#94a3b8',
                textAlign: 'right',
              }}
            >
              {(currentValue || '').toString().length} / {field.maxLength}
            </p>
          )}

        {/* Error Message */}
        {hasError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              marginTop: '6px',
            }}
          >
            <AlertCircle
              size={12}
              style={{ color: '#dc2626', flexShrink: 0 }}
            />
            <p
              style={{
                margin: 0,
                fontSize: '11px',
                color: '#dc2626',
                fontWeight: '500',
              }}
            >
              {errors[field.key]}
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderSection = (
    sectionName: string,
    sectionFields: UserInputField[],
  ) => (
    <div key={sectionName || '__default'} style={{ marginBottom: '20px' }}>
      {sectionName && (
        <div
          style={{
            marginBottom: '14px',
            paddingBottom: '8px',
            borderBottom: '2px solid #e2e8f0',
          }}
        >
          <h4
            style={{
              margin: 0,
              fontSize: '14px',
              fontWeight: '700',
              color: '#0f172a',
            }}
          >
            {sectionName}
          </h4>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        {sectionFields.map(renderField)}
      </div>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div
        style={{
          backgroundColor: '#eff6ff',
          borderRadius: '10px',
          padding: '14px 16px',
          marginBottom: '20px',
          border: '1px solid #bfdbfe',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px',
        }}
      >
        <Info
          size={18}
          style={{ color: '#1d4ed8', flexShrink: 0, marginTop: '1px' }}
        />
        <div>
          <p
            style={{
              margin: 0,
              fontSize: '13px',
              fontWeight: '700',
              color: '#1d4ed8',
            }}
          >
            Additional Information Required
          </p>
          <p
            style={{
              margin: '4px 0 0 0',
              fontSize: '12px',
              color: '#1e40af',
            }}
          >
            This document type requires you to provide the following details.
            Fields marked with * are mandatory.
          </p>
        </div>
      </div>

      {/* Render by sections */}
      {sections.map((sec) => {
        const sectionFields = visibleFields.filter(
          (f) => (f.section || '') === sec,
        );
        return renderSection(sec, sectionFields);
      })}
    </div>
  );
}