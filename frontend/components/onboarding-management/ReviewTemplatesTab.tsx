'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Loader2,
  ClipboardList,
  X,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Type as TypeIcon,
  AlignLeft,
  Hash,
  Calendar,
  CircleDot,
  CheckSquare,
  Star,
  GripVertical,
  Trash2,
  Copy,
  ChevronUp,
} from 'lucide-react';
import {
  getReviewTemplates,
  createReviewTemplate,
  updateReviewTemplate,
} from '@/services/onboarding-management.service';
import { generateCodeFromName } from './useAutoCode';

const ANSWER_TYPES = [
  { value: 'TEXT', label: 'Short Text', icon: TypeIcon, hint: 'Single line response' },
  { value: 'TEXTAREA', label: 'Long Text', icon: AlignLeft, hint: 'Multi-line response' },
  { value: 'NUMBER', label: 'Number', icon: Hash, hint: 'Numeric input' },
  { value: 'DATE', label: 'Date', icon: Calendar, hint: 'Date picker' },
  { value: 'SINGLE_SELECT', label: 'Single Choice', icon: CircleDot, hint: 'Select one option' },
  { value: 'MULTI_SELECT', label: 'Multiple Choice', icon: CheckSquare, hint: 'Select multiple' },
  { value: 'RATING', label: 'Rating', icon: Star, hint: '1-5 star scale' },
];

const needsOptions = (type: string) => type === 'SINGLE_SELECT' || type === 'MULTI_SELECT';

