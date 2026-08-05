'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import {
  X, Plus, Trash2, ChevronDown, ChevronRight, GripVertical,
  Eye, Save, Pencil, MoveUp, MoveDown, Copy, Settings2,
  Layers, EyeOff, Lock, HelpCircle, Undo2, Square, Columns2,
  Columns3, Calendar, Hash, List, Mail, Phone, Type, AlignLeft,
  LayoutGrid, Sparkles, Info,
} from 'lucide-react';

// =========================
// Types
// =========================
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

// =========================
// Field type config
// =========================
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
  { value: 'full', label: 'Full', icon: <Square size={12} /> },
  { value: 'half', label: 'Half', icon: <Columns2 size={12} /> },
  { value: 'third', label: 'Third', icon: <Columns3 size={12} /> },
];

// =========================
// Helpers
// =========================
export function generateFieldId(): string {
  return `field_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeFields(fields: UserInputFieldDef[]): UserInputFieldDef[] {
  return fields.map((f, i) => ({ ...f, id: f.id || generateFieldId(), order: f.order ?? i, width: f.width || 'full' }));
}

function reorderFields(fields: UserInputFieldDef[]): UserInputFieldDef[] {
  return fields.map((f, i) => ({ ...f, order: i }));
}

function getSections(fields: UserInputFieldDef[]): string[] {
  return fields.map((f) => f.section || '').filter((s, i, arr) => arr.indexOf(s) === i);
}

export function autoFieldFromKey(key: string): UserInputFieldDef {
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  let type: UserInputFieldDef['type'] = 'text';
  if (key.includes('date')) type = 'date';
  else if (key.includes('email')) type = 'email';
  else if (key.includes('phone') || key.includes('tel')) type = 'phone';
  else if (key.includes('amount') || key.includes('salary') || key.includes('count') || key.includes('number')) type = 'number';
  else if (key.includes('address') || key.includes('description') || key.includes('reason') || key.includes('note')) type = 'textarea';
  return { id: generateFieldId(), key, label, type, required: true, placeholder: `Enter ${label.toLowerCase()}`, width: 'full', order: 0 };
}

// =========================
// FORM PREVIEW
// =========================
function FormPreview({ fields }: { fields: UserInputFieldDef[] }) {
  const sorted = [...fields].filter((f) => !f.hidden).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const sections = getSections(sorted);
  const iStyle: React.CSSProperties = { width: '100%', border: '1px solid #d1d5db', borderRadius: '6px', padding: '8px 10px', fontSize: '12px', fontWeight: '500', color: '#9ca3af', outline: 'none', backgroundColor: '#f9fafb', boxSizing: 'border-box' };
  const lStyle: React.CSSProperties = { display: 'block', fontSize: '10px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '5px' };
  const widthMap: Record<string, string> = { full: '100%', half: 'calc(50% - 8px)', third: 'calc(33.333% - 11px)' };

  const renderField = (f: UserInputFieldDef) => (
    <div key={f.id || f.key} style={{ width: widthMap[f.width || 'full'], minWidth: 0 }}>
      <label style={lStyle}>{f.label}{f.required && <span style={{ color: '#dc2626', marginLeft: '3px' }}>*</span>}</label>
      {f.type === 'textarea' ? <textarea disabled placeholder={f.placeholder || ''} rows={f.rows || 3} style={{ ...iStyle, resize: 'none' }} />
        : f.type === 'select' ? <select disabled style={iStyle}><option>{f.placeholder || `Select...`}</option>{f.options?.map((o) => <option key={o.value}>{o.label}</option>)}</select>
        : <input disabled type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : f.type === 'email' ? 'email' : 'text'} placeholder={f.placeholder || ''} style={iStyle} />}
      {f.helpText && <p style={{ margin: '3px 0 0', fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '3px' }}><HelpCircle size={9} /> {f.helpText}</p>}
    </div>
  );

  if (sorted.length === 0) return (
    <div style={{ padding: '32px 16px', textAlign: 'center' }}>
      <LayoutGrid size={28} style={{ color: '#cbd5e1', margin: '0 auto 10px' }} />
      <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', fontWeight: '600' }}>No fields to preview</p>
    </div>
  );

  return (
    <div>
      <div style={{ backgroundColor: '#eff6ff', borderRadius: '8px', padding: '10px 14px', marginBottom: '16px', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
        <Info size={14} style={{ color: '#1d4ed8', flexShrink: 0, marginTop: '1px' }} />
        <div>
          <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#1d4ed8' }}>Form Preview</p>
          <p style={{ margin: '2px 0 0', fontSize: '10px', color: '#1e40af' }}>This is how employees will see the form. Fields marked * are mandatory.</p>
        </div>
      </div>
      {sections.map((sec) => {
        const sf = sorted.filter((f) => (f.section || '') === sec);
        if (sf.length === 0) return null;
        return (
          <div key={sec || '__default'} style={{ marginBottom: '16px' }}>
            {sec && <div style={{ marginBottom: '10px', paddingBottom: '6px', borderBottom: '1px solid #e2e8f0' }}><h4 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>{sec}</h4></div>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>{sf.map(renderField)}</div>
          </div>
        );
      })}
    </div>
  );
}

// =========================
// FIELD CONFIG PANEL
// =========================
function FieldConfigPanel({ field, onChange, onDelete, onDuplicate, onMoveUp, onMoveDown, isFirst, isLast, allSections }: {
  field: UserInputFieldDef; onChange: (patch: Partial<UserInputFieldDef>) => void; onDelete: () => void; onDuplicate: () => void; onMoveUp: () => void; onMoveDown: () => void; isFirst: boolean; isLast: boolean; allSections: string[];
}) {
  const [expanded, setExpanded] = useState(false);
  const typeCfg = FIELD_TYPE_CONFIG[field.type];
  const iStyle: React.CSSProperties = { width: '100%', border: '1px solid #d1d5db', borderRadius: '5px', padding: '6px 8px', fontSize: '11px', color: '#1f2937', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' };
  const mLabel: React.CSSProperties = { fontSize: '9px', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.04em' };
  const sBtn: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '4px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' };

  return (
    <div style={{ border: `1px solid ${expanded ? '#bfdbfe' : '#e2e8f0'}`, borderRadius: '8px', backgroundColor: expanded ? '#f8fafc' : '#fff', overflow: 'hidden', transition: 'all 0.15s' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', cursor: 'pointer', backgroundColor: expanded ? '#f1f5f9' : 'transparent' }} onClick={() => setExpanded(!expanded)}>
        <GripVertical size={12} style={{ color: '#94a3b8', flexShrink: 0 }} />
        <div style={{ width: '22px', height: '22px', borderRadius: '4px', backgroundColor: typeCfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{typeCfg.icon}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{field.label}</span>
            {field.required && <span style={{ fontSize: '8px', fontWeight: '700', color: '#dc2626', backgroundColor: '#fee2e2', padding: '1px 4px', borderRadius: '2px' }}>Req</span>}
            {field.hidden && <span style={{ fontSize: '8px', fontWeight: '700', color: '#6b7280', backgroundColor: '#f3f4f6', padding: '1px 4px', borderRadius: '2px' }}>Hidden</span>}
          </div>
          <code style={{ fontSize: '9px', color: '#1d4ed8' }}>{`{{${field.key}}}`}</code>
        </div>
        <span style={{ fontSize: '8px', fontWeight: '700', color: '#64748b', backgroundColor: '#f1f5f9', padding: '1px 5px', borderRadius: '3px' }}>{field.width || 'full'}</span>
        {expanded ? <ChevronDown size={12} color="#94a3b8" /> : <ChevronRight size={12} color="#94a3b8" />}
      </div>

      {expanded && (
        <div style={{ padding: '0 10px 10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', paddingTop: '4px' }}>
            <div style={{ display: 'flex', gap: '3px' }}>
              <button type="button" onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={isFirst} style={{ ...sBtn, opacity: isFirst ? 0.3 : 1 }} title="Up"><MoveUp size={10} color="#475569" /></button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={isLast} style={{ ...sBtn, opacity: isLast ? 0.3 : 1 }} title="Down"><MoveDown size={10} color="#475569" /></button>
              <button type="button" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} style={sBtn} title="Duplicate"><Copy size={10} color="#475569" /></button>
            </div>
            <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{ ...sBtn, borderColor: '#fecaca', backgroundColor: '#fef2f2' }} title="Delete"><Trash2 size={10} color="#dc2626" /></button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
            <div><label style={mLabel}>Key</label><input style={iStyle} value={field.key} onChange={(e) => onChange({ key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })} placeholder="variable_key" /></div>
            <div><label style={mLabel}>Label</label><input style={iStyle} value={field.label} onChange={(e) => onChange({ label: e.target.value })} placeholder="Field Label" /></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
            <div><label style={mLabel}>Type</label><select style={iStyle} value={field.type} onChange={(e) => onChange({ type: e.target.value as any })}>{Object.entries(FIELD_TYPE_CONFIG).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></div>
            <div>
              <label style={mLabel}>Width</label>
              <div style={{ display: 'flex', gap: '3px' }}>
                {WIDTH_OPTIONS.map((o) => <button key={o.value} type="button" onClick={() => onChange({ width: o.value })} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '5px 2px', borderRadius: '4px', border: `1px solid ${field.width === o.value ? '#1d4ed8' : '#d1d5db'}`, backgroundColor: field.width === o.value ? '#eff6ff' : '#fff', color: field.width === o.value ? '#1d4ed8' : '#64748b', fontSize: '9px', fontWeight: '700', cursor: 'pointer' }}>{o.icon}</button>)}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
            <div><label style={mLabel}>Placeholder</label><input style={iStyle} value={field.placeholder || ''} onChange={(e) => onChange({ placeholder: e.target.value })} placeholder="Hint..." /></div>
            <div><label style={mLabel}>Help Text</label><input style={iStyle} value={field.helpText || ''} onChange={(e) => onChange({ helpText: e.target.value })} placeholder="Guidance..." /></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
            <div><label style={mLabel}>Section</label><input style={iStyle} value={field.section || ''} onChange={(e) => onChange({ section: e.target.value })} placeholder="e.g. Personal Info" list="sections-list" /><datalist id="sections-list">{allSections.filter(Boolean).map((s) => <option key={s} value={s} />)}</datalist></div>
            <div><label style={mLabel}>Default</label><input style={iStyle} value={field.defaultValue ?? ''} onChange={(e) => onChange({ defaultValue: e.target.value })} placeholder="Pre-filled..." /></div>
          </div>

          {field.type === 'textarea' && <div style={{ marginBottom: '8px' }}><label style={mLabel}>Rows</label><input type="number" style={{ ...iStyle, width: '70px' }} value={field.rows || 3} min={2} max={10} onChange={(e) => onChange({ rows: Number(e.target.value) })} /></div>}

          {(field.type === 'text' || field.type === 'textarea' || field.type === 'email' || field.type === 'phone') && <div style={{ marginBottom: '8px' }}><label style={mLabel}>Max Length</label><input type="number" style={{ ...iStyle, width: '90px' }} value={field.maxLength || ''} min={1} onChange={(e) => onChange({ maxLength: e.target.value ? Number(e.target.value) : undefined })} placeholder="No limit" /></div>}

          {field.type === 'number' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
              <div><label style={mLabel}>Min</label><input type="number" style={iStyle} value={field.validation?.min ?? ''} onChange={(e) => onChange({ validation: { ...field.validation, min: e.target.value ? Number(e.target.value) : undefined } })} placeholder="No min" /></div>
              <div><label style={mLabel}>Max</label><input type="number" style={iStyle} value={field.validation?.max ?? ''} onChange={(e) => onChange({ validation: { ...field.validation, max: e.target.value ? Number(e.target.value) : undefined } })} placeholder="No max" /></div>
            </div>
          )}

          {field.type === 'select' && (
            <div style={{ marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <label style={mLabel}>Options</label>
                <button type="button" onClick={() => onChange({ options: [...(field.options || []), { value: `opt_${(field.options?.length || 0) + 1}`, label: `Option ${(field.options?.length || 0) + 1}` }] })} style={{ fontSize: '9px', fontWeight: '700', color: '#1d4ed8', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }}>+ Add</button>
              </div>
              {(field.options || []).map((opt, oi) => (
                <div key={oi} style={{ display: 'flex', gap: '4px', marginBottom: '3px', alignItems: 'center' }}>
                  <input style={{ ...iStyle, flex: 1 }} value={opt.value} onChange={(e) => { const o = [...(field.options || [])]; o[oi] = { ...o[oi], value: e.target.value }; onChange({ options: o }); }} placeholder="Value" />
                  <input style={{ ...iStyle, flex: 1 }} value={opt.label} onChange={(e) => { const o = [...(field.options || [])]; o[oi] = { ...o[oi], label: e.target.value }; onChange({ options: o }); }} placeholder="Label" />
                  <button type="button" onClick={() => onChange({ options: (field.options || []).filter((_, i) => i !== oi) })} style={{ width: '18px', height: '18px', borderRadius: '3px', border: 'none', backgroundColor: '#fee2e2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><X size={8} color="#dc2626" /></button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '4px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}><input type="checkbox" checked={field.required} onChange={(e) => onChange({ required: e.target.checked })} style={{ width: '12px', height: '12px' }} /> Required</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}><input type="checkbox" checked={field.hidden || false} onChange={(e) => onChange({ hidden: e.target.checked })} style={{ width: '12px', height: '12px' }} /><EyeOff size={9} /> Hidden</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}><input type="checkbox" checked={field.disabled || false} onChange={(e) => onChange({ disabled: e.target.checked })} style={{ width: '12px', height: '12px' }} /><Lock size={9} /> Disabled</label>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================
// FORM DESIGNER DRAWER (Reusable)
// =========================
export default function FormDesigner({ open, fields: initialFields, onSave, onClose }: {
  open: boolean; fields: UserInputFieldDef[]; onSave: (fields: UserInputFieldDef[]) => void; onClose: () => void;
}) {
  const [fields, setFields] = useState<UserInputFieldDef[]>([]);
  const [activeView, setActiveView] = useState<'design' | 'preview'>('design');
  const [hasChanges, setHasChanges] = useState(false);
  const originalRef = useRef<string>('');

  useEffect(() => {
    if (open) {
      const n = normalizeFields(initialFields);
      setFields(n);
      originalRef.current = JSON.stringify(n);
      setHasChanges(false);
      setActiveView('design');
    }
  }, [open, initialFields]);

  const mark = useCallback(() => setHasChanges(true), []);

  const updateField = useCallback((id: string, patch: Partial<UserInputFieldDef>) => { setFields((p) => p.map((f) => f.id === id ? { ...f, ...patch } : f)); mark(); }, [mark]);
  const removeField = useCallback((id: string) => { setFields((p) => p.filter((f) => f.id !== id)); mark(); }, [mark]);
  const duplicateField = useCallback((id: string) => {
    setFields((p) => {
      const i = p.findIndex((f) => f.id === id); if (i < 0) return p;
      const o = p[i]; const d: UserInputFieldDef = { ...o, id: generateFieldId(), key: `${o.key}_copy`, label: `${o.label} (Copy)`, order: (o.order ?? 0) + 0.5 };
      const r = [...p]; r.splice(i + 1, 0, d); return reorderFields(r);
    }); mark();
  }, [mark]);
  const moveField = useCallback((id: string, dir: 'up' | 'down') => {
    setFields((p) => {
      const s = [...p].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const i = s.findIndex((f) => f.id === id); if (i < 0) return p;
      const t = dir === 'up' ? i - 1 : i + 1; if (t < 0 || t >= s.length) return p;
      [s[i], s[t]] = [s[t], s[i]]; return reorderFields(s);
    }); mark();
  }, [mark]);
  const addField = useCallback(() => {
    setFields((p) => [...p, { id: generateFieldId(), key: `new_field_${Date.now()}`, label: 'New Field', type: 'text', required: false, placeholder: '', width: 'full', order: p.length }]); mark();
  }, [mark]);
  const handleSave = useCallback(() => { const c = fields.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((f, i) => ({ ...f, order: i })); onSave(c); setHasChanges(false); }, [fields, onSave]);
  const handleReset = useCallback(() => { setFields(JSON.parse(originalRef.current)); setHasChanges(false); }, []);

  const allSections = useMemo(() => getSections(fields), [fields]);
  const sortedFields = useMemo(() => [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)), [fields]);

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 1100 }}>
      <div style={{ flex: 1 }} onClick={onClose} />
      <div style={{ width: '820px', maxWidth: '90vw', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', boxShadow: '-6px 0 24px rgba(0,0,0,0.12)', animation: 'slideInRight 0.25s ease' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #f1f5f9', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><LayoutGrid size={15} color="#1d4ed8" /></div>
            <div>
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Form Designer</h3>
              <p style={{ margin: '1px 0 0', fontSize: '11px', color: '#64748b' }}>Design the form employees fill when requesting</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ display: 'flex', backgroundColor: '#f1f5f9', borderRadius: '6px', padding: '2px' }}>
              <button type="button" onClick={() => setActiveView('design')} style={{ padding: '5px 12px', borderRadius: '5px', fontSize: '11px', fontWeight: '700', border: 'none', cursor: 'pointer', backgroundColor: activeView === 'design' ? '#fff' : 'transparent', color: activeView === 'design' ? '#0f172a' : '#64748b', boxShadow: activeView === 'design' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', gap: '4px' }}><Pencil size={10} /> Design</button>
              <button type="button" onClick={() => setActiveView('preview')} style={{ padding: '5px 12px', borderRadius: '5px', fontSize: '11px', fontWeight: '700', border: 'none', cursor: 'pointer', backgroundColor: activeView === 'preview' ? '#fff' : 'transparent', color: activeView === 'preview' ? '#0f172a' : '#64748b', boxShadow: activeView === 'preview' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', display: 'flex', alignItems: 'center', gap: '4px' }}><Eye size={10} /> Preview</button>
            </div>
            <button type="button" onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}><X size={14} color="#64748b" /></button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px' }}>
          {activeView === 'design' ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Settings2 size={13} color="#1d4ed8" />
                  <h4 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>Fields ({fields.length})</h4>
                </div>
                <button type="button" onClick={addField} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 12px', borderRadius: '5px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '10px', fontWeight: '700', border: 'none', cursor: 'pointer' }}><Plus size={11} /> Add Field</button>
              </div>

              {allSections.filter(Boolean).length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '10px', alignItems: 'center' }}>
                  <Layers size={10} color="#64748b" />
                  {allSections.filter(Boolean).map((s) => <span key={s} style={{ fontSize: '9px', fontWeight: '700', color: '#475569', backgroundColor: '#f1f5f9', padding: '2px 6px', borderRadius: '3px' }}>{s} ({fields.filter((f) => f.section === s).length})</span>)}
                  <span style={{ fontSize: '9px', fontWeight: '700', color: '#94a3b8', backgroundColor: '#f8fafc', padding: '2px 6px', borderRadius: '3px' }}>Unsectioned ({fields.filter((f) => !f.section).length})</span>
                </div>
              )}

              {sortedFields.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px', border: '2px dashed #cbd5e1' }}>
                  <Sparkles size={24} style={{ color: '#cbd5e1', margin: '0 auto 8px' }} />
                  <p style={{ margin: 0, fontSize: '12px', fontWeight: '600', color: '#94a3b8' }}>No fields yet</p>
                  <p style={{ margin: '3px 0 0', fontSize: '10px', color: '#cbd5e1' }}>Click "Add Field" to start</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {sortedFields.map((f, i) => (
                    <FieldConfigPanel key={f.id} field={f} onChange={(p) => updateField(f.id!, p)} onDelete={() => removeField(f.id!)} onDuplicate={() => duplicateField(f.id!)} onMoveUp={() => moveField(f.id!, 'up')} onMoveDown={() => moveField(f.id!, 'down')} isFirst={i === 0} isLast={i === sortedFields.length - 1} allSections={allSections} />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                <Eye size={13} color="#1d4ed8" />
                <h4 style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>Form Preview</h4>
                <span style={{ fontSize: '10px', color: '#64748b', fontStyle: 'italic' }}>— How employees see it</span>
              </div>
              <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '20px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                <FormPreview fields={fields} />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderTop: '1px solid #f1f5f9', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {hasChanges && (
              <>
                <span style={{ fontSize: '10px', color: '#d97706', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '3px' }}><span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: '#d97706' }} /> Unsaved</span>
                <button type="button" onClick={handleReset} style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 10px', borderRadius: '5px', backgroundColor: '#f1f5f9', color: '#475569', fontSize: '10px', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer' }}><Undo2 size={10} /> Reset</button>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={onClose} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: '#fff', color: '#1e293b', fontSize: '12px', fontWeight: '700', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Cancel</button>
            <button type="button" onClick={handleSave} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '12px', fontWeight: '700', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}><Save size={12} /> Save Design</button>
          </div>
        </div>
      </div>

      <style>{`@keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
    </div>
  );
}