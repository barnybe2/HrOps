'use client';

import { useState, useEffect } from 'react';
import {
  X, Save, Loader2, FileText, Edit3, Star, Info, Check,
  Download, Upload, LayoutGrid,
} from 'lucide-react';
import {
  updateDocumentTemplate, downloadTemplate,
  type DocumentTemplate, type UpdateDocumentTemplateDto, type UserInputField,
} from '@/services/document-templates.service';
import FormDesigner from '@/components/service-management/FormDesigner';

interface EditTemplateModalProps {
  open: boolean;
  template: DocumentTemplate | null;
  onClose: () => void;
  onSaved: () => void;
  onUploadVersion?: (template: DocumentTemplate) => void;
}

export default function EditTemplateModal({ open, template, onClose, onSaved, onUploadVersion }: EditTemplateModalProps) {
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [requiresUserInput, setRequiresUserInput] = useState(false);
  const [userInputFields, setUserInputFields] = useState<UserInputField[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [showDesigner, setShowDesigner] = useState(false);

  useEffect(() => {
    if (open && template) {
      setTemplateName(template.template_name);
      setIsDefault(template.is_default);
      setIsActive(template.is_active);
      setRequiresUserInput(template.requires_user_input);
      setUserInputFields(template.user_input_fields || []);
      setError(''); setSuccess(''); setHasChanges(false);
    }
  }, [open, template]);

  useEffect(() => { if (success) { const t = setTimeout(() => setSuccess(''), 3000); return () => clearTimeout(t); } }, [success]);

  if (!open || !template) return null;

  const mark = () => { if (!hasChanges) setHasChanges(true); };

  const handleSave = async () => {
    if (!templateName.trim()) { setError('Template name is required'); return; }
    setSaving(true); setError('');
    try {
      await updateDocumentTemplate(template.id, {
        template_name: templateName.trim(), is_default: isDefault, is_active: isActive,
        requires_user_input: requiresUserInput,
        user_input_fields: requiresUserInput ? userInputFields : [],
      });
      setSuccess('Template updated'); setHasChanges(false); onSaved();
    } catch (err: any) { setError(err?.response?.data?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try { await downloadTemplate(template.id, template.template_file_name); }
    catch { setError('Failed to download'); }
    finally { setDownloading(false); }
  };

  const formatDate = (d: string | null | undefined) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return '—'; }
  };

  const iStyle: React.CSSProperties = { width: '100%', border: '1px solid #d1d5db', borderRadius: '6px', padding: '8px 10px', fontSize: '12px', fontWeight: '500', color: '#1f2937', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' };
  const lStyle: React.CSSProperties = { display: 'block', fontSize: '10px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '5px' };

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}
        onClick={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
        <div style={{ backgroundColor: '#fff', borderRadius: '10px', width: '600px', maxWidth: '100%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 16px 32px rgba(0,0,0,0.15)' }}
          onClick={(e) => e.stopPropagation()}>

          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '30px', height: '30px', borderRadius: '8px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Edit3 size={14} color="#1d4ed8" /></div>
              <div>
                <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>Edit Template</h3>
                <p style={{ margin: '1px 0 0', fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>{template.template_code}</p>
              </div>
            </div>
            <button onClick={onClose} disabled={saving} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '26px', height: '26px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.5 : 1 }}><X size={13} color="#64748b" /></button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px' }}>

            {/* Read-only info */}
            <div style={{ backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '10px 12px', marginBottom: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                {[
                  { l: 'Code', v: template.template_code, mono: true },
                  { l: 'Version', v: `v${template.version_number}` },
                  { l: 'Service', v: template.service_types?.name || '—' },
                  { l: 'File', v: template.template_file_name },
                  { l: 'Created', v: formatDate(template.created_at) },
                  { l: 'By', v: template.employees?.full_name || '—' },
                ].map((item) => (
                  <div key={item.l}>
                    <p style={{ margin: '0 0 1px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{item.l}</p>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', ...(item.mono ? { fontFamily: 'monospace' } : {}) }}>{item.v}</p>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '5px', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
                <button onClick={handleDownload} disabled={downloading} type="button" style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 8px', borderRadius: '4px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', fontSize: '9px', fontWeight: '700', cursor: downloading ? 'not-allowed' : 'pointer', opacity: downloading ? 0.6 : 1 }}>
                  {downloading ? <Loader2 size={9} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Download size={9} />} Download
                </button>
                {onUploadVersion && (
                  <button onClick={() => { onClose(); onUploadVersion(template); }} type="button" style={{ display: 'flex', alignItems: 'center', gap: '3px', padding: '4px 8px', borderRadius: '4px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', color: '#16a34a', fontSize: '9px', fontWeight: '700', cursor: 'pointer' }}>
                    <Upload size={9} /> New Version
                  </button>
                )}
              </div>
            </div>

            {/* Template Name */}
            <div style={{ marginBottom: '10px' }}>
              <label style={lStyle}>Template Name *</label>
              <input type="text" value={templateName} onChange={(e) => { setTemplateName(e.target.value); mark(); }} placeholder="Template name" style={iStyle}
                onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }} />
            </div>

            {/* Toggles */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '12px' }}>
              {[
                { checked: isDefault, onChange: (v: boolean) => { setIsDefault(v); mark(); }, label: 'Default', sub: 'For generation', icon: <Star size={9} />, activeBg: '#fef3c7', activeBorder: '#fcd34d' },
                { checked: isActive, onChange: (v: boolean) => { setIsActive(v); mark(); }, label: isActive ? 'Active' : 'Inactive', sub: isActive ? 'Available' : 'Disabled', icon: null, activeBg: isActive ? '#f0fdf4' : '#fef2f2', activeBorder: isActive ? '#bbf7d0' : '#fecaca' },
                { checked: requiresUserInput, onChange: (v: boolean) => { setRequiresUserInput(v); mark(); }, label: 'User Input', sub: 'Employee fields', icon: <Edit3 size={9} />, activeBg: '#eff6ff', activeBorder: '#bfdbfe' },
              ].map((t) => (
                <label key={t.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px', backgroundColor: t.checked ? t.activeBg : '#f8fafc', borderRadius: '6px', border: `1px solid ${t.checked ? t.activeBorder : '#e2e8f0'}`, cursor: 'pointer', transition: 'all 0.15s' }}>
                  <input type="checkbox" checked={t.checked} onChange={(e) => t.onChange(e.target.checked)} style={{ width: '12px', height: '12px' }} />
                  <div>
                    <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '3px' }}>{t.icon}{t.label}</p>
                    <p style={{ margin: '1px 0 0', fontSize: '8px', color: '#64748b' }}>{t.sub}</p>
                  </div>
                </label>
              ))}
            </div>

            {/* User Input Fields */}
            {requiresUserInput && (
              <div style={{ backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', padding: '12px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <LayoutGrid size={12} color="#1d4ed8" />
                    <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#0f172a' }}>User Input Fields ({userInputFields.length})</p>
                  </div>
                  <button type="button" onClick={() => setShowDesigner(true)} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '5px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '10px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
                    <LayoutGrid size={10} /> {userInputFields.length > 0 ? 'Edit Form' : 'Design Form'}
                  </button>
                </div>

                {userInputFields.length === 0 ? (
                  <div style={{ padding: '14px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '5px', border: '1px dashed #cbd5e1' }}>
                    <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8' }}>No fields defined. Click "Design Form" to create.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {userInputFields.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((f) => (
                      <span key={f.id || f.key} style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '3px 7px', borderRadius: '4px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '9px', fontWeight: '600', color: '#1d4ed8', fontFamily: 'monospace' }}>
                        {`{{${f.key}}}`}
                        {f.required && <span style={{ color: '#dc2626' }}>*</span>}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Messages */}
            {error && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 10px', borderRadius: '5px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', marginBottom: '8px' }}>
                <Info size={11} color="#dc2626" /><span style={{ fontSize: '10px', fontWeight: '600', color: '#991b1b' }}>{error}</span>
              </div>
            )}
            {success && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '7px 10px', borderRadius: '5px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', marginBottom: '8px' }}>
                <Check size={11} color="#16a34a" /><span style={{ fontSize: '10px', fontWeight: '600', color: '#166534' }}>{success}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 20px', borderTop: '1px solid #f1f5f9' }}>
            <div>{hasChanges && <span style={{ fontSize: '9px', color: '#d97706', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '3px' }}><span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#d97706' }} /> Unsaved</span>}</div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" onClick={onClose} disabled={saving} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: '#fff', color: '#1e293b', fontSize: '11px', fontWeight: '700', border: '1px solid #cbd5e1', cursor: saving ? 'not-allowed' : 'pointer' }}>{hasChanges ? 'Discard' : 'Close'}</button>
              <button type="button" onClick={handleSave} disabled={saving || !hasChanges} style={{ padding: '7px 16px', borderRadius: '6px', backgroundColor: saving || !hasChanges ? '#94a3b8' : '#0a0f1a', color: '#fff', fontSize: '11px', fontWeight: '700', border: 'none', cursor: saving || !hasChanges ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '5px', opacity: saving || !hasChanges ? 0.5 : 1 }}>
                {saving ? <Loader2 size={11} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Save size={11} />}
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Form Designer Drawer */}
      <FormDesigner
        open={showDesigner}
        fields={userInputFields}
        onSave={(fields) => { setUserInputFields(fields); setShowDesigner(false); mark(); }}
        onClose={() => setShowDesigner(false)}
      />

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}