export default function ReviewTemplatesTab() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fCodeManual, setFCodeManual] = useState(false);
  const [fDesc, setFDesc] = useState('');
  const [fTriggerDays, setFTriggerDays] = useState(30);
  const [fTriggerType, setFTriggerType] = useState('AFTER_DAYS');
  const [fIsMandatory, setFIsMandatory] = useState(true);
  const [fQuestions, setFQuestions] = useState<any[]>([]);
  const [expandedQuestionIdx, setExpandedQuestionIdx] = useState<number | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await getReviewTemplates();
      const templatesData = Array.isArray(res) ? res : res?.data || [];
      setTemplates(templatesData);
    } catch (err) {
      console.error(err);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFNameChange = (val: string) => {
    setFName(val);
    if (!fCodeManual) setFCode(generateCodeFromName(val));
  };

  const handleFCodeChange = (val: string) => {
    setFCode(val.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
    setFCodeManual(true);
  };

  const getAnswerTypeConfig = (type: string) =>
    ANSWER_TYPES.find((t) => t.value === type) || ANSWER_TYPES[0];

  const openCreate = () => {
    setEditingTemplate(null);
    setFCode('');
    setFName('');
    setFCodeManual(false);
    setFDesc('');
    setFTriggerDays(30);
    setFTriggerType('AFTER_DAYS');
    setFIsMandatory(true);
    setFQuestions([]);
    setExpandedQuestionIdx(null);
    setModalOpen(true);
  };

  const openEdit = (tmpl: any) => {
    setEditingTemplate(tmpl);
    setFCode(tmpl.code);
    setFName(tmpl.name);
    setFCodeManual(true);
    setFDesc(tmpl.description || '');
    setFTriggerDays(tmpl.trigger_after_days);
    setFTriggerType(tmpl.trigger_type || 'AFTER_DAYS');
    setFIsMandatory(tmpl.is_mandatory);
    setFQuestions(
      (tmpl.review_template_questions || []).map((q: any) => ({
        question: q.question,
        answer_type: q.answer_type,
        is_required: q.is_required,
        sequence_no: q.sequence_no,
        help_text: q.help_text || '',
        options: (q.review_template_question_options || []).map((o: any) => ({
          option_value: o.option_value,
          option_label: o.option_label,
          display_order: o.display_order,
        })),
      })),
    );
    setExpandedQuestionIdx(null);
    setModalOpen(true);
  };

  const addQuestion = () => {
    const newIdx = fQuestions.length;
    setFQuestions([
      ...fQuestions,
      {
        question: '',
        answer_type: 'TEXT',
        is_required: true,
        sequence_no: fQuestions.length + 1,
        help_text: '',
        options: [],
      },
    ]);
    setExpandedQuestionIdx(newIdx);
  };

  const duplicateQuestion = (idx: number) => {
    const q = fQuestions[idx];
    const newQ = { ...q, question: `${q.question} (copy)`, options: [...(q.options || [])] };
    const newQuestions = [...fQuestions];
    newQuestions.splice(idx + 1, 0, newQ);
    setFQuestions(newQuestions.map((q, i) => ({ ...q, sequence_no: i + 1 })));
    setExpandedQuestionIdx(idx + 1);
  };

  const removeQuestion = (idx: number) => {
    setFQuestions(
      fQuestions
        .filter((_, i) => i !== idx)
        .map((q, i) => ({ ...q, sequence_no: i + 1 })),
    );
    if (expandedQuestionIdx === idx) setExpandedQuestionIdx(null);
    else if (expandedQuestionIdx !== null && expandedQuestionIdx > idx) {
      setExpandedQuestionIdx(expandedQuestionIdx - 1);
    }
  };

  const moveQuestion = (idx: number, direction: 'up' | 'down') => {
    const arr = [...fQuestions];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= arr.length) return;
    [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
    setFQuestions(arr.map((q, i) => ({ ...q, sequence_no: i + 1 })));
    setExpandedQuestionIdx(swapIdx);
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    setFQuestions(
      fQuestions.map((q, i) => {
        if (i !== idx) return q;
        const updated = { ...q, [field]: value };
        if (field === 'answer_type' && !needsOptions(value)) {
          updated.options = [];
        }
        return updated;
      }),
    );
  };

  const addOption = (qIdx: number) => {
    const q = fQuestions[qIdx];
    const newOrder = (q.options || []).length + 1;
    updateQuestion(qIdx, 'options', [
      ...(q.options || []),
      { option_value: `option_${newOrder}`, option_label: '', display_order: newOrder },
    ]);
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    const q = fQuestions[qIdx];
    updateQuestion(
      qIdx,
      'options',
      (q.options || [])
        .filter((_: any, i: number) => i !== oIdx)
        .map((o: any, i: number) => ({ ...o, display_order: i + 1 })),
    );
  };

  const updateOption = (qIdx: number, oIdx: number, field: string, value: any) => {
    const q = fQuestions[qIdx];
    updateQuestion(
      qIdx,
      'options',
      (q.options || []).map((o: any, i: number) =>
        i === oIdx ? { ...o, [field]: value } : o,
      ),
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {
        code: fCode,
        name: fName,
        description: fDesc,
        trigger_after_days: fTriggerDays,
        trigger_type: fTriggerType,
        is_mandatory: fIsMandatory,
        questions: fQuestions
          .filter((q) => q.question)
          .map((q, i) => ({
            ...q,
            sequence_no: i + 1,
            options: needsOptions(q.answer_type)
              ? (q.options || []).filter((o: any) => o.option_label)
              : undefined,
          })),
      };
      if (editingTemplate) await updateReviewTemplate(editingTemplate.id, payload);
      else await createReviewTemplate(payload);
      setModalOpen(false);
      loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const safeTemplates = Array.isArray(templates) ? templates : [];

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px', gap: '12px', color: '#64748b' }}>
        <Loader2 size={20} className="animate-spin" />
        <span style={{ fontSize: '14px' }}>Loading review templates...</span>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ClipboardList size={18} color="#d97706" />
          </div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>Review Templates</h2>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>Create review forms with questions for onboarding evaluations</p>
          </div>
        </div>
        <button onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '8px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
          <Plus size={14} /> Create Template
        </button>
      </div>

      {/* Empty state */}
      {safeTemplates.length === 0 ? (
        <div style={{ padding: '60px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <ClipboardList size={40} color="#cbd5e1" style={{ margin: '0 auto 12px' }} />
          <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '0 0 4px' }}>No review templates yet</p>
          <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Create your first review template to get started</p>
        </div>
      ) : (
        safeTemplates.map((tmpl) => {
          const isExpanded = expandedId === tmpl.id;
          const questions = tmpl.review_template_questions || [];

          return (
            <div key={tmpl.id} style={{ marginBottom: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <div onClick={() => setExpandedId(isExpanded ? null : tmpl.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', cursor: 'pointer', backgroundColor: isExpanded ? '#f8fafc' : '#fff', transition: 'background-color 0.15s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {isExpanded ? <ChevronDown size={16} color="#64748b" /> : <ChevronRight size={16} color="#64748b" />}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>{tmpl.name}</span>
                      <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: '600', padding: '2px 6px', backgroundColor: '#f1f5f9', borderRadius: '4px', color: '#64748b' }}>{tmpl.code}</span>
                      <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px', backgroundColor: tmpl.is_active ? '#dcfce7' : '#fee2e2', color: tmpl.is_active ? '#16a34a' : '#dc2626' }}>{tmpl.is_active ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Trigger: {tmpl.trigger_after_days} days</span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>{questions.length} question{questions.length !== 1 ? 's' : ''}</span>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: tmpl.is_mandatory ? '#dc2626' : '#64748b' }}>{tmpl.is_mandatory ? 'Mandatory' : 'Optional'}</span>
                    </div>
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); openEdit(tmpl); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#dbeafe', cursor: 'pointer' }}>
                  <Edit2 size={14} color="#2563eb" />
                </button>
              </div>

              {isExpanded && questions.length > 0 && (
                <div style={{ borderTop: '1px solid #e2e8f0', padding: '16px 20px' }}>
                  {questions.map((q: any, qIdx: number) => {
                    const config = getAnswerTypeConfig(q.answer_type);
                    const Icon = config.icon;
                    return (
                      <div key={q.id} style={{ display: 'flex', gap: '12px', marginBottom: '10px', padding: '12px 14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <span style={{ fontSize: '12px', fontWeight: '700', color: '#2563eb' }}>{q.sequence_no}</span>
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#0f172a', lineHeight: '1.4' }}>{q.question}</p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#dbeafe', color: '#2563eb' }}>
                              <Icon size={10} />{config.label}
                            </span>
                            {q.is_required && <span style={{ fontSize: '10px', fontWeight: '700', padding: '3px 8px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#dc2626' }}>Required</span>}
                            {q.help_text && <span style={{ fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '3px' }}><HelpCircle size={10} />{q.help_text}</span>}
                          </div>
                          {q.review_template_question_options?.length > 0 && (
                            <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                              {q.review_template_question_options.map((o: any) => (
                                <span key={o.id} style={{ fontSize: '11px', padding: '3px 10px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569', fontWeight: '500' }}>{o.option_label}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isExpanded && questions.length === 0 && (
                <div style={{ borderTop: '1px solid #e2e8f0', padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>No questions configured</div>
              )}
            </div>
          );
        })
      )}

      {/* ========== CREATE / EDIT MODAL ========== */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '16px', width: '860px', maxWidth: '95%', maxHeight: '95vh', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.25)', display: 'flex', flexDirection: 'column' }}>
            
            {/* Modal header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #e2e8f0', flexShrink: 0, backgroundColor: '#fafafa' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>
                  {editingTemplate ? 'Edit Review Template' : 'Create Review Template'}
                </h3>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>
                  Design a questionnaire for onboarding reviews
                </p>
              </div>
              <button onClick={() => setModalOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer', transition: 'all 0.15s' }}>
                <X size={18} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Modal body */}
            <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
              
              {/* Template Settings Section */}
              <div style={{ marginBottom: '32px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 16px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Template Settings
                </h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Template Name <span style={{ color: '#dc2626' }}>*</span></label>
                    <input
                      type="text"
                      value={fName}
                      onChange={(e) => handleFNameChange(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', transition: 'border-color 0.15s', boxSizing: 'border-box' }}
                      placeholder="e.g. 30 Day Performance Review"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Code <span style={{ fontSize: '11px', fontWeight: '400', color: '#94a3b8' }}>(auto-generated)</span></label>
                    <input
                      type="text"
                      value={fCode}
                      onChange={(e) => handleFCodeChange(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', fontFamily: 'monospace', backgroundColor: fCodeManual ? '#fff' : '#f9fafb', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Description <span style={{ fontSize: '11px', fontWeight: '400', color: '#94a3b8' }}>(optional)</span></label>
                  <input
                    type="text"
                    value={fDesc}
                    onChange={(e) => setFDesc(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                    placeholder="Brief description of this review template"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Trigger After (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={fTriggerDays}
                      onChange={(e) => setFTriggerDays(parseInt(e.target.value) || 30)}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Trigger Type</label>
                    <select
                      value={fTriggerType}
                      onChange={(e) => setFTriggerType(e.target.value)}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' }}
                    >
                      <option value="AFTER_DAYS">After Days</option>
                      <option value="ON_COMPLETION">On Completion</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>Required</label>
                    <select
                      value={fIsMandatory ? 'true' : 'false'}
                      onChange={(e) => setFIsMandatory(e.target.value === 'true')}
                      style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' }}
                    >
                      <option value="true">Yes - Mandatory</option>
                      <option value="false">No - Optional</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Questions Section */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Questions ({fQuestions.length})
                  </h4>
                  <button
                    onClick={addQuestion}
                    type="button"
                    style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '600', border: 'none', cursor: 'pointer' }}
                  >
                    <Plus size={14} /> Add Question
                  </button>
                </div>

                {fQuestions.length === 0 ? (
                  <div style={{ padding: '48px 24px', textAlign: 'center', backgroundColor: '#f9fafb', borderRadius: '12px', border: '2px dashed #e2e8f0' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                      <ClipboardList size={24} color="#94a3b8" />
                    </div>
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#475569', margin: '0 0 4px' }}>No questions added yet</p>
                    <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Click "Add Question" to start building your review form</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {fQuestions.map((q, qIdx) => {
                      const isExpanded = expandedQuestionIdx === qIdx;
                      const typeConfig = getAnswerTypeConfig(q.answer_type);
                      const TypeIcon = typeConfig.icon;

                      return (
                        <div
                          key={qIdx}
                          style={{
                            backgroundColor: '#fff',
                            borderRadius: '12px',
                            border: isExpanded ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                            overflow: 'hidden',
                            transition: 'all 0.15s',
                          }}
                        >
                          {/* Question Header (Collapsed View) */}
                          <div
                            onClick={() => setExpandedQuestionIdx(isExpanded ? null : qIdx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '14px 16px',
                              cursor: 'pointer',
                              backgroundColor: isExpanded ? '#eff6ff' : '#fff',
                              transition: 'background-color 0.15s',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8' }}>
                              <GripVertical size={16} />
                              <span style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700' }}>
                                {qIdx + 1}
                              </span>
                            </div>
                            
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {q.question || <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Untitled Question</span>}
                              </p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#64748b' }}>
                                  <TypeIcon size={12} /> {typeConfig.label}
                                </span>
                                {q.is_required && (
                                  <span style={{ fontSize: '10px', fontWeight: '700', color: '#dc2626' }}>Required</span>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => moveQuestion(qIdx, 'up')}
                                disabled={qIdx === 0}
                                style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: qIdx === 0 ? '#f1f5f9' : '#e2e8f0', cursor: qIdx === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: qIdx === 0 ? 0.5 : 1 }}
                              >
                                <ChevronUp size={14} color="#64748b" />
                              </button>
                              <button
                                onClick={() => moveQuestion(qIdx, 'down')}
                                disabled={qIdx === fQuestions.length - 1}
                                style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: qIdx === fQuestions.length - 1 ? '#f1f5f9' : '#e2e8f0', cursor: qIdx === fQuestions.length - 1 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: qIdx === fQuestions.length - 1 ? 0.5 : 1 }}
                              >
                                <ChevronDown size={14} color="#64748b" />
                              </button>
                              <button
                                onClick={() => duplicateQuestion(qIdx)}
                                style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#e0f2fe', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Duplicate"
                              >
                                <Copy size={13} color="#0284c7" />
                              </button>
                              <button
                                onClick={() => removeQuestion(qIdx)}
                                style={{ width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fee2e2', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                title="Delete"
                              >
                                <Trash2 size={13} color="#dc2626" />
                              </button>
                            </div>

                            <ChevronDown size={18} color="#64748b" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
                          </div>

                          {/* Question Details (Expanded View) */}
                          {isExpanded && (
                            <div style={{ padding: '20px', borderTop: '1px solid #e2e8f0', backgroundColor: '#fafafa' }}>
                              {/* Question Text */}
                              <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                  Question Text <span style={{ color: '#dc2626' }}>*</span>
                                </label>
                                <input
                                  type="text"
                                  value={q.question}
                                  onChange={(e) => updateQuestion(qIdx, 'question', e.target.value)}
                                  style={{ width: '100%', padding: '12px 14px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '14px', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                                  placeholder="Enter your question here..."
                                  autoFocus
                                />
                              </div>

                              {/* Answer Type Selection */}
                              <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '10px' }}>
                                  Answer Type
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                                  {ANSWER_TYPES.map((at) => {
                                    const AtIcon = at.icon;
                                    const isSelected = q.answer_type === at.value;
                                    return (
                                      <button
                                        key={at.value}
                                        type="button"
                                        onClick={() => updateQuestion(qIdx, 'answer_type', at.value)}
                                        style={{
                                          display: 'flex',
                                          flexDirection: 'column',
                                          alignItems: 'center',
                                          gap: '6px',
                                          padding: '12px 8px',
                                          borderRadius: '10px',
                                          border: isSelected ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                                          backgroundColor: isSelected ? '#eff6ff' : '#fff',
                                          cursor: 'pointer',
                                          transition: 'all 0.15s',
                                        }}
                                      >
                                        <AtIcon size={18} color={isSelected ? '#3b82f6' : '#64748b'} />
                                        <span style={{ fontSize: '11px', fontWeight: isSelected ? '700' : '500', color: isSelected ? '#1d4ed8' : '#475569' }}>
                                          {at.label}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                                <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#64748b' }}>
                                  {typeConfig.hint}
                                </p>
                              </div>

                              {/* Options for Single/Multi Select */}
                              {needsOptions(q.answer_type) && (
                                <div style={{ marginBottom: '20px', padding: '16px', backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}>
                                      Answer Options
                                    </label>
                                    <button
                                      onClick={() => addOption(qIdx)}
                                      type="button"
                                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '6px', backgroundColor: '#f1f5f9', color: '#475569', fontSize: '12px', fontWeight: '600', border: 'none', cursor: 'pointer' }}
                                    >
                                      <Plus size={12} /> Add Option
                                    </button>
                                  </div>

                                  {(q.options || []).length === 0 ? (
                                    <p style={{ margin: 0, padding: '12px', backgroundColor: '#fffbeb', borderRadius: '6px', fontSize: '12px', color: '#b45309', fontWeight: '500' }}>
                                      Add at least one option for respondents to choose from
                                    </p>
                                  ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                      {(q.options || []).map((opt: any, oIdx: number) => (
                                        <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                          <span style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: '700', color: '#64748b', flexShrink: 0 }}>
                                            {oIdx + 1}
                                          </span>
                                          <input
                                            type="text"
                                            value={opt.option_label}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              updateOption(qIdx, oIdx, 'option_label', val);
                                              // Auto-generate value from label if empty
                                              if (!opt.option_value || opt.option_value.startsWith('option_')) {
                                                updateOption(qIdx, oIdx, 'option_value', val.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30) || `option_${oIdx + 1}`);
                                              }
                                            }}
                                            style={{ flex: 1, padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                                            placeholder={`Option ${oIdx + 1}`}
                                          />
                                          <button
                                            onClick={() => removeOption(qIdx, oIdx)}
                                            type="button"
                                            style={{ width: '32px', height: '32px', borderRadius: '6px', border: 'none', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                                          >
                                            <X size={14} color="#dc2626" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Additional Settings */}
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                <div>
                                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                    Help Text <span style={{ fontSize: '11px', fontWeight: '400', color: '#94a3b8' }}>(optional)</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={q.help_text}
                                    onChange={(e) => updateQuestion(qIdx, 'help_text', e.target.value)}
                                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '13px', color: '#0f172a', outline: 'none', boxSizing: 'border-box' }}
                                    placeholder="Additional guidance for respondent"
                                  />
                                </div>
                                <div>
                                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' }}>
                                    Required
                                  </label>
                                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', backgroundColor: q.is_required ? '#fef2f2' : '#fff' }}>
                                    <input
                                      type="checkbox"
                                      checked={q.is_required}
                                      onChange={(e) => updateQuestion(qIdx, 'is_required', e.target.checked)}
                                      style={{ width: '16px', height: '16px', accentColor: '#dc2626' }}
                                    />
                                    <span style={{ fontSize: '13px', fontWeight: '500', color: q.is_required ? '#dc2626' : '#64748b' }}>
                                      {q.is_required ? 'This question is required' : 'Optional question'}
                                    </span>
                                  </label>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Modal footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderTop: '1px solid #e2e8f0', flexShrink: 0, backgroundColor: '#fafafa' }}>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {fQuestions.length > 0 && (
                  <span>{fQuestions.filter(q => q.question).length} question{fQuestions.filter(q => q.question).length !== 1 ? 's' : ''} configured</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setModalOpen(false)}
                  style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: '#fff', color: '#374151', fontSize: '14px', fontWeight: '600', border: '1px solid #d1d5db', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !fCode || !fName}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '8px',
                    backgroundColor: saving || !fCode || !fName ? '#94a3b8' : '#0a0f1a',
                    color: '#fff',
                    fontSize: '14px',
                    fontWeight: '600',
                    border: 'none',
                    cursor: saving || !fCode || !fName ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {editingTemplate ? 'Save Changes' : 'Create Template'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}