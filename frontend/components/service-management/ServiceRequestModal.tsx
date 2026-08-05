// components/service-management/ServiceRequestModal.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Loader2,
  AlertTriangle,
  Send,
  Info,
  Edit3,
  AlertCircle,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import type { ServiceType } from '@/services/service-types.service';
import type {
  CanRequestResponse,
  CreateServiceRequestDto,
} from '@/services/service-requests.service';
import {
  getUserInputFieldsByServiceType,
  type UserInputField,
  type UserInputFieldsResponse,
} from '@/services/document-templates.service';

interface ServiceRequestModalProps {
  open: boolean;
  service: ServiceType | null;
  canRequestInfo: CanRequestResponse | null;
  onClose: () => void;
  onSubmit: (data: CreateServiceRequestDto) => Promise<void>;
}

// =====================
// Helper: get unique sections preserving order
// =====================
function getSections(fields: UserInputField[]): string[] {
  const sections = fields
    .map((f) => f.section || '')
    .filter((s, i, arr) => arr.indexOf(s) === i);
  return sections;
}

export default function ServiceRequestModal({
  open,
  service,
  canRequestInfo,
  onClose,
  onSubmit,
}: ServiceRequestModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState<string | null>(null);

  // User input fields state
  const [userInputFields, setUserInputFields] = useState<UserInputField[]>([]);
  const [requiresUserInput, setRequiresUserInput] = useState(false);
  const [loadingFields, setLoadingFields] = useState(false);
  const [userInputData, setUserInputData] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Reset form and fetch user input fields when modal opens
  useEffect(() => {
    if (open && service) {
      setPurpose('');
      setError(null);
      setIsSubmitting(false);
      setUserInputData({});
      setFieldErrors({});
      setUserInputFields([]);
      setRequiresUserInput(false);
      fetchUserInputFields(service.id);
    }
  }, [open, service]);

  const fetchUserInputFields = async (serviceTypeId: string) => {
    setLoadingFields(true);
    try {
      const response: UserInputFieldsResponse =
        await getUserInputFieldsByServiceType(serviceTypeId);
      setRequiresUserInput(response.requiresUserInput);
      setUserInputFields(response.fields || []);

      // Initialize data with default values or empty strings for each field
      const initialData: Record<string, string> = {};
      (response.fields || []).forEach((f) => {
        if (f.defaultValue !== undefined && f.defaultValue !== null && f.defaultValue !== '') {
          initialData[f.key] = String(f.defaultValue);
        } else {
          initialData[f.key] = '';
        }
      });
      setUserInputData(initialData);
    } catch (err) {
      console.error('[ServiceRequestModal] Failed to fetch user input fields:', err);
      // Don't block the modal — just proceed without user input fields
      setRequiresUserInput(false);
      setUserInputFields([]);
    } finally {
      setLoadingFields(false);
    }
  };

  // Don't render if not open or missing required data
  if (!open || !service || !canRequestInfo) {
    return null;
  }

  // ──────────── Prepare visible fields sorted by order ────────────
  const visibleFields = [...userInputFields]
    .filter((f) => !f.hidden)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const sections = getSections(visibleFields);
  const hasSections = sections.some((s) => s !== '');

  // ──────────── Width map ────────────
  const widthMap: Record<string, string> = {
    full: '100%',
    half: 'calc(50% - 8px)',
    third: 'calc(33.333% - 11px)',
  };

  // ──────────── Field change handler ────────────
  const handleFieldChange = (key: string, value: string) => {
    setUserInputData((prev) => ({ ...prev, [key]: value }));
    // Clear error for this field on change
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  // ──────────── Validation ────────────
  const validateFields = (): boolean => {
    const errors: Record<string, string> = {};

    if (requiresUserInput && userInputFields.length > 0) {
      // Validate all fields including hidden ones if they're required
      for (const field of userInputFields) {
        // Skip disabled fields
        if (field.disabled) continue;

        const value = (userInputData[field.key] || '').trim();

        // Required check
        if (field.required && !value) {
          errors[field.key] = `${field.label} is required`;
          continue;
        }

        // Skip further validation if empty and not required
        if (!value) continue;

        // Type-specific validation
        if (field.type === 'email') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            errors[field.key] = 'Please enter a valid email address';
          }
        }

        if (field.type === 'phone') {
          if (!/^[+]?[\d\s()-]{7,20}$/.test(value)) {
            errors[field.key] = 'Please enter a valid phone number';
          }
        }

        if (field.type === 'number') {
          const num = Number(value);
          if (isNaN(num)) {
            errors[field.key] = 'Must be a valid number';
          } else {
            if (
              field.validation?.min !== undefined &&
              num < field.validation.min
            ) {
              errors[field.key] = `Minimum value is ${field.validation.min}`;
            }
            if (
              field.validation?.max !== undefined &&
              num > field.validation.max
            ) {
              errors[field.key] = `Maximum value is ${field.validation.max}`;
            }
          }
        }

        // String length validations
        if (field.validation?.minLength && value.length < field.validation.minLength) {
          errors[field.key] = `Minimum ${field.validation.minLength} characters required`;
        }
        if (
          (field.validation?.maxLength || field.maxLength) &&
          value.length > (field.validation?.maxLength || field.maxLength || 9999)
        ) {
          errors[field.key] = `Maximum ${field.validation?.maxLength || field.maxLength} characters allowed`;
        }

        // Pattern validation
        if (field.validation?.pattern) {
          try {
            const regex = new RegExp(field.validation.pattern);
            if (!regex.test(value)) {
              errors[field.key] = `${field.label} format is invalid`;
            }
          } catch {
            // Ignore invalid regex patterns
          }
        }
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ──────────── Submit ────────────
  const handleSubmit = async () => {
    if (!canRequestInfo.canRequest) return;
    if (!validateFields()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      // Build the payload
      const payload: CreateServiceRequestDto = {
        service_type_id: service.id,
        purpose: purpose.trim() || undefined,
      };

      // Attach user_provided_data if there are user input fields with values
      if (requiresUserInput && userInputFields.length > 0) {
        const filledData: Record<string, string> = {};
        let hasData = false;

        for (const field of userInputFields) {
          const value = (userInputData[field.key] || '').trim();
          if (value) {
            filledData[field.key] = value;
            hasData = true;
          }
        }

        if (hasData) {
          (payload as any).user_provided_data = filledData;
        }
      }

      await onSubmit(payload);
      // Parent will close modal on success
    } catch (err: any) {
      console.error('[ServiceRequestModal] Submit error:', err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to create request. Please try again.',
      );
      setIsSubmitting(false);
    }
  };

  // ──────────── Render individual field ────────────
  const renderField = (field: UserInputField) => {
    const hasError = !!fieldErrors[field.key];
    const isDisabled = field.disabled || false;
    const value = userInputData[field.key] || '';
    const fieldWidth = widthMap[field.width || 'full'] || '100%';

    const baseInputStyle: React.CSSProperties = {
      width: '100%',
      border: `1px solid ${hasError ? '#dc2626' : '#d1d5db'}`,
      borderRadius: '8px',
      padding: '10px 12px',
      fontSize: '13px',
      fontWeight: '500',
      color: isDisabled ? '#9ca3af' : '#1f2937',
      outline: 'none',
      backgroundColor: isDisabled ? '#f3f4f6' : '#ffffff',
      boxSizing: 'border-box',
      transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
      fontFamily: 'inherit',
      cursor: isDisabled ? 'not-allowed' : undefined,
    };

    const focusStyle = hasError
      ? '0 0 0 3px rgba(220, 38, 38, 0.1)'
      : '0 0 0 3px rgba(59, 130, 246, 0.1)';

    const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      if (!isDisabled) {
        e.currentTarget.style.boxShadow = focusStyle;
        e.currentTarget.style.borderColor = hasError ? '#dc2626' : '#3b82f6';
      }
    };

    const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      e.currentTarget.style.boxShadow = 'none';
      e.currentTarget.style.borderColor = hasError ? '#dc2626' : '#d1d5db';
    };

    let inputElement: React.ReactNode;

    switch (field.type) {
      case 'textarea':
        inputElement = (
          <textarea
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
            rows={field.rows || 3}
            maxLength={field.maxLength || field.validation?.maxLength}
            disabled={isSubmitting || isDisabled}
            style={{ ...baseInputStyle, resize: 'vertical', minHeight: '80px' }}
            onFocus={onFocus as any}
            onBlur={onBlur as any}
          />
        );
        break;

      case 'select':
        inputElement = (
          <select
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            disabled={isSubmitting || isDisabled}
            style={{
              ...baseInputStyle,
              appearance: 'none',
              backgroundImage:
                'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 12 12\'%3E%3Cpath d=\'M3 4.5L6 7.5L9 4.5\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'1.5\' stroke-linecap=\'round\'/%3E%3C/svg%3E")',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 12px center',
              paddingRight: '36px',
            }}
            onFocus={onFocus as any}
            onBlur={onBlur as any}
          >
            <option value="">— Select {field.label} —</option>
            {(field.options || []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
        break;

      case 'date':
        inputElement = (
          <input
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            disabled={isSubmitting || isDisabled}
            style={baseInputStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        );
        break;

      case 'number':
        inputElement = (
          <input
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
            min={field.validation?.min}
            max={field.validation?.max}
            disabled={isSubmitting || isDisabled}
            style={baseInputStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        );
        break;

      case 'email':
        inputElement = (
          <input
            type="email"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || 'Enter email address'}
            disabled={isSubmitting || isDisabled}
            style={baseInputStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        );
        break;

      case 'phone':
        inputElement = (
          <input
            type="tel"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || 'Enter phone number'}
            disabled={isSubmitting || isDisabled}
            style={baseInputStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        );
        break;

      default: // text
        inputElement = (
          <input
            type="text"
            value={value}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
            maxLength={field.maxLength || field.validation?.maxLength}
            disabled={isSubmitting || isDisabled}
            style={baseInputStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        );
        break;
    }

    return (
      <div
        key={field.key}
        style={{
          width: fieldWidth,
          minWidth: 0,
        }}
      >
        <label
          style={{
            ...labelStyle,
            color: hasError ? '#dc2626' : '#5b21b6',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {field.label}
          {field.required && (
            <span
              style={{
                color: '#dc2626',
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              *
            </span>
          )}
        </label>

        {inputElement}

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

        {/* Error message */}
        {hasError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              marginTop: '5px',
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
              {fieldErrors[field.key]}
            </p>
          </div>
        )}

        {/* Character count for text/textarea */}
        {(field.maxLength || field.validation?.maxLength) &&
          (field.type === 'text' || field.type === 'textarea') && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: '10px',
                color: '#94a3b8',
                textAlign: 'right',
              }}
            >
              {(userInputData[field.key] || '').length}/
              {field.maxLength || field.validation?.maxLength}
            </p>
          )}
      </div>
    );
  };

  // ──────────── Render a section with its fields ────────────
  const renderSection = (sectionName: string, sectionFields: UserInputField[]) => (
    <div key={sectionName || '__default'} style={{ marginBottom: '18px' }}>
      {sectionName && (
        <div
          style={{
            marginBottom: '12px',
            paddingBottom: '6px',
            borderBottom: '2px solid #ddd6fe',
          }}
        >
          <h5
            style={{
              margin: 0,
              fontSize: '13px',
              fontWeight: '700',
              color: '#5b21b6',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
            }}
          >
            {sectionName}
          </h5>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        {sectionFields.map(renderField)}
      </div>
    </div>
  );

  // ──────────── Counts ────────────
  const requiredFieldCount = userInputFields.filter((f) => f.required && !f.disabled).length;
  const filledRequiredCount = userInputFields.filter(
    (f) => f.required && !f.disabled && (userInputData[f.key] || '').trim() !== '',
  ).length;
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  // ──────────── Styles ────────────
  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    marginBottom: '6px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          width: requiresUserInput && userInputFields.length > 0 ? '680px' : '500px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
        }}
      >
        {/* ─── Header ─── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px 24px',
            borderBottom: '1px solid #e2e8f0',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <FileText size={22} style={{ color: '#1d4ed8' }} />
            </div>
            <div>
              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#0a0f1a',
                  margin: 0,
                }}
              >
                Request Service
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                {service.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.5 : 1,
            }}
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* ─── Scrollable Body ─── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {/* Service Info Card */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '20px',
              border: '1px solid #e2e8f0',
            }}
          >
            <h4
              style={{
                margin: '0 0 6px 0',
                fontSize: '15px',
                fontWeight: '700',
                color: '#0f172a',
              }}
            >
              {service.name}
            </h4>
            {service.description && (
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: '#64748b',
                  lineHeight: 1.5,
                }}
              >
                {service.description}
              </p>
            )}
          </div>

          {/* ─── Cannot Request Warning ─── */}
          {!canRequestInfo.canRequest ? (
            <div
              style={{
                backgroundColor: '#fef2f2',
                borderRadius: '10px',
                padding: '16px',
                marginBottom: '20px',
                border: '1px solid #fecaca',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <AlertTriangle
                size={20}
                style={{ color: '#dc2626', flexShrink: 0, marginTop: '2px' }}
              />
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#991b1b',
                  }}
                >
                  Cannot Request This Service
                </p>
                <p
                  style={{
                    margin: '4px 0 0 0',
                    fontSize: '13px',
                    color: '#b91c1c',
                  }}
                >
                  {canRequestInfo.reason}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* How it works */}
              <div
                style={{
                  backgroundColor: '#eff6ff',
                  borderRadius: '10px',
                  padding: '16px',
                  marginBottom: '20px',
                  border: '1px solid #bfdbfe',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                  }}
                >
                  <Info size={16} style={{ color: '#1d4ed8' }} />
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      fontWeight: '700',
                      color: '#1d4ed8',
                    }}
                  >
                    How it works
                  </p>
                </div>
                <ul
                  style={{
                    margin: 0,
                    padding: '0 0 0 20px',
                    fontSize: '12px',
                    color: '#1e40af',
                    lineHeight: 1.6,
                  }}
                >
                  {canRequestInfo.serviceType?.auto_generate ? (
                    <li>
                      Your document will be generated automatically after
                      approval
                    </li>
                  ) : (
                    <li>Your request will be reviewed by HR</li>
                  )}
                  {canRequestInfo.serviceType?.requires_approval && (
                    <li>Approval is required before issuance</li>
                  )}
                  {requiresUserInput && userInputFields.length > 0 && (
                    <li>
                      Additional information is needed — please fill in the
                      fields below
                    </li>
                  )}
                  <li>You will be notified once your request is processed</li>
                </ul>
              </div>

              {/* Purpose Input */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Purpose (Optional)</label>
                <textarea
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Why do you need this document? e.g., Bank loan application, Visa application..."
                  rows={3}
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#1f2937',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    transition: 'border-color 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#3b82f6';
                    e.currentTarget.style.boxShadow =
                      '0 0 0 3px rgba(59, 130, 246, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#d1d5db';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
                <p
                  style={{
                    margin: '6px 0 0 0',
                    fontSize: '11px',
                    color: '#94a3b8',
                  }}
                >
                  This helps HR understand the context of your request
                </p>
              </div>

              {/* ─── User Input Fields Section ─── */}
              {loadingFields ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    padding: '32px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <Loader2
                    size={20}
                    style={{
                      color: '#3b82f6',
                      animation: 'spin 1s linear infinite',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '13px',
                      color: '#64748b',
                      fontWeight: '500',
                    }}
                  >
                    Loading required fields...
                  </span>
                </div>
              ) : requiresUserInput && visibleFields.length > 0 ? (
                <div
                  style={{
                    backgroundColor: '#f5f3ff',
                    border: '1px solid #c4b5fd',
                    borderRadius: '12px',
                    overflow: 'hidden',
                  }}
                >
                  {/* Section header */}
                  <div
                    style={{
                      padding: '14px 18px',
                      backgroundColor: '#ede9fe',
                      borderBottom: '1px solid #c4b5fd',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <Edit3 size={16} style={{ color: '#7c3aed' }} />
                      <h4
                        style={{
                          margin: 0,
                          fontSize: '14px',
                          fontWeight: '800',
                          color: '#5b21b6',
                        }}
                      >
                        Additional Information Required
                      </h4>
                    </div>
                    {requiredFieldCount > 0 && (
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color:
                            filledRequiredCount === requiredFieldCount
                              ? '#059669'
                              : '#7c3aed',
                          backgroundColor:
                            filledRequiredCount === requiredFieldCount
                              ? '#d1fae5'
                              : '#ede9fe',
                          padding: '3px 8px',
                          borderRadius: '6px',
                        }}
                      >
                        {filledRequiredCount === requiredFieldCount ? (
                          <CheckCircle size={11} />
                        ) : null}
                        {filledRequiredCount}/{requiredFieldCount} required
                      </span>
                    )}
                  </div>

                  {/* Section body — renders using designed layout */}
                  <div style={{ padding: '18px' }}>
                    <p
                      style={{
                        margin: '0 0 16px 0',
                        fontSize: '12px',
                        color: '#6d28d9',
                        lineHeight: 1.5,
                      }}
                    >
                      This document requires extra details from you. Please fill
                      in the fields below — they will appear in your generated
                      document.
                    </p>

                    {/* Render by sections if sections exist, otherwise flat */}
                    {hasSections ? (
                      sections.map((sec) => {
                        const sectionFields = visibleFields.filter(
                          (f) => (f.section || '') === sec,
                        );
                        if (sectionFields.length === 0) return null;
                        return renderSection(sec, sectionFields);
                      })
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                        {visibleFields.map(renderField)}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Approval notice */}
              {canRequestInfo.serviceType?.requires_approval && (
                <div
                  style={{
                    marginTop: '16px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: '8px',
                    padding: '12px 14px',
                    display: 'flex',
                    gap: '8px',
                  }}
                >
                  <Info
                    size={14}
                    style={{
                      color: '#d97706',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  />
                  <p style={{ margin: 0, fontSize: '12px', color: '#92400e' }}>
                    This request requires <strong>HR approval</strong> before the
                    document is generated.
                  </p>
                </div>
              )}
            </>
          )}

          {/* General Error Message */}
          {error && (
            <div
              style={{
                backgroundColor: '#fef2f2',
                borderRadius: '8px',
                padding: '12px',
                marginTop: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                border: '1px solid #fecaca',
              }}
            >
              <AlertTriangle
                size={16}
                style={{ color: '#dc2626', flexShrink: 0 }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#991b1b',
                }}
              >
                {error}
              </p>
            </div>
          )}

          {/* Validation summary when there are field errors */}
          {hasFieldErrors && (
            <div
              style={{
                backgroundColor: '#fef2f2',
                borderRadius: '8px',
                padding: '10px 12px',
                marginTop: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                border: '1px solid #fecaca',
              }}
            >
              <AlertCircle
                size={14}
                style={{ color: '#dc2626', flexShrink: 0 }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#991b1b',
                  fontWeight: '500',
                }}
              >
                Please fix {Object.keys(fieldErrors).length} field
                {Object.keys(fieldErrors).length > 1 ? 's' : ''} above before
                submitting.
              </p>
            </div>
          )}
        </div>

        {/* ─── Footer ─── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            flexShrink: 0,
            backgroundColor: '#f8fafc',
          }}
        >
          <div>
            {requiresUserInput &&
              visibleFields.length > 0 &&
              requiredFieldCount > 0 && (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '11px',
                    color:
                      filledRequiredCount === requiredFieldCount
                        ? '#059669'
                        : '#7c3aed',
                    fontWeight: '600',
                  }}
                >
                  {filledRequiredCount === requiredFieldCount ? (
                    <CheckCircle size={12} />
                  ) : (
                    <Edit3 size={12} />
                  )}
                  {filledRequiredCount === requiredFieldCount
                    ? 'All required fields filled'
                    : `${filledRequiredCount}/${requiredFieldCount} required fields filled`}
                </span>
              )}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '13px',
                fontWeight: '700',
                border: '1px solid #cbd5e1',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.5 : 1,
              }}
            >
              Cancel
            </button>
            {canRequestInfo.canRequest && (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || loadingFields}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor:
                    isSubmitting || loadingFields ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor:
                    isSubmitting || loadingFields ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  minWidth: '150px',
                  justifyContent: 'center',
                }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      size={14}
                      style={{ animation: 'spin 1s linear infinite' }}
                    />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    Submit Request
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}