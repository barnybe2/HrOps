'use client';

import { useEffect, useState } from 'react';
import {
  X, Loader2, Plus, Trash2, Star, CheckCircle2, AlertCircle,
  UserCog, Sparkles, Code2, Tag, Eye, Save, RotateCcw, Info,
} from 'lucide-react';
import { getUsernameConfig, saveUsernameConfig } from '@/services/onboarding.service';

interface Pattern {
  code: string;
  label: string;
  pattern: string;
  is_default: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

const PLACEHOLDERS = [
  { tag: '{firstName}', example: 'john', desc: 'Full first name' },
  { tag: '{middleName}', example: 'michael', desc: 'Full middle name' },
  { tag: '{lastName}', example: 'doe', desc: 'Full last name' },
  { tag: '{f}', example: 'j', desc: 'First initial' },
  { tag: '{m}', example: 'm', desc: 'Middle initial' },
  { tag: '{l}', example: 'd', desc: 'Last initial' },
  { tag: '{employeeCode}', example: 'emp001', desc: 'Employee code' },
  { tag: '{emailPrefix}', example: 'john.doe', desc: 'Email prefix' },
];

function generatePreview(pattern: string): string {
  return pattern
    .replace('{firstName}', 'john')
    .replace('{middleName}', 'michael')
    .replace('{lastName}', 'doe')
    .replace('{f}', 'j')
    .replace('{m}', 'm')
    .replace('{l}', 'd')
    .replace('{employeeCode}', 'emp001')
    .replace('{emailPrefix}', 'john.doe')
    .replace(/\.+/g, '.')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '');
}

