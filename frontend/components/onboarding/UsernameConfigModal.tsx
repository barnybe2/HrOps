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
    <div className="fixed inset-0 bg-black/45 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[720px] max-w-[94%] max-h-[94vh] overflow-hidden shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex justify-between items-center px-7 py-5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-violet-100 flex items-center justify-center">
              <UserCog size={18} className="text-violet-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-slate-900 m-0">Username Configuration</h3>
                {hasChanges && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                    UNSAVED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Define how usernames are generated for new accounts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors"
          >
            <X size={18} className="text-slate-400" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-7 py-7">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-slate-400">
              <Loader2 size={18} className="animate-spin text-blue-500" /> Loading configuration...
            </div>
          ) : (
            <>
              {/* Current default preview */}
              {defaultPattern && (
                <div className="mb-5 p-5 rounded-xl bg-violet-50 border border-violet-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles size={13} className="text-violet-600" />
                      <span className="text-[10px] font-bold text-violet-700 uppercase tracking-wide">Default Pattern</span>
                    </div>
                    <span className="text-xs text-slate-500">{defaultPattern.label}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <code className="text-xs text-slate-600 font-mono block px-3 py-2.5 bg-white rounded-lg border border-slate-200">
                        {defaultPattern.pattern}
                      </code>
                    </div>
                    <span className="text-slate-300 text-lg">→</span>
                    <div className="min-w-[130px]">
                      <div className="text-sm font-bold text-violet-700 font-mono px-3 py-2.5 bg-violet-100 rounded-lg border border-violet-300 text-center">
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
                className={`w-full mb-4 px-4 py-3 rounded-xl border cursor-pointer flex items-center justify-between transition-colors ${
                  showPlaceholders
                    ? 'border-blue-300 bg-blue-50'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Code2 size={14} className="text-blue-600" />
                  <span className="text-xs font-semibold text-slate-600">Available Placeholders</span>
                </div>
                <span className="text-[11px] text-slate-400">{showPlaceholders ? 'Hide' : 'Show'}</span>
              </button>

              {showPlaceholders && (
                <div className="mb-5 p-4 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="grid grid-cols-2 gap-2">
                    {PLACEHOLDERS.map(ph => (
                      <div key={ph.tag} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200">
                        <code className="text-[10px] font-bold text-blue-600 font-mono whitespace-nowrap">{ph.tag}</code>
                        <span className="text-slate-300 text-[10px]">→</span>
                        <span className="text-[10px] text-slate-600 font-mono">{ph.example}</span>
                        <span className="text-[10px] text-slate-400 ml-auto">{ph.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Patterns list */}
              <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200">
                Patterns ({patterns.length})
              </p>

              <div className="flex flex-col gap-3 mb-5">
                {patterns.map((pattern, index) => {
                  const isEditing = editingIndex === index;
                  const preview = generatePreview(pattern.pattern);

                  return (
                    <div
                      key={pattern.code}
                      className={`rounded-xl overflow-hidden transition-all ${
                        pattern.is_default
                          ? 'border-2 border-violet-300 bg-violet-50/50'
                          : isEditing
                          ? 'border border-blue-300 bg-blue-50/30'
                          : 'border border-slate-200 bg-white'
                      }`}
                    >
                      {/* Pattern row */}
                      <div className="flex items-center gap-3 p-4">
                        {/* Default star */}
                        <button
                          type="button"
                          onClick={() => handleSetDefault(pattern.code)}
                          title={pattern.is_default ? 'Default pattern' : 'Set as default'}
                          className={`w-8 h-8 rounded-lg border-none flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                            pattern.is_default
                              ? 'bg-violet-100'
                              : 'bg-slate-100 hover:bg-violet-100'
                          }`}
                        >
                          {pattern.is_default ? (
                            <CheckCircle2 size={15} className="text-violet-600" />
                          ) : (
                            <Star size={14} className="text-slate-300" />
                          )}
                        </button>

                        {/* Label + pattern info */}
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => setEditingIndex(isEditing ? null : index)}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {pattern.label || 'Untitled pattern'}
                            </span>
                            {pattern.is_default && (
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-violet-200 text-violet-700 uppercase">
                                Default
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="text-[11px] text-slate-400 font-mono">{pattern.pattern}</code>
                            <span className="text-slate-300 text-[10px]">→</span>
                            <span className="text-[11px] font-semibold text-blue-600 font-mono">{preview}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingIndex(isEditing ? null : index)}
                            className={`w-8 h-8 rounded-lg border-none flex items-center justify-center cursor-pointer transition-colors ${
                              isEditing
                                ? 'bg-blue-100 text-blue-600'
                                : 'bg-slate-100 text-slate-400 hover:bg-blue-100 hover:text-blue-600'
                            }`}
                            title="Edit"
                          >
                            <Tag size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemovePattern(index)}
                            disabled={patterns.length <= 1}
                            className={`w-8 h-8 rounded-lg border-none flex items-center justify-center transition-colors ${
                              patterns.length <= 1
                                ? 'bg-slate-50 text-slate-200 cursor-not-allowed'
                                : 'bg-slate-100 text-slate-400 cursor-pointer hover:bg-red-100 hover:text-red-500'
                            }`}
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Expanded edit area */}
                      {isEditing && (
                        <div className="px-4 pb-4 pt-4 border-t border-slate-200">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center gap-1">
                                <Tag size={10} /> Display Label
                              </label>
                              <input
                                type="text"
                                value={pattern.label}
                                onChange={e => handleUpdatePattern(index, 'label', e.target.value)}
                                placeholder="e.g., firstname.lastname"
                                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2 flex items-center gap-1">
                                <Code2 size={10} /> Pattern Template
                              </label>
                              <input
                                type="text"
                                value={pattern.pattern}
                                onChange={e => handleUpdatePattern(index, 'pattern', e.target.value)}
                                placeholder="e.g., {firstName}.{lastName}"
                                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-violet-700 font-mono outline-none focus:border-violet-400"
                              />
                            </div>
                          </div>

                          {/* Live preview */}
                          <div className="mt-3 flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200">
                            <Eye size={12} className="text-slate-400 shrink-0" />
                            <span className="text-xs text-slate-500">Preview:</span>
                            <span className="text-sm font-bold text-blue-600 font-mono">{preview}</span>
                            <span className="text-[10px] text-slate-400 ml-auto">(John Michael Doe)</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add button */}
              <button
                type="button"
                onClick={handleAddPattern}
                className="w-full px-4 py-3.5 rounded-xl border border-dashed border-slate-300 bg-white cursor-pointer flex items-center justify-center gap-2 transition-colors hover:border-violet-400 hover:bg-violet-50"
              >
                <Plus size={15} className="text-slate-400" />
                <span className="text-sm font-semibold text-slate-500">Add Pattern</span>
              </button>

              {/* Messages */}
              {error && (
                <div className="mt-4 px-4 py-3.5 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
                  <AlertCircle size={14} className="text-red-500 shrink-0" />
                  <span className="text-xs text-red-600 font-semibold">{error}</span>
                </div>
              )}

              {success && (
                <div className="mt-4 px-4 py-3.5 rounded-lg bg-green-50 border border-green-200 flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-green-600 shrink-0" />
                  <span className="text-xs text-green-700 font-semibold">{success}</span>
                </div>
              )}

              {/* Help note */}
              <div className="mt-4 flex gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <Info size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-500 leading-relaxed m-0">
                  The <strong className="text-slate-700">default pattern</strong> is auto-selected when creating new accounts.
                  Admins can still choose a different suggestion or type a custom username.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-7 py-5 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <div>
            {hasChanges && (
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white cursor-pointer text-slate-500 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors"
            >
              Close
            </button>

            <button
              onClick={handleSave}
              disabled={saving || loading || patterns.length === 0 || !hasChanges}
              className={`px-7 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 transition-colors ${
                saving || loading || !hasChanges
                  ? 'bg-slate-300 text-white cursor-not-allowed'
                  : 'bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800'
              }`}
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              <Save size={14} />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}