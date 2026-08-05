// components/FormDesignerDrawer.tsx

'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import {
  X,
  Eye,
  Pencil,
  GripVertical,
  Trash2,
  Plus,
  ChevronDown,
  ChevronRight,
  Save,
  Undo2,
  Columns2,
  Columns3,
  Square,
  Type,
  AlignLeft,
  Calendar,
  Hash,
  List,
  Mail,
  Phone,
  HelpCircle,
  Sparkles,
  LayoutGrid,
  MoveUp,
  MoveDown,
  Copy,
  Settings2,
  EyeOff,
  Lock,
  Layers,
} from 'lucide-react';

// =====================
// Types
// =====================
export interface UserInputFieldDef {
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

interface FormDesignerDrawerProps {
  open: boolean;
  fields: UserInputFieldDef[];
  onSave: (fields: UserInputFieldDef[]) => void;
  onClose: () => void;
}

// =====================
// Field type config
// =====================
const FIELD_TYPE_CONFIG: Record<
  UserInputFieldDef['type'],
  { label: string; icon: React.ReactNode; color: string; bg: string }
> = {
  text: { label: 'Text', icon: <Type size={12} />, color: '#1d4ed8', bg: '#dbeafe' },
  textarea: { label: 'Textarea', icon: <AlignLeft size={12} />, color: '#7c3aed', bg: '#ede9fe' },
  date: { label: 'Date', icon: <Calendar size={12} />, color: '#059669', bg: '#dcfce7' },
  number: { label: 'Number', icon: <Hash size={12} />, color: '#d97706', bg: '#fef3c7' },
  select: { label: 'Dropdown', icon: <List size={12} />, color: '#dc2626', bg: '#fee2e2' },
  email: { label: 'Email', icon: <Mail size={12} />, color: '#0891b2', bg: '#cffafe' },
  phone: { label: 'Phone', icon: <Phone size={12} />, color: '#4338ca', bg: '#e0e7ff' },
};

const WIDTH_OPTIONS: { value: UserInputFieldDef['width']; label: string; icon: React.ReactNode }[] = [
  { value: 'full', label: 'Full Width', icon: <Square size={14} /> },
  { value: 'half', label: 'Half Width', icon: <Columns2 size={14} /> },
  { value: 'third', label: 'One Third', icon: <Columns3 size={14} /> },
];

// =====================
// Generate unique ID
// =====================
function generateId(): string {
  return `field_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// =====================
// Normalize fields — give them IDs and order if missing
// =====================
function normalizeFields(fields: UserInputFieldDef[]): UserInputFieldDef[] {
  return fields.map((f, i) => ({
    ...f,
    id: f.id || generateId(),
    order: f.order ?? i,
    width: f.width || 'full',
  }));
}

// =====================
// Section helpers
// =====================
function getSections(fields: UserInputFieldDef[]): string[] {
  const sections = fields
    .map((f) => f.section || '')
    .filter((s, i, arr) => arr.indexOf(s) === i);
  return sections;
}

// =====================
// PREVIEW RENDERER
// =====================
function FormPreview({ fields }: { fields: UserInputFieldDef[] }) {
  const sorted = [...fields]
    .filter((f) => !f.hidden)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const sections = getSections(sorted);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#9ca3af',
    outline: 'none',
    backgroundColor: '#f9fafb',
    boxSizing: 'border-box',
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

  const renderField = (field: UserInputFieldDef) => {
    const widthMap = { full: '100%', half: 'calc(50% - 8px)', third: 'calc(33.333% - 11px)' };
    const w = widthMap[field.width || 'full'];

    return (
      <div key={field.id || field.key} style={{ width: w, minWidth: 0 }}>
        <label style={labelStyle}>
          {field.label}
          {field.required && <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>}
        </label>

        {field.type === 'textarea' ? (
          <textarea
            disabled
            placeholder={field.placeholder || ''}
            rows={field.rows || 3}
            style={{ ...inputStyle, resize: 'none' }}
          />
        ) : field.type === 'select' ? (
          <select disabled style={inputStyle}>
            <option>{field.placeholder || `Select ${field.label.toLowerCase()}...`}</option>
            {field.options?.map((opt) => (
              <option key={opt.value}>{opt.label}</option>
            ))}
          </select>
        ) : (
          <input
            disabled
            type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : 'text'}
            placeholder={field.placeholder || ''}
            style={inputStyle}
          />
        )}

        {field.helpText && (
          <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <HelpCircle size={10} /> {field.helpText}
          </p>
        )}

        {field.maxLength && (field.type === 'text' || field.type === 'textarea') && (
          <p style={{ margin: '4px 0 0 0', fontSize: '10px', color: '#94a3b8', textAlign: 'right' }}>
            0 / {field.maxLength}
          </p>
        )}
      </div>
    );
  };

  const renderSection = (sectionName: string, sectionFields: UserInputFieldDef[]) => (
    <div key={sectionName || '__default'} style={{ marginBottom: '20px' }}>
      {sectionName && (
        <div style={{ marginBottom: '14px', paddingBottom: '8px', borderBottom: '2px solid #e2e8f0' }}>
          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
            {sectionName}
          </h4>
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        {sectionFields.map(renderField)}
      </div>
    </div>
  );

  if (sorted.length === 0) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center' }}>
        <LayoutGrid size={32} style={{ color: '#cbd5e1', margin: '0 auto 12px' }} />
        <p style={{ margin: 0, fontSize: '14px', color: '#94a3b8', fontWeight: '600' }}>
          No fields to preview
        </p>
        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#cbd5e1' }}>
          Add fields and configure their layout to see a preview here
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Info header like DynamicUserInputForm */}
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
        <HelpCircle size={18} style={{ color: '#1d4ed8', flexShrink: 0, marginTop: '1px' }} />
        <div>
          <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#1d4ed8' }}>
            Additional Information Required
          </p>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#1e40af' }}>
            This document type requires you to provide the following details. Fields marked with * are mandatory.
          </p>
        </div>
      </div>

      {sections.map((sec) => {
        const sectionFields = sorted.filter((f) => (f.section || '') === sec);
        return renderSection(sec, sectionFields);
      })}
    </div>
  );
}

// =====================
// FIELD CONFIG PANEL
// =====================
function FieldConfigPanel({
  field,
  onChange,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  allSections,
}: {
  field: UserInputFieldDef;
  onChange: (patch: Partial<UserInputFieldDef>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
  allSections: string[];
}) {
  const [expanded, setExpanded] = useState(false);
  const [showOptions, setShowOptions] = useState(field.type === 'select');
  const typeCfg = FIELD_TYPE_CONFIG[field.type];

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    padding: '7px 10px',
    fontSize: '12px',
    color: '#1f2937',
    outline: 'none',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box',
  };

  const miniLabelStyle: React.CSSProperties = {
    fontSize: '10px',
    fontWeight: '700',
    color: '#475569',
    display: 'block',
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
  };

  const smallBtnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '26px',
    height: '26px',
    borderRadius: '5px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        border: `1px solid ${expanded ? '#a5b4fc' : '#e2e8f0'}`,
        borderRadius: '10px',
        backgroundColor: expanded ? '#faf5ff' : '#ffffff',
        overflow: 'hidden',
        transition: 'all 0.2s ease',
      }}
    >
      {/* Header row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 12px',
          cursor: 'pointer',
          backgroundColor: expanded ? '#f5f3ff' : 'transparent',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <GripVertical size={14} style={{ color: '#94a3b8', cursor: 'grab', flexShrink: 0 }} />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '24px',
            height: '24px',
            borderRadius: '5px',
            backgroundColor: typeCfg.bg,
            flexShrink: 0,
          }}
        >
          {typeCfg.icon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {field.label}
            </span>
            {field.required && (
              <span style={{ fontSize: '9px', fontWeight: '700', color: '#dc2626', backgroundColor: '#fee2e2', padding: '1px 5px', borderRadius: '3px' }}>
                Required
              </span>
            )}
            {field.hidden && (
              <span style={{ fontSize: '9px', fontWeight: '700', color: '#6b7280', backgroundColor: '#f3f4f6', padding: '1px 5px', borderRadius: '3px' }}>
                Hidden
              </span>
            )}
          </div>
          <code style={{ fontSize: '10px', color: '#6366f1' }}>{`{{${field.key}}}`}</code>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
          <span
            style={{
              fontSize: '9px',
              fontWeight: '700',
              color: '#475569',
              backgroundColor: '#f1f5f9',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
          >
            {field.width || 'full'}
          </span>
          {expanded ? <ChevronDown size={14} style={{ color: '#94a3b8' }} /> : <ChevronRight size={14} style={{ color: '#94a3b8' }} />}
        </div>
      </div>

      {/* Expanded config */}
      {expanded && (
        <div style={{ padding: '0 12px 14px 12px' }}>
          {/* Action buttons row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', paddingTop: '4px' }}>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button type="button" onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={isFirst} style={{ ...smallBtnStyle, opacity: isFirst ? 0.4 : 1, cursor: isFirst ? 'default' : 'pointer' }} title="Move Up">
                <MoveUp size={12} style={{ color: '#475569' }} />
              </button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={isLast} style={{ ...smallBtnStyle, opacity: isLast ? 0.4 : 1, cursor: isLast ? 'default' : 'pointer' }} title="Move Down">
                <MoveDown size={12} style={{ color: '#475569' }} />
              </button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} style={smallBtnStyle} title="Duplicate">
                <Copy size={12} style={{ color: '#475569' }} />
              </button>
            </div>
            <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{ ...smallBtnStyle, borderColor: '#fca5a5', backgroundColor: '#fef2f2' }} title="Delete">
              <Trash2 size={12} style={{ color: '#dc2626' }} />
            </button>
          </div>

          {/* Row 1: Key & Label */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={miniLabelStyle}>Variable Key</label>
              <input
                style={inputStyle}
                value={field.key}
                onChange={(e) => onChange({ key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
                placeholder="variable_key"
              />
            </div>
            <div>
              <label style={miniLabelStyle}>Label</label>
              <input
                style={inputStyle}
                value={field.label}
                onChange={(e) => onChange({ label: e.target.value })}
                placeholder="Field Label"
              />
            </div>
          </div>

          {/* Row 2: Type & Width */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={miniLabelStyle}>Field Type</label>
              <select
                style={inputStyle}
                value={field.type}
                onChange={(e) => {
                  const newType = e.target.value as UserInputFieldDef['type'];
                  onChange({ type: newType });
                  setShowOptions(newType === 'select');
                }}
              >
                {Object.entries(FIELD_TYPE_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>{cfg.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={miniLabelStyle}>Width</label>
              <div style={{ display: 'flex', gap: '4px' }}>
                {WIDTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange({ width: opt.value })}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      padding: '6px 4px',
                      borderRadius: '6px',
                      border: `1px solid ${field.width === opt.value ? '#4338ca' : '#d1d5db'}`,
                      backgroundColor: field.width === opt.value ? '#e0e7ff' : '#ffffff',
                      color: field.width === opt.value ? '#4338ca' : '#64748b',
                      fontSize: '10px',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {opt.icon}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Placeholder & Help Text */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={miniLabelStyle}>Placeholder</label>
              <input
                style={inputStyle}
                value={field.placeholder || ''}
                onChange={(e) => onChange({ placeholder: e.target.value })}
                placeholder="Hint text..."
              />
            </div>
            <div>
              <label style={miniLabelStyle}>Help Text</label>
              <input
                style={inputStyle}
                value={field.helpText || ''}
                onChange={(e) => onChange({ helpText: e.target.value })}
                placeholder="Additional guidance..."
              />
            </div>
          </div>

          {/* Row 4: Section & Default Value */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
            <div>
              <label style={miniLabelStyle}>Section Group</label>
              <input
                style={inputStyle}
                value={field.section || ''}
                onChange={(e) => onChange({ section: e.target.value })}
                placeholder="e.g. Personal Info, Address..."
                list="section-suggestions"
              />
              <datalist id="section-suggestions">
                {allSections.filter(Boolean).map((sec) => (
                  <option key={sec} value={sec} />
                ))}
              </datalist>
            </div>
            <div>
              <label style={miniLabelStyle}>Default Value</label>
              <input
                style={inputStyle}
                value={field.defaultValue ?? ''}
                onChange={(e) => onChange({ defaultValue: e.target.value })}
                placeholder="Pre-filled value..."
              />
            </div>
          </div>

          {/* Textarea rows */}
          {field.type === 'textarea' && (
            <div style={{ marginBottom: '10px' }}>
              <label style={miniLabelStyle}>Rows</label>
              <input
                type="number"
                style={{ ...inputStyle, width: '80px' }}
                value={field.rows || 3}
                min={2}
                max={10}
                onChange={(e) => onChange({ rows: Number(e.target.value) })}
              />
            </div>
          )}

          {/* Max length */}
          {(field.type === 'text' || field.type === 'textarea' || field.type === 'email' || field.type === 'phone') && (
            <div style={{ marginBottom: '10px' }}>
              <label style={miniLabelStyle}>Max Length</label>
              <input
                type="number"
                style={{ ...inputStyle, width: '100px' }}
                value={field.maxLength || ''}
                min={1}
                onChange={(e) => onChange({ maxLength: e.target.value ? Number(e.target.value) : undefined })}
                placeholder="No limit"
              />
            </div>
          )}

          {/* Number validation */}
          {field.type === 'number' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
              <div>
                <label style={miniLabelStyle}>Min Value</label>
                <input
                  type="number"
                  style={inputStyle}
                  value={field.validation?.min ?? ''}
                  onChange={(e) =>
                    onChange({
                      validation: {
                        ...field.validation,
                        min: e.target.value ? Number(e.target.value) : undefined,
                      },
                    })
                  }
                  placeholder="No min"
                />
              </div>
              <div>
                <label style={miniLabelStyle}>Max Value</label>
                <input
                  type="number"
                  style={inputStyle}
                  value={field.validation?.max ?? ''}
                  onChange={(e) =>
                    onChange({
                      validation: {
                        ...field.validation,
                        max: e.target.value ? Number(e.target.value) : undefined,
                      },
                    })
                  }
                  placeholder="No max"
                />
              </div>
            </div>
          )}

          {/* Select options */}
          {field.type === 'select' && (
            <div style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={miniLabelStyle}>Dropdown Options</label>
                <button
                  type="button"
                  onClick={() => {
                    const opts = [...(field.options || []), { value: `option_${(field.options?.length || 0) + 1}`, label: `Option ${(field.options?.length || 0) + 1}` }];
                    onChange({ options: opts });
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    backgroundColor: '#4338ca',
                    color: '#ffffff',
                    fontSize: '10px',
                    fontWeight: '700',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={9} /> Add
                </button>
              </div>

              {(field.options || []).map((opt, oi) => (
                <div key={oi} style={{ display: 'flex', gap: '6px', marginBottom: '4px', alignItems: 'center' }}>
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    value={opt.value}
                    onChange={(e) => {
                      const opts = [...(field.options || [])];
                      opts[oi] = { ...opts[oi], value: e.target.value };
                      onChange({ options: opts });
                    }}
                    placeholder="Value"
                  />
                  <input
                    style={{ ...inputStyle, flex: 1 }}
                    value={opt.label}
                    onChange={(e) => {
                      const opts = [...(field.options || [])];
                      opts[oi] = { ...opts[oi], label: e.target.value };
                      onChange({ options: opts });
                    }}
                    placeholder="Label"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const opts = (field.options || []).filter((_, i) => i !== oi);
                      onChange({ options: opts });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '24px',
                      height: '24px',
                      borderRadius: '4px',
                      border: 'none',
                      backgroundColor: '#fee2e2',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={10} style={{ color: '#dc2626' }} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Checkboxes row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', paddingTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>
              <input
                type="checkbox"
                checked={field.required}
                onChange={(e) => onChange({ required: e.target.checked })}
                style={{ width: '14px', height: '14px' }}
              />
              Required
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>
              <input
                type="checkbox"
                checked={field.hidden || false}
                onChange={(e) => onChange({ hidden: e.target.checked })}
                style={{ width: '14px', height: '14px' }}
              />
              <EyeOff size={11} /> Hidden
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>
              <input
                type="checkbox"
                checked={field.disabled || false}
                onChange={(e) => onChange({ disabled: e.target.checked })}
                style={{ width: '14px', height: '14px' }}
              />
              <Lock size={11} /> Disabled
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================
// MAIN DRAWER
// =====================
export default function FormDesignerDrawer({
  open,
  fields: initialFields,
  onSave,
  onClose,
}: FormDesignerDrawerProps) {
  const [fields, setFields] = useState<UserInputFieldDef[]>([]);
  const [activeView, setActiveView] = useState<'design' | 'preview'>('design');
  const [hasChanges, setHasChanges] = useState(false);
  const originalRef = useRef<string>('');

  useEffect(() => {
    if (open) {
      const normalized = normalizeFields(initialFields);
      setFields(normalized);
      originalRef.current = JSON.stringify(normalized);
      setHasChanges(false);
      setActiveView('design');
    }
  }, [open, initialFields]);

  const markChanged = useCallback(() => {
    setHasChanges(true);
  }, []);

  const updateField = useCallback(
    (id: string, patch: Partial<UserInputFieldDef>) => {
      setFields((prev) =>
        prev.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      );
      markChanged();
    },
    [markChanged],
  );

  const removeField = useCallback(
    (id: string) => {
      setFields((prev) => prev.filter((f) => f.id !== id));
      markChanged();
    },
    [markChanged],
  );

  const duplicateField = useCallback(
    (id: string) => {
      setFields((prev) => {
        const idx = prev.findIndex((f) => f.id === id);
        if (idx < 0) return prev;
        const original = prev[idx];
        const dup: UserInputFieldDef = {
          ...original,
          id: generateId(),
          key: `${original.key}_copy`,
          label: `${original.label} (Copy)`,
          order: (original.order ?? 0) + 0.5,
        };
        const result = [...prev];
        result.splice(idx + 1, 0, dup);
        return reorder(result);
      });
      markChanged();
    },
    [markChanged],
  );

  const moveField = useCallback(
    (id: string, direction: 'up' | 'down') => {
      setFields((prev) => {
        const sorted = [...prev].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const idx = sorted.findIndex((f) => f.id === id);
        if (idx < 0) return prev;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
        [sorted[idx], sorted[targetIdx]] = [sorted[targetIdx], sorted[idx]];
        return reorder(sorted);
      });
      markChanged();
    },
    [markChanged],
  );

  const addField = useCallback(() => {
    const newField: UserInputFieldDef = {
      id: generateId(),
      key: `new_field_${Date.now()}`,
      label: 'New Field',
      type: 'text',
      required: false,
      placeholder: '',
      width: 'full',
      order: fields.length,
    };
    setFields((prev) => [...prev, newField]);
    markChanged();
  }, [fields.length, markChanged]);

  const handleSave = useCallback(() => {
    const cleaned = fields
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((f, i) => ({ ...f, order: i }));
    onSave(cleaned);
    setHasChanges(false);
  }, [fields, onSave]);

  const handleReset = useCallback(() => {
    const original = JSON.parse(originalRef.current);
    setFields(original);
    setHasChanges(false);
  }, []);

  const allSections = useMemo(() => getSections(fields), [fields]);
  const sortedFields = useMemo(
    () => [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [fields],
  );

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'flex-end',
        zIndex: 1100,
      }}
    >
      {/* Backdrop click */}
      <div style={{ flex: 1 }} onClick={onClose} />

      {/* Drawer */}
      <div
        style={{
          width: '860px',
          maxWidth: '90vw',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-8px 0 30px rgba(0,0,0,0.15)',
          animation: 'slideInRight 0.3s ease',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid #e2e8f0',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <LayoutGrid size={18} style={{ color: '#4338ca' }} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
                Form Designer
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                Design the form employees will fill when requesting this service
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Design / Preview toggle */}
            <div style={{ display: 'flex', backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '3px' }}>
              <button
                type="button"
                onClick={() => setActiveView('design')}
                style={{
                  padding: '6px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeView === 'design' ? '#ffffff' : 'transparent',
                  color: activeView === 'design' ? '#0f172a' : '#64748b',
                  boxShadow: activeView === 'design' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Pencil size={12} /> Design
              </button>
              <button
                type="button"
                onClick={() => setActiveView('preview')}
                style={{
                  padding: '6px 16px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeView === 'preview' ? '#ffffff' : 'transparent',
                  color: activeView === 'preview' ? '#0f172a' : '#64748b',
                  boxShadow: activeView === 'preview' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Eye size={12} /> Preview
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                cursor: 'pointer',
              }}
            >
              <X size={16} style={{ color: '#64748b' }} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          {activeView === 'design' ? (
            <div>
              {/* Top bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Settings2 size={16} style={{ color: '#4338ca' }} />
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                    Fields ({fields.length})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={addField}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '7px 14px',
                    borderRadius: '7px',
                    backgroundColor: '#4338ca',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: '700',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <Plus size={13} /> Add Field
                </button>
              </div>

              {/* Section summary */}
              {allSections.filter(Boolean).length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
                  <Layers size={12} style={{ color: '#64748b' }} />
                  {allSections.filter(Boolean).map((sec) => (
                    <span
                      key={sec}
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#475569',
                        backgroundColor: '#f1f5f9',
                        padding: '3px 8px',
                        borderRadius: '4px',
                      }}
                    >
                      {sec} ({fields.filter((f) => f.section === sec).length})
                    </span>
                  ))}
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: '700',
                      color: '#94a3b8',
                      backgroundColor: '#f8fafc',
                      padding: '3px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    Unsectioned ({fields.filter((f) => !f.section).length})
                  </span>
                </div>
              )}

              {/* Fields list */}
              {sortedFields.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '12px', border: '2px dashed #cbd5e1' }}>
                  <Sparkles size={28} style={{ color: '#cbd5e1', margin: '0 auto 10px' }} />
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#94a3b8' }}>
                    No fields yet
                  </p>
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#cbd5e1' }}>
                    Click "Add Field" to start designing your form
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {sortedFields.map((field, idx) => (
                    <FieldConfigPanel
                      key={field.id}
                      field={field}
                      onChange={(patch) => updateField(field.id!, patch)}
                      onDelete={() => removeField(field.id!)}
                      onDuplicate={() => duplicateField(field.id!)}
                      onMoveUp={() => moveField(field.id!, 'up')}
                      onMoveDown={() => moveField(field.id!, 'down')}
                      isFirst={idx === 0}
                      isLast={idx === sortedFields.length - 1}
                      allSections={allSections}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <Eye size={16} style={{ color: '#4338ca' }} />
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                  Form Preview
                </h4>
                <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>
                  — This is how the employee will see the form
                </span>
              </div>

              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '24px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}
              >
                <FormPreview fields={fields} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderTop: '1px solid #e2e8f0',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {hasChanges && (
              <>
                <span style={{ fontSize: '11px', color: '#d97706', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#d97706' }} />
                  Unsaved changes
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    backgroundColor: '#f1f5f9',
                    color: '#475569',
                    fontSize: '11px',
                    fontWeight: '700',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                  }}
                >
                  <Undo2 size={12} /> Reset
                </button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '13px',
                fontWeight: '700',
                border: '1px solid #cbd5e1',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                backgroundColor: '#4338ca',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Save size={14} /> Save Form Design
            </button>
          </div>
        </div>
      </div>

      <style>
        {`
          @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}
      </style>
    </div>
  );
}

// =====================
// Helper: reorder
// =====================
function reorder(fields: UserInputFieldDef[]): UserInputFieldDef[] {
  return fields.map((f, i) => ({ ...f, order: i }));
}