export default function UsernameConfigModal({ open, onClose }: Props) {
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showPlaceholders, setShowPlaceholders] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalPatterns, setOriginalPatterns] = useState<Pattern[]>([]);

  useEffect(() => {
    if (open) {
      setLoading(true);
      setError('');
      setSuccess('');
      setEditingIndex(null);
      setShowPlaceholders(false);
      setHasChanges(false);
      getUsernameConfig()
        .then(data => {
          const p = data.patterns || [];
          setPatterns(p);
          setOriginalPatterns(JSON.parse(JSON.stringify(p)));
        })
        .catch(() => { setError('Failed to load configuration'); setPatterns([]); })
        .finally(() => setLoading(false));
    }
  }, [open]);

  const markChanged = () => { setHasChanges(true); setSuccess(''); };

  const handleSetDefault = (code: string) => {
    setPatterns(prev => prev.map(p => ({ ...p, is_default: p.code === code })));
    markChanged();
  };

  const handleUpdatePattern = (index: number, field: keyof Pattern, value: string | boolean) => {
    setPatterns(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
    markChanged();
  };

  const handleAddPattern = () => {
    const newCode = `CUSTOM_${Date.now()}`;
    const newPattern: Pattern = { code: newCode, label: '', pattern: '{firstName}.{lastName}', is_default: false };
    setPatterns(prev => [...prev, newPattern]);
    setEditingIndex(patterns.length);
    markChanged();
  };

  const handleRemovePattern = (index: number) => {
    if (patterns.length <= 1) return;
    const removing = patterns[index];
    setPatterns(prev => {
      const newPatterns = prev.filter((_, i) => i !== index);
      if (removing.is_default && newPatterns.length > 0) newPatterns[0].is_default = true;
      return newPatterns;
    });
    if (editingIndex === index) setEditingIndex(null);
    else if (editingIndex !== null && editingIndex > index) setEditingIndex(editingIndex - 1);
    markChanged();
  };

  const handleReset = () => {
    setPatterns(JSON.parse(JSON.stringify(originalPatterns)));
    setHasChanges(false);
    setEditingIndex(null);
    setError('');
    setSuccess('');
  };

  const handleSave = async () => {
    if (patterns.length === 0) { setError('At least one pattern is required'); return; }
    for (const p of patterns) {
      if (!p.label || !p.pattern) { setError('All patterns must have a label and template'); return; }
    }

    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const defaultPattern = patterns.find(p => p.is_default);
      await saveUsernameConfig({ patterns, default_pattern_code: defaultPattern?.code });
      setOriginalPatterns(JSON.parse(JSON.stringify(patterns)));
      setHasChanges(false);
      setSuccess('Configuration saved successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const defaultPattern = patterns.find(p => p.is_default);

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
      <div style={{ width: 720, maxWidth: '95%', maxHeight: '92vh', background: 'linear-gradient(180deg, #0d1424 0%, #0a0f1a 100%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, boxShadow: '0 24px 48px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserCog size={20} style={{ color: '#a78bfa' }} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.01em' }}>Username Configuration</h3>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>
                Define how usernames are generated for new accounts
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {hasChanges && (
              <span style={{ fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 4, backgroundColor: 'rgba(245,158,11,0.12)', color: '#fbbf24' }}>
                UNSAVED
              </span>
            )}
            <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', backgroundColor: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#475569', transition: 'all 0.15s' }} onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#94a3b8'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#475569'; }}>
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0', color: '#475569', gap: 8, fontSize: 13 }}>
              <Loader2 size={16} className="animate-spin" /> Loading configuration...
            </div>
          ) : (
            <>
              {/* Current default preview */}
              {defaultPattern && (
                <div style={{ marginBottom: 20, padding: 16, borderRadius: 12, background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(59,130,246,0.06))', border: '1px solid rgba(139,92,246,0.15)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={12} style={{ color: '#a78bfa' }} />
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Default Pattern</span>
                    </div>
                    <span style={{ fontSize: 10, color: '#475569' }}>{defaultPattern.label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <code style={{ fontSize: 12, color: '#94a3b8', fontFamily: 'monospace', display: 'block', padding: '8px 12px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 6, border: '1px solid rgba(255,255,255,0.04)' }}>
                        {defaultPattern.pattern}
                      </code>
                    </div>
                    <div style={{ color: '#334155', fontSize: 14 }}>→</div>
                    <div style={{ minWidth: 120 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#a78bfa', fontFamily: 'monospace', padding: '8px 12px', backgroundColor: 'rgba(139,92,246,0.1)', borderRadius: 6, border: '1px solid rgba(139,92,246,0.15)', textAlign: 'center' }}>
                        {generatePreview(defaultPattern.pattern)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Placeholders toggle */}
              <button
                type="button"
                onClick={() => setShowPlaceholders(!showPlaceholders)}
                style={{ width: '100%', marginBottom: 16, padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)', backgroundColor: showPlaceholders ? 'rgba(59,130,246,0.06)' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', transition: 'all 0.15s' }}
                onMouseEnter={e => { if (!showPlaceholders) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
                onMouseLeave={e => { if (!showPlaceholders) e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Code2 size={13} style={{ color: '#60a5fa' }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>Available Placeholders</span>
                </div>
                <span style={{ fontSize: 10, color: '#475569' }}>{showPlaceholders ? 'Hide' : 'Show'}</span>
              </button>

              {showPlaceholders && (
                <div style={{ marginBottom: 20, padding: 14, borderRadius: 10, backgroundColor: 'rgba(59,130,246,0.04)', border: '1px solid rgba(59,130,246,0.1)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                    {PLACEHOLDERS.map(ph => (
                      <div key={ph.tag} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.15)', border: '1px solid rgba(255,255,255,0.04)' }}>
                        <code style={{ fontSize: 10, fontWeight: 700, color: '#60a5fa', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{ph.tag}</code>
                        <span style={{ fontSize: 9, color: '#475569' }}>→</span>
                        <span style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace' }}>{ph.example}</span>
                        <span style={{ fontSize: 9, color: '#334155', marginLeft: 'auto' }}>{ph.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Patterns list */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Patterns ({patterns.length})
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {patterns.map((pattern, index) => {
                    const isEditing = editingIndex === index;
                    const preview = generatePreview(pattern.pattern);

                    return (
                      <div
                        key={pattern.code}
                        style={{
                          borderRadius: 12,
                          border: pattern.is_default ? '1px solid rgba(139,92,246,0.25)' : isEditing ? '1px solid rgba(59,130,246,0.25)' : '1px solid rgba(255,255,255,0.06)',
                          backgroundColor: pattern.is_default ? 'rgba(139,92,246,0.04)' : isEditing ? 'rgba(59,130,246,0.03)' : 'rgba(255,255,255,0.01)',
                          overflow: 'hidden',
                          transition: 'all 0.2s',
                        }}
                      >
                        {/* Pattern row */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
                          {/* Default star */}
                          <button
                            type="button"
                            onClick={() => handleSetDefault(pattern.code)}
                            title={pattern.is_default ? 'Default pattern' : 'Set as default'}
                            style={{
                              width: 30, height: 30, borderRadius: 8, border: 'none',
                              backgroundColor: pattern.is_default ? 'rgba(139,92,246,0.2)' : 'rgba(255,255,255,0.04)',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              cursor: 'pointer', flexShrink: 0, transition: 'all 0.15s',
                            }}
                            onMouseEnter={e => { if (!pattern.is_default) e.currentTarget.style.backgroundColor = 'rgba(139,92,246,0.12)'; }}
                            onMouseLeave={e => { if (!pattern.is_default) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; }}
                          >
                            {pattern.is_default
                              ? <CheckCircle2 size={14} style={{ color: '#a78bfa' }} />
                              : <Star size={13} style={{ color: '#334155' }} />
                            }
                          </button>

                          {/* Label + pattern info */}
                          <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => setEditingIndex(isEditing ? null : index)}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>
                                {pattern.label || 'Untitled pattern'}
                              </span>
                              {pattern.is_default && (
                                <span style={{ fontSize: 8, fontWeight: 700, padding: '2px 6px', borderRadius: 3, backgroundColor: 'rgba(139,92,246,0.15)', color: '#a78bfa', textTransform: 'uppercase' }}>Default</span>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                              <code style={{ fontSize: 10, color: '#475569', fontFamily: 'monospace' }}>{pattern.pattern}</code>
                              <span style={{ fontSize: 9, color: '#1e293b' }}>→</span>
                              <span style={{ fontSize: 10, fontWeight: 600, color: '#60a5fa', fontFamily: 'monospace' }}>{preview}</span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => setEditingIndex(isEditing ? null : index)}
                              style={{
                                width: 28, height: 28, borderRadius: 6, border: 'none',
                                backgroundColor: isEditing ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: 'pointer', transition: 'all 0.15s',
                              }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = isEditing ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.06)'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = isEditing ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)'; }}
                              title="Edit"
                            >
                              <Tag size={12} style={{ color: isEditing ? '#60a5fa' : '#475569' }} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemovePattern(index)}
                              disabled={patterns.length <= 1}
                              style={{
                                width: 28, height: 28, borderRadius: 6, border: 'none',
                                backgroundColor: 'rgba(255,255,255,0.04)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: patterns.length <= 1 ? 'not-allowed' : 'pointer',
                                opacity: patterns.length <= 1 ? 0.3 : 1,
                                transition: 'all 0.15s',
                              }}
                              onMouseEnter={e => { if (patterns.length > 1) e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.12)'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; }}
                              title="Remove"
                            >
                              <Trash2 size={12} style={{ color: patterns.length <= 1 ? '#1e293b' : '#475569' }} />
                            </button>
                          </div>
                        </div>

                        {/* Expanded edit area */}
                        {isEditing && (
                          <div style={{ padding: '0 14px 14px', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: 14, marginTop: 0 }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                              <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                                  <Tag size={9} /> Display Label
                                </label>
                                <input
                                  type="text"
                                  value={pattern.label}
                                  onChange={e => handleUpdatePattern(index, 'label', e.target.value)}
                                  placeholder="e.g., firstname.lastname"
                                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.08)', backgroundColor: 'rgba(0,0,0,0.2)', fontSize: 12, fontWeight: 500, color: '#e2e8f0', outline: 'none', transition: 'border-color 0.15s' }}
                                  onFocus={e => { e.currentTarget.style.borderColor = 'rgba(59,130,246,0.3)'; }}
                                  onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                                />
                              </div>
                              <div>
                                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                                  <Code2 size={9} /> Pattern Template
                                </label>
                                <input
                                  type="text"
                                  value={pattern.pattern}
                                  onChange={e => handleUpdatePattern(index, 'pattern', e.target.value)}
                                  placeholder="e.g., {firstName}.{lastName}"
                                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.08)', backgroundColor: 'rgba(0,0,0,0.2)', fontSize: 12, fontWeight: 500, color: '#a78bfa', fontFamily: 'monospace', outline: 'none', transition: 'border-color 0.15s' }}
                                  onFocus={e => { e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; }}
                                  onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                                />
                              </div>
                            </div>

                            {/* Live preview */}
                            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.15)', border: '1px solid rgba(255,255,255,0.03)' }}>
                              <Eye size={11} style={{ color: '#334155', flexShrink: 0 }} />
                              <span style={{ fontSize: 10, color: '#475569' }}>Preview:</span>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#60a5fa', fontFamily: 'monospace' }}>{preview}</span>
                              <span style={{ fontSize: 9, color: '#1e293b', marginLeft: 'auto' }}>
                                (John Michael Doe)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add button */}
              <button
                type="button"
                onClick={handleAddPattern}
                style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px dashed rgba(255,255,255,0.1)', backgroundColor: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; e.currentTarget.style.backgroundColor = 'rgba(139,92,246,0.04)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <Plus size={14} style={{ color: '#64748b' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Add Pattern</span>
              </button>

              {/* Messages */}
              {error && (
                <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle size={13} style={{ color: '#ef4444', flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: '#fca5a5' }}>{error}</span>
                </div>
              )}

              {success && (
                <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={13} style={{ color: '#22c55e', flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: '#86efac' }}>{success}</span>
                </div>
              )}

              {/* Help note */}
              <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <Info size={12} style={{ color: '#334155', flexShrink: 0, marginTop: 1 }} />
                <div>
                  <p style={{ margin: 0, fontSize: 10, color: '#475569', lineHeight: 1.5 }}>
                    The <strong style={{ color: '#64748b' }}>default pattern</strong> (⭐) is auto-selected when creating new accounts.
                    Admins can still choose a different suggestion or type a custom username.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, backgroundColor: 'rgba(0,0,0,0.15)' }}>
          <div>
            {hasChanges && (
              <button
                type="button"
                onClick={handleReset}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.06)', backgroundColor: 'transparent', cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <RotateCcw size={12} style={{ color: '#475569' }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#475569' }}>Reset</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={onClose}
              style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', backgroundColor: 'transparent', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#94a3b8', transition: 'all 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              Close
            </button>

            <button
              onClick={handleSave}
              disabled={saving || loading || patterns.length === 0 || !hasChanges}
              style={{
                padding: '8px 20px', borderRadius: 8, border: 'none',
                background: saving || loading || !hasChanges ? 'rgba(255,255,255,0.06)' : 'linear-gradient(135deg, #7c3aed, #6366f1)',
                cursor: saving || loading || !hasChanges ? 'not-allowed' : 'pointer',
                fontSize: 12, fontWeight: 700,
                color: saving || loading || !hasChanges ? '#334155' : '#fff',
                display: 'flex', alignItems: 'center', gap: 6,
                transition: 'all 0.15s',
                opacity: saving || loading || !hasChanges ? 0.5 : 1,
              }}
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}