'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  X, Loader2, Flag, Building2, User, Clock, Calendar, Mail, Monitor,
  AlertCircle, CheckCircle2, AlertTriangle, Link2, Lock, Unlock,
  Play, Square, ArrowRight, Sparkles,
} from 'lucide-react';
import { getTaskStatuses, itCompleteTask, checkAdminTask } from '@/services/onboarding.service';

interface Props { open: boolean; task: any; onClose: () => void; onSuccess: () => void; }
interface TaskStatusFromDB { id: string; code: string; name: string; description?: string; color?: string; }

const FALLBACK_COLOR = '#94a3b8';

export default function ITTaskStatusUpdateModal({ open, task, onClose, onSuccess }: Props) {
  const [statuses, setStatuses] = useState<TaskStatusFromDB[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [percentage, setPercentage] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [adminCheck, setAdminCheck] = useState<any>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);

  const statusMap = useMemo(() => {
    const m: Record<string, TaskStatusFromDB> = {};
    statuses.forEach((s) => { m[s.code] = s; });
    return m;
  }, [statuses]);

  const getSD = (code: string) => {
    const s = statusMap[code];
    return { name: s?.name || code.replace(/_/g, ' '), color: s?.color || FALLBACK_COLOR };
  };

  useEffect(() => { if (open && task?.id) loadData(); }, [open, task?.id]);
  useEffect(() => { if (selectedStatus === 'COMPLETED') setPercentage(100); else if (selectedStatus === 'NOT_STARTED') setPercentage(0); }, [selectedStatus]);

  const loadData = async () => {
    if (!task?.id) return;
    setLoading(true); setCheckingAdmin(true); setAdminCheck(null);
    setEmail(''); setEmailError(''); setRemarks(''); setEmailSuggestions([]);

    try { const d = await getTaskStatuses(); setStatuses(Array.isArray(d) ? d : []); }
    catch { setStatuses([]); } finally { setLoading(false); }

    try {
      const data = await checkAdminTask(task.id);
      setAdminCheck(data);
      if (data?.employee?.email) setEmail(data.employee.email);
      else genSuggestions(data?.employee);
    } catch { setAdminCheck(null); } finally { setCheckingAdmin(false); }

    if (task) {
      setSelectedStatus(task.status || 'NOT_STARTED');
      setPercentage(Number(task.completion_percentage || 0));
    }
  };

  const genSuggestions = (emp: any) => {
    if (!emp) return;
    const fn = (emp.firstName || emp.fullName?.split(' ')[0] || '').toLowerCase().replace(/[^a-z]/g, '');
    const ln = (emp.lastName || emp.fullName?.split(' ').pop() || '').toLowerCase().replace(/[^a-z]/g, '');
    const s: string[] = [];
    const d = '@company.com';
    if (fn && ln) { s.push(`${fn}.${ln}${d}`); s.push(`${fn[0]}${ln}${d}`); }
    if (fn) s.push(`${fn}${d}`);
    setEmailSuggestions([...new Set(s)].slice(0, 4));
  };

  const validateEmail = (v: string): boolean => {
    if (!v) { setEmailError('Email is required'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setEmailError('Invalid email'); return false; }
    setEmailError(''); return true;
  };

  const deps = adminCheck?.dependencies;
  const incompleteDeps = deps?.incompleteDependencies || [];

  const canStart = useMemo(() => {
    if (checkingAdmin) return false;
    if (!deps) return true;
    return deps.canStart === true;
  }, [checkingAdmin, deps]);

  const canComplete = useMemo(() => {
    if (checkingAdmin) return false;
    if (!deps) return true;
    return deps.canComplete === true;
  }, [checkingAdmin, deps]);

  const hasDeps = incompleteDeps.length > 0;
  const taskIsLocked = (deps?.isBlocked === true) && task?.status === 'NOT_STARTED';
  const saveDisabled = saving || !email || !!emailError || !selectedStatus || taskIsLocked;

  const handleSave = async () => {
    if (!task?.id || !validateEmail(email) || !selectedStatus) return;
    if (selectedStatus === 'IN_PROGRESS' && !canStart) { alert(`Blocked: ${deps?.startBlockedBy?.join(', ')}`); return; }
    if (selectedStatus === 'COMPLETED' && !canComplete) { alert(`Blocked: ${deps?.completionBlockedBy?.join(', ')}`); return; }
    setSaving(true);
    try { await itCompleteTask(task.id, { email: email.trim(), status: selectedStatus, completion_percentage: percentage, remarks: remarks || undefined }); onSuccess(); }
    catch (e: any) { alert(e?.response?.data?.message || 'Failed'); } finally { setSaving(false); }
  };

  if (!open || !task) return null;

  const tt = task?.onboarding_program_tasks?.onboarding_task_types;
  const emp = task?.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
  const prog = task?.employee_onboarding?.onboarding_programs;
  const priority = tt?.task_priorities;
  const ownerNode = task?.organization_nodes || tt?.organization_nodes;
  const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const isOverdue = task?.due_date && new Date(task.due_date) < new Date() && task.status !== 'COMPLETED';
  const daysOverdue = task?.due_date ? Math.max(0, Math.floor((Date.now() - new Date(task.due_date).getTime()) / 86400000)) : 0;
  const selSD = getSD(selectedStatus);
  const curSD = getSD(task.status);
  const existingEmail = adminCheck?.employee?.email || emp?.email;

  const overlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 };
  const modalStyle: React.CSSProperties = { backgroundColor: '#ffffff', borderRadius: '12px', width: '600px', maxWidth: '95%', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' };
  const bodyStyle: React.CSSProperties = { flex: 1, overflowY: 'auto', padding: '24px' };
  const footerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 24px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc' };
  const cardStyle: React.CSSProperties = { padding: '16px 20px', backgroundColor: '#f0f7ff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: '20px' };
  const iconBoxStyle = (bg: string): React.CSSProperties => ({ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', backgroundColor: bg, flexShrink: 0 });
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: 700, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' };
  const closeBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' };
  const tagStyle = (bg: string, color: string): React.CSSProperties => ({ fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backgroundColor: bg, color, display: 'inline-flex', alignItems: 'center', gap: '4px' });
  const pillStyle = (bg: string): React.CSSProperties => ({ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: bg, fontSize: '11px', fontWeight: 700, color: '#ffffff' });
  const inputStyle = (hasErr: boolean, disabled?: boolean): React.CSSProperties => ({ width: '100%', border: hasErr ? '2px solid #f87171' : '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: 500, color: '#000000', outline: 'none', backgroundColor: hasErr ? '#fef2f2' : disabled ? '#f8fafc' : '#ffffff', boxSizing: 'border-box', opacity: disabled ? 0.6 : 1 });
  const metaStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#475569' };
  const cancelBtnStyle: React.CSSProperties = { padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#475569', cursor: 'pointer' };
  const actionBtnStyle = (disabled: boolean, bg: string): React.CSSProperties => ({ padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, border: 'none', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: disabled ? '#cbd5e1' : bg, color: disabled ? '#94a3b8' : '#ffffff', cursor: disabled ? 'not-allowed' : 'pointer' });

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>

        {/* Header */}
        <div style={headerStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={iconBoxStyle('#dbeafe')}><Monitor size={22} style={{ color: '#2563eb' }} /></div>
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0a0f1a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                IT Task: Create Email
                {taskIsLocked && <span style={tagStyle('#fee2e2', '#dc2626')}><Lock size={10} /> LOCKED</span>}
              </h3>
              <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0' }}>Create email and update task status</p>
            </div>
          </div>
          <button onClick={onClose} style={closeBtnStyle}><X size={18} style={{ color: '#64748b' }} /></button>
        </div>

        {/* Body */}
        <div style={bodyStyle}>

          {/* Task Info */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <p style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>{tt?.name || 'IT Task'}</p>
              <span style={tagStyle('#dbeafe', '#2563eb')}>IT Department</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
              {emp && <span style={{ ...metaStyle, fontWeight: 600 }}><User size={12} /> {emp.full_name}</span>}
              {prog && <span style={metaStyle}><Calendar size={12} /> {prog.name}</span>}
              <span style={metaStyle}><Clock size={12} /> Due: {fmtDate(task.due_date)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current:</span>
              <span style={pillStyle(curSD.color)}>{curSD.name}</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>({Number(task.completion_percentage || 0)}%)</span>
            </div>
            {isOverdue && (
              <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#fee2e2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                <p style={{ fontSize: '12px', fontWeight: 600, color: '#dc2626', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><AlertTriangle size={12} /> {daysOverdue}d overdue</p>
              </div>
            )}
          </div>

          {/* Dependencies */}
          {!checkingAdmin && hasDeps && (
            <div style={{ padding: '16px 20px', backgroundColor: '#fffbeb', borderRadius: '12px', border: '2px solid #fbbf24', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={iconBoxStyle('#fef3c7')}><Link2 size={22} style={{ color: '#d97706' }} /></div>
                <div>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#92400e', margin: 0 }}>Task Dependencies</p>
                  <p style={{ fontSize: '12px', color: '#a16207', margin: '2px 0 0' }}>{incompleteDeps.length} blocking</p>
                </div>
              </div>
              {incompleteDeps.slice(0, 3).map((dep: any, i: number) => {
                const ds = getSD(dep.status);
                return (
                  <div key={i} style={{ padding: '10px 14px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1f2937' }}>{dep.taskName}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569', fontFamily: 'monospace' }}>{dep.dependencyType}</span>
                      <span style={pillStyle(ds.color)}>{ds.name}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!checkingAdmin && !hasDeps && adminCheck?.dependencies && (
            <div style={{ padding: '12px 16px', backgroundColor: '#d1fae5', borderRadius: '12px', border: '1px solid #6ee7b7', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} style={{ color: '#059669' }} />
              <p style={{ fontSize: '12px', fontWeight: 700, color: '#047857', margin: 0 }}>No dependencies — proceed freely</p>
            </div>
          )}

          {checkingAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '20px', color: '#64748b', fontSize: '14px' }}>
              <Loader2 size={18} className="animate-spin" /> Checking dependencies...
            </div>
          )}

          {/* Email Section */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Mail size={16} style={{ color: '#059669' }} />
              </div>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>Employee Email</p>
                <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0' }}>{existingEmail ? 'Existing email' : 'Create new email'}</p>
              </div>
            </div>

            {existingEmail && task.status === 'COMPLETED' ? (
              <div style={{ padding: '12px 14px', backgroundColor: '#d1fae5', borderRadius: '8px', border: '1px solid #6ee7b7' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={14} style={{ color: '#059669' }} />
                  <span style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: 600, color: '#047857' }}>{existingEmail}</span>
                </div>
              </div>
            ) : (
              <>
                <div style={{ position: 'relative' }}>
                  <Mail style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
                  <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); validateEmail(e.target.value); }} placeholder="employee@company.com" disabled={taskIsLocked} style={inputStyle(!!emailError, taskIsLocked)} />
                </div>
                {emailError && <p style={{ fontSize: '12px', color: '#dc2626', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} /> {emailError}</p>}
                {emailSuggestions.length > 0 && !taskIsLocked && (
                  <div style={{ marginTop: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                      <Sparkles size={12} style={{ color: '#059669' }} />
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Suggestions</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {emailSuggestions.map((s, i) => (
                        <button key={i} onClick={() => { setEmail(s); setEmailError(''); }}
                          style={{
                            padding: '6px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 500, fontFamily: 'monospace', cursor: 'pointer',
                            borderTop: 'none', borderLeft: 'none', borderRight: 'none',
                            borderBottom: email === s ? '2px solid #059669' : '1px solid #e2e8f0',
                            backgroundColor: email === s ? '#d1fae5' : '#ffffff', color: email === s ? '#059669' : '#475569',
                          }}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Status */}
          {task.status !== 'COMPLETED' && (
            <>
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <label style={labelStyle}>Update Status</label>
                {loading ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
                    <Loader2 size={18} className="animate-spin" style={{ margin: '0 auto 8px', display: 'block' }} /> Loading...
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                    {statuses.map((s) => {
                      const sel = selectedStatus === s.code;
                      const clr = s.color || FALLBACK_COLOR;
                      const blocked = (s.code === 'IN_PROGRESS' && !canStart) || (s.code === 'COMPLETED' && !canComplete);
                      return (
                        <div key={s.id} onClick={() => { if (!blocked) setSelectedStatus(s.code); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', borderRadius: '12px',
                            position: 'relative' as const, border: sel ? `2px solid ${clr}` : '1px solid #e2e8f0',
                            backgroundColor: sel ? `${clr}15` : '#ffffff', cursor: blocked ? 'not-allowed' : 'pointer',
                            opacity: blocked ? 0.5 : 1, transition: 'background-color 0.2s',
                          }}
                          onMouseEnter={(e) => { if (!blocked && !sel) e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                          onMouseLeave={(e) => { if (!blocked && !sel) e.currentTarget.style.backgroundColor = '#ffffff'; }}>
                          {blocked && <Lock size={10} style={{ position: 'absolute', top: '8px', right: '8px', color: '#d97706' }} />}
                          <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: clr }} />
                          <span style={{ fontSize: '13px', fontWeight: 600, color: sel ? clr : '#1f2937' }}>{s.name}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Completion */}
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Completion</label>
                  <span style={{ fontSize: '28px', fontWeight: 900, color: selSD.color }}>{percentage}%</span>
                </div>
                <input type="range" min={0} max={100} step={5} value={percentage} onChange={(e) => setPercentage(parseInt(e.target.value))} disabled={selectedStatus === 'COMPLETED' || selectedStatus === 'NOT_STARTED' || taskIsLocked} style={{ width: '100%', accentColor: selSD.color }} />
                <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', marginTop: '8px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${percentage}%`, backgroundColor: selSD.color, borderRadius: '3px', transition: 'width 0.2s' }} />
                </div>
              </div>

              {/* Remarks */}
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <label style={labelStyle}>Remarks <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: '#64748b' }}>(optional)</span></label>
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} disabled={taskIsLocked} placeholder="Notes about email creation..."
                  style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: 500, color: '#000000', outline: 'none', resize: 'none', boxSizing: 'border-box' as const, backgroundColor: taskIsLocked ? '#f8fafc' : '#ffffff', opacity: taskIsLocked ? 0.6 : 1 }} />
              </div>

              {/* Summary */}
              {email && selectedStatus && selectedStatus !== task.status && (
                <div style={{ padding: '16px 20px', backgroundColor: '#f0fdf4', borderRadius: '12px', border: '1px solid #bbf7d0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#059669', margin: '0 0 12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action Summary</p>
                  <div style={{ fontSize: '13px', color: '#047857' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><Mail size={14} /> Email: <strong style={{ fontFamily: 'monospace' }}>{email}</strong></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <ArrowRight size={14} /> Status:
                      <span style={pillStyle(curSD.color)}>{curSD.name}</span>
                      <ArrowRight size={12} style={{ color: '#86efac' }} />
                      <span style={pillStyle(selSD.color)}>{selSD.name}</span>
                      <span style={{ color: '#86efac' }}>|</span>
                      <strong>{percentage}%</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><User size={14} /> For: <strong>{emp?.full_name}</strong></div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Completed state */}
          {task.status === 'COMPLETED' && (
            <div style={{ padding: '16px 20px', backgroundColor: '#d1fae5', borderRadius: '12px', border: '1px solid #6ee7b7' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <CheckCircle2 size={18} style={{ color: '#059669' }} />
                <p style={{ fontSize: '14px', fontWeight: 700, color: '#047857', margin: 0 }}>Task Completed</p>
              </div>
              <p style={{ fontSize: '13px', color: '#059669', margin: 0 }}>Email <strong style={{ fontFamily: 'monospace' }}>{existingEmail}</strong> created for {emp?.full_name}.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={footerStyle}>
          <button onClick={onClose} style={cancelBtnStyle}>{task.status === 'COMPLETED' ? 'Close' : 'Cancel'}</button>
          {task.status !== 'COMPLETED' && (
            <button onClick={handleSave} disabled={saveDisabled} style={actionBtnStyle(saveDisabled, '#f59e0b')}>
              {saving && <Loader2 size={14} className="animate-spin" />}
              {taskIsLocked ? <><Lock size={14} /> Task Locked</> : <><Mail size={14} /> Create Email & Update</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}