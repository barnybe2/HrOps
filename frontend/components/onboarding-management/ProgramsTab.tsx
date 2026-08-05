'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Plus, Edit2, Loader2, CalendarRange, ChevronRight, ChevronDown,
  X, Clock, FileText, Flag, User, Maximize2, ClipboardList, Copy,
  GitBranch, Eye, AlertTriangle, CheckCircle2, Info, Shield,
  ArrowUpCircle, Users,
} from 'lucide-react';
import {
  getPrograms, createProgram, updateProgram, getDropdownOptions,
  getReviewTemplates, validateProgram, createNewVersion, cloneProgram,
  previewProgram,
} from '@/services/onboarding-management.service';
import { generateCodeFromName } from './useAutoCode';
import TaskPlanner from './TaskPlanner';
import ProgramReviewLinker from './ProgramReviewLinker';

const GANTT_COLORS = [
  '#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
  '#ef4444', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e',
];

export default function ProgramsTab() {
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dropdownOpts, setDropdownOpts] = useState<any>({});
  const [reviewTemplates, setReviewTemplates] = useState<any[]>([]);

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [modalStep, setModalStep] = useState<'details' | 'planner' | 'reviews'>('details');
  const [validationResult, setValidationResult] = useState<any>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Clone modal
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloneSource, setCloneSource] = useState<any>(null);
  const [cloneCode, setCloneCode] = useState('');
  const [cloneName, setCloneName] = useState('');
  const [cloneCodeManual, setCloneCodeManual] = useState(false);
  const [cloneDesc, setCloneDesc] = useState('');
  const [isCloning, setIsCloning] = useState(false);

  // Preview modal
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewProgramId, setPreviewProgramId] = useState('');
  const [previewHireDate, setPreviewHireDate] = useState('');
  const [previewData, setPreviewData] = useState<any>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Version modal
  const [isCreatingVersion, setIsCreatingVersion] = useState(false);

  // Form fields
  const [fCode, setFCode] = useState('');
  const [fName, setFName] = useState('');
  const [fCodeManual, setFCodeManual] = useState(false);
  const [fDesc, setFDesc] = useState('');
  const [fDuration, setFDuration] = useState(30);
  const [fCoordNodeId, setFCoordNodeId] = useState('');
  const [fCoordEmpId, setFCoordEmpId] = useState('');
  const [fTasks, setFTasks] = useState<any[]>([]);
  const [fDocReqs, setFDocReqs] = useState<any[]>([]);
  const [fIsActive, setFIsActive] = useState(true);
  const [fLinkedReviews, setFLinkedReviews] = useState<any[]>([]);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [progsRes, opts, rtsRes] = await Promise.all([getPrograms(), getDropdownOptions(), getReviewTemplates()]);
      
      const programsData = Array.isArray(progsRes) ? progsRes : progsRes?.data || [];
      const reviewTemplatesData = Array.isArray(rtsRes) ? rtsRes : rtsRes?.data || [];
      
      setPrograms(programsData);
      setDropdownOpts(opts || {});
      setReviewTemplates(reviewTemplatesData);
    } catch (err) {
      console.error(err);
      setPrograms([]);
      setDropdownOpts({});
      setReviewTemplates([]);
    }
    finally { setLoading(false); }
  };

  const handleFNameChange = (val: string) => { setFName(val); if (!fCodeManual) setFCode(generateCodeFromName(val)); };
  const handleFCodeChange = (val: string) => { setFCode(val.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setFCodeManual(true); };

  const getTaskTypeObj = useCallback((typeId: string) => (dropdownOpts.taskTypes || []).find((x: any) => x.id === typeId), [dropdownOpts.taskTypes]);
  const getTaskName = useCallback((typeId: string) => getTaskTypeObj(typeId)?.name || 'Untitled', [getTaskTypeObj]);
  const getTaskDefaultDays = useCallback((typeId: string): number => {
    const tt = getTaskTypeObj(typeId);
    if (!tt) return 3;
    if (tt.default_due_days > 0) return tt.default_due_days;
    return Math.max(1, Math.ceil((Number(tt.estimated_hours) || 1) / 8));
  }, [getTaskTypeObj]);

  const openCreate = () => {
    setEditingProgram(null); setFCode(''); setFName(''); setFCodeManual(false); setFDesc('');
    setFDuration(30); setFCoordNodeId(''); setFCoordEmpId('');
    setFTasks([]); setFDocReqs([]); setFIsActive(true); setFLinkedReviews([]);
    setValidationResult(null); setModalStep('details'); setModalOpen(true);
  };

  const openEdit = (prog: any) => {
    setEditingProgram(prog); setFCode(prog.code); setFName(prog.name); setFCodeManual(true);
    setFDesc(prog.description || ''); setFDuration(prog.duration_days);
    setFCoordNodeId(prog.onboarding_coordinator_node_id || '');
    setFCoordEmpId(prog.onboarding_coordinator_employee_id || '');
    setFIsActive(prog.is_active);

    const tasks = (prog.onboarding_program_tasks || []).map((pt: any, idx: number) => {
      const dueAfter = pt.due_after_days || 5;
      const ttObj = (dropdownOpts.taskTypes || []).find((x: any) => x.id === pt.task_type_id);
      const defaultDur = ttObj?.default_due_days > 0 ? ttObj.default_due_days : Math.max(1, Math.ceil((Number(ttObj?.estimated_hours) || 1) / 8));
      const dur = Math.min(defaultDur, dueAfter) || defaultDur;
      const start = Math.max(0, dueAfter - dur);
      
      // Extract dependencies from the program task
      const deps = pt.onboarding_program_task_dependencies_onboarding_program_task_dependencies_onboarding_program_task_idToonboarding_program_tasks || [];
      const dependsOnTaskTypeIds = deps.map((d: any) => {
        const dep = prog.onboarding_program_tasks.find((t: any) => t.id === d.depends_on_program_task_id);
        return dep?.task_type_id;
      }).filter(Boolean);
      
      return {
        _idx: idx,
        task_type_id: pt.task_type_id,
        sequence_no: pt.sequence_no,
        start_day: start,
        duration: dur,
        priority_id: pt.priority_id,
        is_mandatory: pt.is_mandatory,
        remarks: pt.remarks || '',
        depends_on_task_type_ids: dependsOnTaskTypeIds,
        dependency_type: deps[0]?.dependency_type || 'FS',
      };
    });
    setFTasks(tasks);
    setFDocReqs((prog.onboarding_program_document_requirements || []).map((dr: any) => ({
      document_type_id: dr.document_type_id,
      is_mandatory: dr.is_mandatory,
      due_after_days: dr.due_after_days,
      remarks: dr.remarks || '',
    })));

    const lrts = prog.linked_review_templates || [];
    setFLinkedReviews(lrts.map((lrt: any) => ({
      review_template_id: lrt.review_template_id,
      link_scope: lrt.link_scope || 'program',
      linked_task_type_id: lrt.linked_task_type_id || '',
      question_task_mappings: (lrt.question_task_mappings || []).map((qm: any) => ({
        question_id: qm.question_id,
        link_type: qm.link_type || 'program',
        responding_program_task_type_id: qm.responding_program_task_type_id || '',
      })),
    })));

    setValidationResult(null); setModalStep('details'); setModalOpen(true);
  };

  const addDocReq = () => setFDocReqs([...fDocReqs, { document_type_id: '', is_mandatory: true, due_after_days: 0, remarks: '' }]);
  const removeDocReq = (idx: number) => setFDocReqs(fDocReqs.filter((_, i) => i !== idx));
  const updateDocReq = (idx: number, field: string, value: any) => setFDocReqs(fDocReqs.map((d, i) => i === idx ? { ...d, [field]: value } : d));

  const buildPayload = () => {
    const payload: any = {
      code: fCode,
      name: fName,
      description: fDesc || undefined,
      duration_days: fDuration,
      onboarding_coordinator_node_id: fCoordNodeId || undefined,
      onboarding_coordinator_employee_id: fCoordEmpId || undefined,
      tasks: fTasks.filter(t => t.task_type_id).map((t, i) => {
        const taskPayload: any = {
          task_type_id: t.task_type_id,
          sequence_no: i + 1,
          due_after_days: (t.start_day || 0) + (t.duration || 3),
          priority_id: t.priority_id || undefined,
          is_mandatory: t.is_mandatory,
          remarks: t.remarks || undefined,
        };
        
        // Convert depends_on_task_type_ids to dependencies array format
        if (t.depends_on_task_type_ids && t.depends_on_task_type_ids.length > 0) {
          taskPayload.dependencies = t.depends_on_task_type_ids.map((depTypeId: string) => ({
            task_type_id: depTypeId,
            dependency_type: t.dependency_type || 'FS',
          }));
        }
        
        return taskPayload;
      }),
      document_requirements: fDocReqs.filter(d => d.document_type_id).map(d => ({
        document_type_id: d.document_type_id,
        is_mandatory: d.is_mandatory,
        due_after_days: d.due_after_days,
        remarks: d.remarks || undefined,
      })),
      review_links: fLinkedReviews.map(lr => ({
        review_template_id: lr.review_template_id,
        link_scope: lr.link_scope || 'program',
        linked_task_type_id: lr.linked_task_type_id || undefined,
        question_task_mappings: (lr.question_task_mappings || []).map((qm: any) => ({
          question_id: qm.question_id,
          responding_program_task_type_id: qm.responding_program_task_type_id || undefined,
        })),
      })),
    };
    
    // Only include is_active when editing, not creating
    if (editingProgram) {
      payload.is_active = fIsActive;
    }
    
    return payload;
  };

  const handleValidate = async () => {
    setIsValidating(true);
    try {
      const payload = buildPayload();
      const result = await validateProgram(editingProgram?.id || 'new', payload);
      setValidationResult(result);
    } catch (err: any) { alert(err?.response?.data?.message || 'Validation failed'); }
    finally { setIsValidating(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = buildPayload();
      if (editingProgram) await updateProgram(editingProgram.id, payload);
      else await createProgram(payload);
      setModalOpen(false); loadAll();
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleCreateNewVersion = async (progId: string) => {
    if (!confirm('This will deactivate the current version and create a new editable copy. Continue?')) return;
    setIsCreatingVersion(true);
    try {
      await createNewVersion(progId);
      loadAll();
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed to create new version'); }
    finally { setIsCreatingVersion(false); }
  };

  const openCloneModal = (prog: any) => {
    setCloneSource(prog); setCloneName(''); setCloneCode(''); setCloneCodeManual(false);
    setCloneDesc(''); setCloneModalOpen(true);
  };

  const handleClone = async () => {
    if (!cloneSource || !cloneCode || !cloneName) return;
    setIsCloning(true);
    try {
      await cloneProgram(cloneSource.id, { new_code: cloneCode, new_name: cloneName, description: cloneDesc || undefined });
      setCloneModalOpen(false); loadAll();
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed to clone'); }
    finally { setIsCloning(false); }
  };

  const openPreview = (progId: string) => {
    setPreviewProgramId(progId); setPreviewHireDate(new Date().toISOString().split('T')[0]);
    setPreviewData(null); setPreviewModalOpen(true);
  };

  const handleLoadPreview = async () => {
    if (!previewProgramId || !previewHireDate) return;
    setIsLoadingPreview(true);
    try {
      const data = await previewProgram(previewProgramId, previewHireDate);
      setPreviewData(data);
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed to load preview'); }
    finally { setIsLoadingPreview(false); }
  };

  const inputStyle: React.CSSProperties = { width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#000', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: '700', color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' };
  const hasTaskTypes = dropdownOpts.taskTypes && dropdownOpts.taskTypes.length > 0;

  const safePrograms = Array.isArray(programs) ? programs : [];

  const renderReadOnlyGantt = (prog: any) => {
    const tasks = prog.onboarding_program_tasks || [];
    const maxDays = prog.duration_days || 30;
    const days = Array.from({ length: maxDays }, (_, i) => i + 1);
    const rdW = 32;
    return (
      <div style={{ overflowX: 'auto', padding: '16px 20px' }}>
        <div style={{ minWidth: `${160 + maxDays * rdW}px` }}>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '160px', flexShrink: 0 }} />
            <div style={{ display: 'flex' }}>{days.map(d => <div key={d} style={{ width: `${rdW}px`, textAlign: 'center', fontSize: '9px', fontWeight: '700', color: d % 7 === 0 ? '#ef4444' : '#94a3b8', paddingBottom: '4px', borderBottom: '1px solid #e2e8f0' }}>{d}</div>)}</div>
          </div>
          {tasks.map((task: any, idx: number) => {
            const endDay = task.due_after_days || 5;
            const ttObj = (dropdownOpts.taskTypes || []).find((x: any) => x.id === task.task_type_id);
            const defaultDur = ttObj?.default_due_days > 0 ? ttObj.default_due_days : Math.max(1, Math.ceil((Number(ttObj?.estimated_hours) || 1) / 8));
            const dur = Math.min(defaultDur, endDay);
            const startDay = Math.max(0, endDay - dur);
            const barColor = GANTT_COLORS[idx % GANTT_COLORS.length];
            return (
              <div key={task.id} style={{ display: 'flex', height: '30px', alignItems: 'center' }}>
                <div style={{ width: '160px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden', paddingRight: '8px' }}>
                  <span style={{ fontSize: '10px', fontWeight: '800', color: barColor, width: '14px', flexShrink: 0 }}>{task.sequence_no}</span>
                  <span style={{ fontSize: '11px', fontWeight: '600', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{task.onboarding_task_types?.name || '—'}</span>
                </div>
                <div style={{ display: 'flex' }}>
                  {days.map(d => {
                    const dayIdx = d - 1; const inBar = dayIdx >= startDay && dayIdx < startDay + dur;
                    return <div key={d} style={{ width: `${rdW}px`, height: '24px', borderRight: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9' }}>{inBar && <div style={{ height: '100%', backgroundColor: barColor, opacity: 0.85, borderRadius: dayIdx === startDay ? '3px 0 0 3px' : dayIdx === startDay + dur - 1 ? '0 3px 3px 0' : '0' }} />}</div>;
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const groupedPrograms = safePrograms.reduce((acc: any, prog: any) => {
    if (!acc[prog.code]) acc[prog.code] = [];
    acc[prog.code].push(prog);
    return acc;
  }, {});

  const stepLabels = [
    { key: 'details', label: '1. Details' },
    { key: 'planner', label: '2. Task Planner' },
    { key: 'reviews', label: '3. Reviews' },
  ];

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px', gap: '12px', color: '#64748b' }}><Loader2 size={20} className="animate-spin" /><span style={{ fontSize: '14px' }}>Loading...</span></div>;

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CalendarRange size={18} color="#7c3aed" /></div>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>Onboarding Programs</h2>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>Design, version, and preview onboarding programs</p>
          </div>
        </div>
        <button onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', borderRadius: '8px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}><Plus size={14} /> Create Program</button>
      </div>

      {/* Program Cards */}
      {safePrograms.length === 0 ? (
        <div style={{ padding: '60px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <CalendarRange size={40} color="#cbd5e1" style={{ margin: '0 auto 12px' }} />
          <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '0 0 4px' }}>No programs yet</p>
        </div>
      ) : safePrograms.map(prog => {
        const isExpanded = expandedId === prog.id;
        const tasks = prog.onboarding_program_tasks || [];
        const docReqs = prog.onboarding_program_document_requirements || [];
        const coordinator = prog.employees_onboarding_programs_onboarding_coordinator_employee_idToemployees;
        const activeCount = prog.active_onboarding_count || 0;
        const hasActiveOnboardings = activeCount > 0;

        return (
          <div key={prog.id} style={{ marginBottom: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
            <div onClick={() => setExpandedId(isExpanded ? null : prog.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', cursor: 'pointer', backgroundColor: isExpanded ? '#f8fafc' : '#fff' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {isExpanded ? <ChevronDown size={18} color="#64748b" /> : <ChevronRight size={18} color="#64748b" />}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>{prog.name}</h4>
                    <span style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: '600', padding: '2px 6px', backgroundColor: '#f1f5f9', borderRadius: '4px', color: '#64748b' }}>{prog.code}</span>
                    <span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#ede9fe', color: '#7c3aed' }}>v{prog.version_no}</span>
                    <span style={{ fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '6px', backgroundColor: prog.is_active ? '#dcfce7' : '#fee2e2', color: prog.is_active ? '#16a34a' : '#dc2626' }}>{prog.is_active ? 'Active' : 'Inactive'}</span>
                    {hasActiveOnboardings && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#d97706' }}>
                        <Users size={10} />{activeCount} in use
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '4px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={11} />{prog.duration_days}d</span>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Flag size={11} />{tasks.length} tasks</span>
                    <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><FileText size={11} />{docReqs.length} docs</span>
                    {coordinator && <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><User size={11} />{coordinator.full_name}</span>}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={e => e.stopPropagation()}>
                <button onClick={() => openPreview(prog.id)} title="Preview" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#f0fdf4', cursor: 'pointer' }}><Eye size={13} color="#16a34a" /></button>
                <button onClick={() => openCloneModal(prog)} title="Clone" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#faf5ff', cursor: 'pointer' }}><Copy size={13} color="#7c3aed" /></button>
                {hasActiveOnboardings && (
                  <button onClick={() => handleCreateNewVersion(prog.id)} disabled={isCreatingVersion} title="New Version" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fef3c7', cursor: 'pointer' }}><ArrowUpCircle size={13} color="#d97706" /></button>
                )}
                <button onClick={() => openEdit(prog)} title="Edit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#dbeafe', cursor: 'pointer' }}><Edit2 size={13} color="#2563eb" /></button>
              </div>
            </div>

            {isExpanded && (
              <div style={{ borderTop: '1px solid #e2e8f0' }}>
                {tasks.length > 0 && renderReadOnlyGantt(prog)}
                {docReqs.length > 0 && (
                  <div style={{ padding: '0 20px 16px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {docReqs.map((dr: any) => (
                        <span key={dr.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '6px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '12px', fontWeight: '600', color: '#1e40af' }}><FileText size={11} />{dr.document_types?.name || '—'}{dr.is_mandatory && <span style={{ color: '#dc2626', fontSize: '10px' }}>*</span>}</span>
                      ))}
                    </div>
                  </div>
                )}
                {tasks.length === 0 && docReqs.length === 0 && <div style={{ padding: '30px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>No tasks or documents configured</div>}
              </div>
            )}
          </div>
        );
      })}

      {/* ========== CREATE/EDIT MODAL ========== */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', width: modalStep === 'details' ? '700px' : '98vw', maxWidth: modalStep === 'details' ? '700px' : '1400px', height: modalStep === 'details' ? 'auto' : '95vh', maxHeight: '95vh', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column', transition: 'width 0.3s, max-width 0.3s' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <CalendarRange size={18} color="#7c3aed" />
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>{editingProgram ? 'Edit' : 'Create'} Program</h3>
                {editingProgram && <span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#ede9fe', color: '#7c3aed' }}>v{editingProgram.version_no}</span>}
                <div style={{ display: 'flex', gap: '4px', marginLeft: '8px' }}>
                  {stepLabels.map(s => {
                    const isActive = modalStep === s.key;
                    const canClick = s.key === 'details' || (s.key === 'planner' && fName) || (s.key === 'reviews' && fName && fTasks.some(t => t.task_type_id));
                    return <span key={s.key} onClick={() => canClick && setModalStep(s.key as any)} style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', backgroundColor: isActive ? '#0a0f1a' : '#e2e8f0', color: isActive ? '#fff' : '#64748b', cursor: canClick ? 'pointer' : 'not-allowed', opacity: canClick ? 1 : 0.5 }}>{s.label}</span>;
                  })}
                </div>
              </div>
              <button onClick={() => setModalOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
              {/* Active onboarding warning */}
              {editingProgram && (editingProgram.active_onboarding_count || 0) > 0 && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '12px 16px', backgroundColor: '#fef3c7', border: '1px solid #fde68a', borderRadius: '8px', marginBottom: '16px' }}>
                  <Shield size={14} color="#d97706" style={{ marginTop: '1px', flexShrink: 0 }} />
                  <div style={{ fontSize: '12px', color: '#92400e', lineHeight: '1.5' }}>
                    <strong>{editingProgram.active_onboarding_count} active onboarding(s)</strong> are using this program version. Task modifications are blocked. Use "New Version" to create an editable copy.
                  </div>
                </div>
              )}

              {/* STEP 1 */}
              {modalStep === 'details' && (
                <div style={{ maxWidth: '660px' }}>
                  <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Name *</label><input type="text" value={fName} onChange={e => handleFNameChange(e.target.value)} style={inputStyle} placeholder="e.g. Standard Employee Onboarding" /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div><label style={labelStyle}>Code <span style={{ fontSize: '10px', fontWeight: '500', color: '#94a3b8', textTransform: 'none' }}>(auto)</span></label><input type="text" value={fCode} onChange={e => handleFCodeChange(e.target.value)} style={{ ...inputStyle, fontFamily: 'monospace', backgroundColor: fCodeManual ? '#fff' : '#f8fafc' }} /></div>
                    <div><label style={labelStyle}>Duration (Days)</label><input type="number" min={1} max={365} value={fDuration} onChange={e => setFDuration(parseInt(e.target.value) || 30)} style={inputStyle} /></div>
                  </div>
                  <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Description</label><input type="text" value={fDesc} onChange={e => setFDesc(e.target.value)} style={inputStyle} /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div><label style={labelStyle}>Coordinator Node</label><select value={fCoordNodeId} onChange={e => setFCoordNodeId(e.target.value)} style={inputStyle}><option value="">None</option>{(dropdownOpts.orgNodes || []).map((n: any) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></div>
                    <div><label style={labelStyle}>Coordinator Employee</label><select value={fCoordEmpId} onChange={e => setFCoordEmpId(e.target.value)} style={inputStyle}><option value="">None</option>{(dropdownOpts.employees || []).map((emp: any) => <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_code})</option>)}</select></div>
                  </div>
                  {editingProgram && <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Status</label><select value={fIsActive ? 'true' : 'false'} onChange={e => setFIsActive(e.target.value === 'true')} style={inputStyle}><option value="true">Active</option><option value="false">Inactive</option></select></div>}

                  {/* Documents */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', marginTop: '24px', paddingBottom: '8px', borderBottom: '1px solid #e2e8f0' }}>
                    <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Document Requirements ({fDocReqs.length})</p>
                    <button onClick={addDocReq} type="button" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', borderRadius: '6px', backgroundColor: '#eff6ff', color: '#2563eb', fontSize: '12px', fontWeight: '700', border: '1px solid #bfdbfe', cursor: 'pointer' }}><Plus size={12} /> Add</button>
                  </div>
                  {fDocReqs.map((dr, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', padding: '10px 12px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <select value={dr.document_type_id} onChange={e => updateDocReq(idx, 'document_type_id', e.target.value)} style={{ ...inputStyle, flex: 2, fontSize: '12px', padding: '8px' }}><option value="">Select</option>{(dropdownOpts.documentTypes || []).map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
                      <input type="number" min={0} value={dr.due_after_days} onChange={e => updateDocReq(idx, 'due_after_days', parseInt(e.target.value) || 0)} style={{ ...inputStyle, width: '70px', fontSize: '12px', padding: '8px' }} placeholder="Days" />
                      <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: '600', color: '#475569', cursor: 'pointer', whiteSpace: 'nowrap' }}><input type="checkbox" checked={dr.is_mandatory} onChange={e => updateDocReq(idx, 'is_mandatory', e.target.checked)} /> Req</label>
                      <button onClick={() => removeDocReq(idx)} type="button" style={{ width: '26px', height: '26px', borderRadius: '6px', border: 'none', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}><X size={11} color="#dc2626" /></button>
                    </div>
                  ))}
                </div>
              )}

              {/* STEP 2 */}
              {modalStep === 'planner' && (
                <TaskPlanner programName={fName} duration={fDuration} tasks={fTasks} onTasksChange={setFTasks} taskTypes={dropdownOpts.taskTypes || []} hasTaskTypes={hasTaskTypes} getTaskTypeObj={getTaskTypeObj} getTaskName={getTaskName} getTaskDefaultDays={getTaskDefaultDays} />
              )}

              {/* STEP 3 */}
              {modalStep === 'reviews' && (
                <ProgramReviewLinker programName={fName} reviewTemplates={reviewTemplates} linkedReviews={fLinkedReviews} onLinkedReviewsChange={setFLinkedReviews} programTasks={fTasks} getTaskName={getTaskName} />
              )}
            </div>

            {/* Validation result */}
            {validationResult && (
              <div style={{ padding: '0 20px 12px', flexShrink: 0 }}>
                {validationResult.errors?.length > 0 && (
                  <div style={{ padding: '10px 14px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', marginBottom: '8px' }}>
                    {validationResult.errors.map((e: string, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#dc2626', fontWeight: '600', marginBottom: '2px' }}><AlertTriangle size={11} />{e}</div>
                    ))}
                  </div>
                )}
                {validationResult.warnings?.length > 0 && (
                  <div style={{ padding: '10px 14px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px' }}>
                    {validationResult.warnings.map((w: string, i: number) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#d97706', fontWeight: '500', marginBottom: '2px' }}><Info size={11} />{w}</div>
                    ))}
                  </div>
                )}
                {validationResult.valid && validationResult.warnings?.length === 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 14px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px' }}>
                    <CheckCircle2 size={13} color="#16a34a" /><span style={{ fontSize: '12px', fontWeight: '600', color: '#16a34a' }}>Validation passed — no issues found</span>
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderTop: '1px solid #e2e8f0', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                {modalStep === 'planner' && <button onClick={() => setModalStep('details')} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#475569', fontSize: '13px', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer' }}>← Details</button>}
                {modalStep === 'reviews' && <button onClick={() => setModalStep('planner')} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#475569', fontSize: '13px', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer' }}>← Planner</button>}
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={handleValidate} disabled={isValidating || !fCode || !fName} style={{ padding: '9px 16px', borderRadius: '8px', backgroundColor: '#fff', color: '#475569', fontSize: '13px', fontWeight: '700', border: '1px solid #d1d5db', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {isValidating ? <Loader2 size={13} className="animate-spin" /> : <Shield size={13} />} Validate
                </button>
                <button onClick={() => setModalOpen(false)} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: '#fff', color: '#1e293b', fontSize: '13px', fontWeight: '700', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Cancel</button>
                {modalStep === 'details' && <button onClick={() => setModalStep('planner')} disabled={!fCode || !fName} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: !fCode || !fName ? '#94a3b8' : '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: !fCode || !fName ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}><Maximize2 size={13} /> Planner →</button>}
                {modalStep === 'planner' && <button onClick={() => setModalStep('reviews')} disabled={!fTasks.some(t => t.task_type_id)} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: !fTasks.some(t => t.task_type_id) ? '#94a3b8' : '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: !fTasks.some(t => t.task_type_id) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}><ClipboardList size={13} /> Reviews →</button>}
                {modalStep === 'reviews' && <button onClick={handleSave} disabled={saving || !fCode || !fName} style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: saving || !fCode || !fName ? '#94a3b8' : '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>{saving && <Loader2 size={14} className="animate-spin" />} {editingProgram ? 'Update' : 'Create'}</button>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== CLONE MODAL ========== */}
      {cloneModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '12px', width: '500px', maxWidth: '90%', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0a0f1a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Copy size={18} color="#7c3aed" /> Clone Program</h3>
              <button onClick={() => setCloneModalOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
            </div>
            <div style={{ padding: '20px' }}>
              <div style={{ padding: '10px 14px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', marginBottom: '16px', fontSize: '12px', color: '#1e40af' }}>
                Cloning <strong>{cloneSource?.name}</strong> ({cloneSource?.code} v{cloneSource?.version_no}). All tasks, dependencies, and documents will be copied.
              </div>
              <div style={{ marginBottom: '16px' }}><label style={labelStyle}>New Name *</label><input type="text" value={cloneName} onChange={e => { setCloneName(e.target.value); if (!cloneCodeManual) setCloneCode(generateCodeFromName(e.target.value)); }} style={inputStyle} placeholder="e.g. Sales Team Onboarding" /></div>
              <div style={{ marginBottom: '16px' }}><label style={labelStyle}>New Code <span style={{ fontSize: '10px', fontWeight: '500', color: '#94a3b8', textTransform: 'none' }}>(auto)</span></label><input type="text" value={cloneCode} onChange={e => { setCloneCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '')); setCloneCodeManual(true); }} style={{ ...inputStyle, fontFamily: 'monospace' }} /></div>
              <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Description</label><input type="text" value={cloneDesc} onChange={e => setCloneDesc(e.target.value)} style={inputStyle} /></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '20px', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={() => setCloneModalOpen(false)} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#fff', color: '#1e293b', fontSize: '13px', fontWeight: '700', border: '1px solid #cbd5e1', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleClone} disabled={isCloning || !cloneCode || !cloneName} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: isCloning || !cloneCode || !cloneName ? '#94a3b8' : '#7c3aed', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isCloning ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isCloning ? <Loader2 size={14} className="animate-spin" /> : <Copy size={14} />} Clone
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== PREVIEW MODAL ========== */}
      {previewModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', width: '900px', maxWidth: '95%', maxHeight: '95vh', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0,0,0,0.2)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
              <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0a0f1a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Eye size={18} color="#16a34a" /> Program Preview</h3>
              <button onClick={() => setPreviewModalOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
            </div>

            <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', marginBottom: '20px' }}>
                <div style={{ flex: 1, maxWidth: '250px' }}><label style={labelStyle}>Simulated Hire Date</label><input type="date" value={previewHireDate} onChange={e => setPreviewHireDate(e.target.value)} style={inputStyle} /></div>
                <button onClick={handleLoadPreview} disabled={isLoadingPreview || !previewHireDate} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: '#0a0f1a', color: '#fff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', height: '42px' }}>
                  {isLoadingPreview ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Generate Preview
                </button>
              </div>

              {previewData && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
                    {[
                      { label: 'Duration', value: `${previewData.program.duration_days} days`, color: '#3b82f6' },
                      { label: 'Total Tasks', value: previewData.simulation.total_tasks, color: '#8b5cf6' },
                      { label: 'Mandatory', value: previewData.simulation.mandatory_tasks, color: '#16a34a' },
                      { label: 'Blocked', value: previewData.simulation.blocked_tasks, color: '#ef4444' },
                    ].map((card, i) => (
                      <div key={i} style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', borderLeft: `4px solid ${card.color}` }}>
                        <p style={{ margin: 0, fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>{card.label}</p>
                        <p style={{ margin: '4px 0 0', fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>{card.value}</p>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '12px', color: '#64748b' }}>
                    <span>Hire: <strong>{previewData.simulation.hire_date}</strong></span>
                    <span>→</span>
                    <span>End: <strong>{previewData.simulation.program_end_date}</strong></span>
                  </div>

                  <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px', paddingBottom: '6px', borderBottom: '1px solid #e2e8f0' }}>Task Timeline</p>
                  <div style={{ overflow: 'hidden', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#0f172a' }}>
                          {['#', 'Task', 'Owner', 'Priority', 'Start', 'End', 'Due', 'Days', 'Deps'].map(h => (
                            <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontSize: '10px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#fff' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewData.task_timeline.map((task: any, idx: number) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '8px 12px', fontSize: '12px', fontWeight: '700', color: GANTT_COLORS[idx % GANTT_COLORS.length] }}>{task.sequence_no}</td>
                            <td style={{ padding: '8px 12px', fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>{task.task_name}{task.is_mandatory && <span style={{ color: '#dc2626', marginLeft: '3px' }}>*</span>}</td>
                            <td style={{ padding: '8px 12px', fontSize: '11px', color: '#64748b' }}>{task.owner_node}</td>
                            <td style={{ padding: '8px 12px' }}><span style={{ fontSize: '10px', fontWeight: '700', padding: '2px 6px', borderRadius: '4px', backgroundColor: `${task.priority_color || '#64748b'}15`, color: task.priority_color || '#64748b' }}>{task.priority}</span></td>
                            <td style={{ padding: '8px 12px', fontSize: '11px', fontFamily: 'monospace', color: '#475569' }}>{task.planned_start}</td>
                            <td style={{ padding: '8px 12px', fontSize: '11px', fontFamily: 'monospace', color: '#475569' }}>{task.planned_end}</td>
                            <td style={{ padding: '8px 12px', fontSize: '11px', fontFamily: 'monospace', color: '#475569' }}>{task.due_date}</td>
                            <td style={{ padding: '8px 12px', fontSize: '12px', fontWeight: '600', color: '#475569' }}>{task.duration_days}d</td>
                            <td style={{ padding: '8px 12px' }}>
                              {task.dependencies.length > 0 ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2px' }}>
                                  {task.dependencies.map((dep: any, di: number) => (
                                    <span key={di} style={{ fontSize: '9px', fontWeight: '600', padding: '2px 5px', borderRadius: '3px', backgroundColor: '#fef3c7', color: '#d97706' }}>{dep.task_name} ({dep.dependency_type})</span>
                                  ))}
                                </div>
                              ) : <span style={{ fontSize: '10px', color: '#94a3b8' }}>—</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {previewData.document_timeline.length > 0 && (
                    <>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px', paddingBottom: '6px', borderBottom: '1px solid #e2e8f0' }}>Document Requirements</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                        {previewData.document_timeline.map((doc: any, idx: number) => (
                          <div key={idx} style={{ padding: '8px 12px', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>{doc.document_name}</span>
                            {doc.is_mandatory && <span style={{ color: '#dc2626', fontSize: '10px', marginLeft: '3px' }}>*</span>}
                            <span style={{ display: 'block', fontSize: '10px', color: '#64748b', marginTop: '2px' }}>Due: {doc.due_date}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {previewData.review_timeline.length > 0 && (
                    <>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: '0 0 10px', paddingBottom: '6px', borderBottom: '1px solid #e2e8f0' }}>Review Schedule</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {previewData.review_timeline.map((rev: any, idx: number) => (
                          <div key={idx} style={{ padding: '8px 12px', backgroundColor: '#faf5ff', borderRadius: '6px', border: '1px solid #e9d5ff' }}>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>{rev.template_name}</span>
                            {rev.is_mandatory && <span style={{ color: '#dc2626', fontSize: '10px', marginLeft: '3px' }}>*</span>}
                            <span style={{ display: 'block', fontSize: '10px', color: '#7c3aed', marginTop: '2px' }}>Trigger: {rev.trigger_date} • {rev.questions_count} questions • {rev.link_scope}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {!previewData && !isLoadingPreview && (
                <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                  <Eye size={32} color="#cbd5e1" style={{ margin: '0 auto 8px' }} />
                  <p style={{ fontSize: '13px', fontWeight: '600', margin: '0 0 4px' }}>Select a hire date and click "Generate Preview"</p>
                  <p style={{ fontSize: '11px', margin: 0 }}>See how the onboarding timeline would look for a new employee</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}