'use client';

import { useState } from 'react';
import {
  X, ClipboardList, ChevronDown, ChevronRight,
  CheckCircle2, HelpCircle, Info, CalendarRange, ListChecks,
  Type as TypeIcon, AlignLeft, Hash, Calendar as CalIcon,
  CircleDot, CheckSquare, Star, Layers,
} from 'lucide-react';

const ANSWER_TYPE_ICONS: Record<string, any> = {
  TEXT: TypeIcon, TEXTAREA: AlignLeft, NUMBER: Hash, DATE: CalIcon,
  SINGLE_SELECT: CircleDot, MULTI_SELECT: CheckSquare, RATING: Star,
};

export interface QuestionMapping {
  question_id: string;
  link_type: 'program' | 'task';
  responding_program_task_type_id: string;
}

export interface LinkedReview {
  review_template_id: string;
  link_scope: 'program' | 'task' | 'mixed';
  linked_task_type_id: string;
  question_task_mappings: QuestionMapping[];
}

interface ProgramReviewLinkerProps {
  programName: string;
  reviewTemplates: any[];
  linkedReviews: LinkedReview[];
  onLinkedReviewsChange: (reviews: LinkedReview[]) => void;
  programTasks: Array<{ task_type_id: string }>;
  getTaskName: (typeId: string) => string;
}

export default function ProgramReviewLinker({
  programName,
  reviewTemplates,
  linkedReviews,
  onLinkedReviewsChange,
  programTasks,
  getTaskName,
}: ProgramReviewLinkerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const availableTemplates = reviewTemplates.filter(
    rt => rt.is_active && !linkedReviews.some(lr => lr.review_template_id === rt.id),
  );

  const activeProgramTasks = programTasks.filter(t => t.task_type_id);

  const addReviewTemplate = (templateId: string) => {
    const tmpl = reviewTemplates.find(rt => rt.id === templateId);
    if (!tmpl) return;
    const questions = tmpl.review_template_questions || [];
    onLinkedReviewsChange([
      ...linkedReviews,
      {
        review_template_id: templateId,
        link_scope: 'program',
        linked_task_type_id: '',
        question_task_mappings: questions.map((q: any) => ({
          question_id: q.id,
          link_type: 'program' as const,
          responding_program_task_type_id: '',
        })),
      },
    ]);
    setExpandedId(templateId);
  };

  const removeReview = (templateId: string) => {
    onLinkedReviewsChange(linkedReviews.filter(lr => lr.review_template_id !== templateId));
  };

  // Bulk apply: set all questions to program level
  const bulkSetProgram = (templateId: string) => {
    onLinkedReviewsChange(linkedReviews.map(lr => {
      if (lr.review_template_id !== templateId) return lr;
      return {
        ...lr,
        link_scope: 'program',
        linked_task_type_id: '',
        question_task_mappings: lr.question_task_mappings.map(qm => ({
          ...qm,
          link_type: 'program' as const,
          responding_program_task_type_id: '',
        })),
      };
    }));
  };

  // Bulk apply: set all questions to a specific task
  const bulkSetTask = (templateId: string, taskTypeId: string) => {
    onLinkedReviewsChange(linkedReviews.map(lr => {
      if (lr.review_template_id !== templateId) return lr;
      return {
        ...lr,
        link_scope: 'task',
        linked_task_type_id: taskTypeId,
        question_task_mappings: lr.question_task_mappings.map(qm => ({
          ...qm,
          link_type: 'task' as const,
          responding_program_task_type_id: taskTypeId,
        })),
      };
    }));
  };

  // Per-question update
  const updateQuestionMapping = (
    templateId: string,
    questionId: string,
    linkType: 'program' | 'task',
    taskTypeId: string,
  ) => {
    onLinkedReviewsChange(linkedReviews.map(lr => {
      if (lr.review_template_id !== templateId) return lr;
      const updatedMappings = lr.question_task_mappings.map(qm =>
        qm.question_id === questionId
          ? { ...qm, link_type: linkType, responding_program_task_type_id: linkType === 'program' ? '' : taskTypeId }
          : qm,
      );

      // Recalculate scope
      const allProgram = updatedMappings.every(qm => qm.link_type === 'program');
      const allSameTask = updatedMappings.every(qm => qm.link_type === 'task' && qm.responding_program_task_type_id === updatedMappings[0]?.responding_program_task_type_id);
      let newScope: 'program' | 'task' | 'mixed' = 'mixed';
      if (allProgram) newScope = 'program';
      else if (allSameTask) newScope = 'task';

      return {
        ...lr,
        link_scope: newScope,
        linked_task_type_id: allSameTask ? updatedMappings[0]?.responding_program_task_type_id || '' : '',
        question_task_mappings: updatedMappings,
      };
    }));
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', border: '1px solid #d1d5db', borderRadius: '8px',
    padding: '10px 12px', fontSize: '13px', fontWeight: '500',
    color: '#000', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box',
  };

  const getScopeLabel = (scope: string) => {
    if (scope === 'program') return { label: 'Program', color: '#7c3aed', bg: '#ede9fe', icon: CalendarRange };
    if (scope === 'task') return { label: 'Task', color: '#16a34a', bg: '#dcfce7', icon: ListChecks };
    return { label: 'Mixed', color: '#d97706', bg: '#fef3c7', icon: Layers };
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>Review Templates — {programName}</h4>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#94a3b8' }}>Link reviews at program or task level — configure each question individually or in bulk</p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '12px 16px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', marginBottom: '16px' }}>
        <Info size={14} color="#2563eb" style={{ marginTop: '1px', flexShrink: 0 }} />
        <div style={{ fontSize: '12px', color: '#1e40af', lineHeight: '1.5' }}>
          <p style={{ margin: '0 0 4px' }}>Use the <strong>bulk buttons</strong> to set all questions to Program or Task level at once. Then override individual questions as needed. Questions set to <strong>Program</strong> are evaluated at the program level. Questions set to <strong>Task</strong> are triggered after the linked task completes.</p>
        </div>
      </div>

      {availableTemplates.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <select onChange={e => { if (e.target.value) addReviewTemplate(e.target.value); e.target.value = ''; }} style={{ ...inputStyle, maxWidth: '400px' }}>
            <option value="">+ Add a review template...</option>
            {availableTemplates.map(rt => (
              <option key={rt.id} value={rt.id}>{rt.name} ({rt.review_template_questions?.length || 0} questions, trigger: {rt.trigger_after_days}d)</option>
            ))}
          </select>
        </div>
      )}

      {linkedReviews.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #d1d5db' }}>
          <ClipboardList size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', margin: '0 0 4px' }}>No review templates linked</p>
          <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>{availableTemplates.length > 0 ? 'Select a template above' : 'Create review templates first'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '12px' }}>
          {linkedReviews.map(lr => {
            const tmpl = reviewTemplates.find(rt => rt.id === lr.review_template_id);
            if (!tmpl) return null;
            const isExpanded = expandedId === lr.review_template_id;
            const questions = tmpl.review_template_questions || [];
            const scopeInfo = getScopeLabel(lr.link_scope);
            const ScopeIcon = scopeInfo.icon;
            const programCount = lr.question_task_mappings.filter(qm => qm.link_type === 'program').length;
            const taskCount = lr.question_task_mappings.filter(qm => qm.link_type === 'task' && qm.responding_program_task_type_id).length;

            return (
              <div key={lr.review_template_id} style={{ borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#fff', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                {/* Header */}
                <div onClick={() => setExpandedId(isExpanded ? null : lr.review_template_id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', cursor: 'pointer', backgroundColor: isExpanded ? '#f8fafc' : '#fff', transition: 'background-color 0.15s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {isExpanded ? <ChevronDown size={16} color="#64748b" /> : <ChevronRight size={16} color="#64748b" />}
                    <ClipboardList size={16} color="#d97706" />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>{tmpl.name}</span>
                        <span style={{ fontSize: '10px', fontFamily: 'monospace', fontWeight: '600', padding: '2px 6px', backgroundColor: '#f1f5f9', borderRadius: '4px', color: '#64748b' }}>{tmpl.code}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', padding: '2px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', backgroundColor: scopeInfo.bg, color: scopeInfo.color }}>
                          <ScopeIcon size={9} /> {scopeInfo.label}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px' }}>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>{questions.length} questions</span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>Trigger: {tmpl.trigger_after_days}d</span>
                        {programCount > 0 && <span style={{ fontSize: '11px', color: '#7c3aed', fontWeight: '600' }}>{programCount} program</span>}
                        {taskCount > 0 && <span style={{ fontSize: '11px', color: '#16a34a', fontWeight: '600' }}>{taskCount} task</span>}
                      </div>
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); removeReview(lr.review_template_id); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', borderRadius: '6px', border: 'none', backgroundColor: '#fee2e2', cursor: 'pointer' }}><X size={12} color="#dc2626" /></button>
                </div>

                {/* Expanded */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid #e2e8f0', padding: '16px' }}>
                    {/* Bulk actions */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', marginRight: '4px' }}>Bulk:</span>
                      <button type="button" onClick={() => bulkSetProgram(lr.review_template_id)}
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #d1d5db', backgroundColor: '#fff', fontSize: '11px', fontWeight: '600', color: '#7c3aed', cursor: 'pointer' }}>
                        <CalendarRange size={11} /> All → Program
                      </button>
                      <select
                        onChange={e => { if (e.target.value) bulkSetTask(lr.review_template_id, e.target.value); e.target.value = ''; }}
                        style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '6px 8px', fontSize: '11px', fontWeight: '600', color: '#16a34a', cursor: 'pointer', backgroundColor: '#fff', outline: 'none' }}>
                        <option value="">All → Task...</option>
                        {activeProgramTasks.map((t, tIdx) => (
                          <option key={`bulk-${lr.review_template_id}-${tIdx}`} value={t.task_type_id}>{getTaskName(t.task_type_id)}</option>
                        ))}
                      </select>
                    </div>

                    {/* Per-question rows */}
                    {questions.length > 0 ? (
                      <div style={{ display: 'grid', gap: '6px' }}>
                        {questions.map((q: any) => {
                          const mapping = lr.question_task_mappings.find(qm => qm.question_id === q.id);
                          const linkType = mapping?.link_type || 'program';
                          const mappedTaskId = mapping?.responding_program_task_type_id || '';
                          const AtIcon = ANSWER_TYPE_ICONS[q.answer_type] || TypeIcon;
                          const isProgram = linkType === 'program';

                          return (
                            <div key={q.id} style={{
                              display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '10px 12px',
                              backgroundColor: isProgram ? '#faf5ff' : mappedTaskId ? '#f0fdf4' : '#f8fafc',
                              borderRadius: '6px',
                              border: isProgram ? '1px solid #e9d5ff' : mappedTaskId ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                            }}>
                              {/* Question info */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#2563eb', width: '18px', flexShrink: 0 }}>{q.sequence_no}.</span>
                                  <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a', lineHeight: '1.3' }}>{q.question}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '24px', flexWrap: 'wrap' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', fontWeight: '600', padding: '2px 6px', borderRadius: '3px', backgroundColor: '#dbeafe', color: '#2563eb' }}><AtIcon size={9} />{q.answer_type}</span>
                                  {q.is_required && <span style={{ fontSize: '10px', fontWeight: '600', color: '#dc2626' }}>Required</span>}
                                  {q.help_text && <span style={{ fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '2px' }}><HelpCircle size={9} />{q.help_text}</span>}
                                </div>
                              </div>

                              {/* Link controls */}
                              <div style={{ width: '220px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {/* Scope toggle */}
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  <button type="button" onClick={() => updateQuestionMapping(lr.review_template_id, q.id, 'program', '')}
                                    style={{
                                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px',
                                      padding: '5px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer',
                                      border: isProgram ? '2px solid #7c3aed' : '1px solid #d1d5db',
                                      backgroundColor: isProgram ? '#faf5ff' : '#fff',
                                      color: isProgram ? '#7c3aed' : '#94a3b8',
                                    }}>
                                    <CalendarRange size={10} /> Program
                                  </button>
                                  <button type="button" onClick={() => updateQuestionMapping(lr.review_template_id, q.id, 'task', mappedTaskId || (activeProgramTasks[0]?.task_type_id || ''))}
                                    style={{
                                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px',
                                      padding: '5px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: '700', cursor: 'pointer',
                                      border: !isProgram ? '2px solid #16a34a' : '1px solid #d1d5db',
                                      backgroundColor: !isProgram ? '#f0fdf4' : '#fff',
                                      color: !isProgram ? '#16a34a' : '#94a3b8',
                                    }}>
                                    <ListChecks size={10} /> Task
                                  </button>
                                </div>

                                {/* Task selector (only when task scope) */}
                                {!isProgram && (
                                  <select value={mappedTaskId} onChange={e => updateQuestionMapping(lr.review_template_id, q.id, 'task', e.target.value)}
                                    style={{ width: '100%', border: mappedTaskId ? '1px solid #86efac' : '1px solid #d1d5db', borderRadius: '4px', padding: '5px 6px', fontSize: '10px', fontWeight: '500', color: '#000', outline: 'none', backgroundColor: mappedTaskId ? '#f0fdf4' : '#fff', cursor: 'pointer' }}>
                                    <option value="">— Select task —</option>
                                    {activeProgramTasks.map((t, tIdx) => (
                                      <option key={`qmap-${q.id}-${tIdx}`} value={t.task_type_id}>{getTaskName(t.task_type_id)}</option>
                                    ))}
                                  </select>
                                )}

                                {/* Status indicator */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <CheckCircle2 size={10} color={isProgram ? '#7c3aed' : mappedTaskId ? '#16a34a' : '#94a3b8'} />
                                  <span style={{ fontSize: '9px', fontWeight: '600', color: isProgram ? '#7c3aed' : mappedTaskId ? '#16a34a' : '#94a3b8' }}>
                                    {isProgram ? 'Program level' : mappedTaskId ? `→ ${getTaskName(mappedTaskId)}` : 'Select a task'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', padding: '16px', margin: 0 }}>No questions in this template</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}