'use client';

import { useEffect, useState } from 'react';
import {
  X, Loader2, User, Clock, Flag, FileText, CheckCircle2,
  CalendarRange, Building2, Mail, Phone, AlertTriangle, BarChart3,
} from 'lucide-react';
import { getOnboarding, getTaskStatuses } from '@/services/onboarding.service';

interface Props { open: boolean; onboardingId: string | null; onClose: () => void; }
interface TaskStatusFromDB { code: string; name: string; color?: string; }
const FALLBACK_COLOR = '#94a3b8';

const getDocStatusColor = (s: string) => {
  if (['VERIFIED', 'APPROVED'].includes(s)) return '#059669';
  if (s === 'SUBMITTED') return '#2563eb';
  if (s === 'REJECTED') return '#dc2626';
  return '#94a3b8';
};

const getOnbStatusColor = (s: string) => {
  if (s === 'IN_PROGRESS') return '#2563eb';
  if (s === 'COMPLETED') return '#059669';
  if (s === 'CANCELLED') return '#dc2626';
  return '#94a3b8';
};

const fmtDate = (d: string | null | undefined) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export default function OnboardingDetailModal({ open, onboardingId, onClose }: Props) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, TaskStatusFromDB>>({});

  const getSD = (code: string) => { const s = statusMap[code]; return { name: s?.name || code.replace(/_/g, ' '), color: s?.color || FALLBACK_COLOR }; };

  useEffect(() => {
    if (open && onboardingId) {
      setLoading(true); setData(null);
      Promise.all([getOnboarding(onboardingId), getTaskStatuses()])
        .then(([ob, sts]) => {
          setData(ob);
          if (Array.isArray(sts)) { const m: Record<string, TaskStatusFromDB> = {}; sts.forEach((s: any) => { m[s.code] = { code: s.code, name: s.name, color: s.color }; }); setStatusMap(m); }
        }).catch((e) => console.error(e)).finally(() => setLoading(false));
    }
  }, [open, onboardingId]);

  if (!open) return null;

  const emp = data?.employees_employee_onboarding_employee_idToemployees;
  const prog = data?.onboarding_programs;
  const coord = data?.employees_employee_onboarding_coordinator_employee_idToemployees;
  const tasks = data?.employee_onboarding_tasks || [];
  const docs = data?.employee_onboarding_documents || [];
  const reviews = data?.employee_onboarding_reviews || [];
  const progress = data?.overall_progress || 0;
  const completedTasks = tasks.filter((t: any) => t.status === 'COMPLETED').length;
  const blockedTasks = tasks.filter((t: any) => t.is_blocked).length;
  const inProgressTasks = tasks.filter((t: any) => t.status === 'IN_PROGRESS').length;
  const fullName = emp?.full_name || '—';
  const initials = fullName !== '—' ? fullName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() : '?';

  const cardStyle: React.CSSProperties = { padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#f0f7ff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const iconBox = (bg: string): React.CSSProperties => ({ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', backgroundColor: bg, flexShrink: 0 });

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
      <div style={{ backgroundColor: '#fff', borderRadius: '16px', width: '860px', maxWidth: '95%', maxHeight: '94vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 28px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={iconBox('#dbeafe')}><CalendarRange size={22} style={{ color: '#2563eb' }} /></div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0a0f1a', margin: 0 }}>Onboarding Details</h3>
              {prog && <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>{prog.name} v{prog.version_no} · {prog.duration_days}d</p>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {data && <span style={{ fontSize: '11px', fontWeight: 700, padding: '5px 14px', borderRadius: '9999px', backgroundColor: getOnbStatusColor(data.status), color: '#fff' }}>{data.status?.replace(/_/g, ' ')}</span>}
            <button onClick={onClose} style={{ width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><X size={18} style={{ color: '#64748b' }} /></button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 20px', color: '#64748b', gap: '8px' }}><Loader2 size={20} className="animate-spin" /> Loading...</div>
          ) : !data ? (
            <div style={{ padding: '80px 20px', textAlign: 'center' }}><AlertTriangle size={36} style={{ color: '#94a3b8', margin: '0 auto 12px' }} /><p style={{ fontSize: '14px', color: '#64748b' }}>Could not load data</p></div>
          ) : (
            <>
              {/* Top Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                {/* Employee */}
                <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: 700, color: '#d97706', flexShrink: 0 }}>{initials}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '16px', fontWeight: 700, color: '#0a0f1a', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fullName}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>{emp?.employee_code}</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '10px' }}>
                      {emp?.email && <span style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Mail size={11} />{emp.email}</span>}
                      {emp?.phone_number && <span style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Phone size={11} />{emp.phone_number}</span>}
                      {emp?.positions?.title && <span style={{ fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Building2 size={11} />{emp.positions.title}</span>}
                    </div>
                  </div>
                </div>

                {/* Progress */}
                <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><BarChart3 size={14} style={{ color: '#2563eb' }} /><span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Progress</span></div>
                  <p style={{ fontSize: '28px', fontWeight: 900, color: '#0a0f1a', margin: 0 }}>{progress}%</p>
                  <div style={{ width: '100%', height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', marginTop: '12px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${progress}%`, backgroundColor: progress >= 100 ? '#059669' : '#2563eb', borderRadius: '3px' }} />
                  </div>
                  <p style={{ fontSize: '11px', color: '#64748b', margin: '8px 0 0' }}>{completedTasks}/{tasks.length} tasks</p>
                </div>

                {/* Info */}
                <div style={cardStyle}>
                  <p style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', margin: '0 0 12px' }}>Info</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}><CalendarRange size={12} style={{ color: '#94a3b8' }} /> Start: {fmtDate(data.start_date)}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}><Clock size={12} style={{ color: '#94a3b8' }} /> Target: {fmtDate(data.target_completion_date)}</div>
                    {coord && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#475569' }}><User size={12} style={{ color: '#94a3b8' }} /> {coord.full_name}</div>}
                  </div>
                </div>
              </div>

              {/* Pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }}>{tasks.length} Tasks</span>
                {completedTasks > 0 && <span style={{ fontSize: '11px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px', backgroundColor: '#d1fae5', color: '#059669', border: '1px solid #6ee7b7' }}>{completedTasks} Completed</span>}
                {inProgressTasks > 0 && <span style={{ fontSize: '11px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px', backgroundColor: '#dbeafe', color: '#2563eb', border: '1px solid #93c5fd' }}>{inProgressTasks} In Progress</span>}
                {blockedTasks > 0 && <span style={{ fontSize: '11px', fontWeight: 700, padding: '6px 12px', borderRadius: '8px', backgroundColor: '#fef3c7', color: '#d97706', border: '1px solid #fde68a' }}>{blockedTasks} Blocked</span>}
              </div>

              {/* Tasks Table */}
              <div style={{ overflow: 'hidden', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Flag size={14} style={{ color: '#2563eb' }} />
                  <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>Tasks</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#0f172a' }}>
                        {['#', 'Task', 'Owner', 'Status', 'Progress'].map((h) => (
                          <th key={h} style={{ padding: '12px 20px', textAlign: 'left', fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#fff' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.length === 0 ? (
                        <tr><td colSpan={5} style={{ padding: '40px 20px', textAlign: 'center', fontSize: '14px', color: '#64748b' }}>No tasks</td></tr>
                      ) : tasks.map((task: any, idx: number) => {
                        const ttt = task.onboarding_program_tasks?.onboarding_task_types;
                        const sc = getSD(task.status);
                        const pct = Number(task.completion_percentage || 0);
                        const on = task.organization_nodes?.name || ttt?.organization_nodes?.name || '—';
                        const pri = ttt?.task_priorities;
                        const asgn = task.employees_employee_onboarding_tasks_assigned_employee_idToemployees;
                        return (
                          <tr key={task.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s' }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                            <td style={{ padding: '12px 20px', fontSize: '12px', fontWeight: 700, color: '#94a3b8', width: '40px' }}>{idx + 1}</td>
                            <td style={{ padding: '12px 20px' }}>
                              <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#1f2937', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {ttt?.name || '—'}
                                {task.is_blocked && <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#d97706' }}>Blocked</span>}
                              </p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                                {pri && <span style={{ fontSize: '10px', fontWeight: 600, color: pri.color || '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><Flag size={10} />{pri.name}</span>}
                                {asgn && <span style={{ fontSize: '10px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}><User size={10} />{asgn.full_name}</span>}
                                <span style={{ fontSize: '10px', color: '#64748b' }}>Due: {fmtDate(task.due_date)}</span>
                              </div>
                            </td>
                            <td style={{ padding: '12px 20px', fontSize: '12px', color: '#475569' }}><span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Building2 size={12} />{on}</span></td>
                            <td style={{ padding: '12px 20px' }}><span style={{ display: 'inline-flex', padding: '4px 10px', borderRadius: '9999px', backgroundColor: sc.color, fontSize: '10px', fontWeight: 700, color: '#fff' }}>{sc.name}</span></td>
                            <td style={{ padding: '12px 20px', width: '100px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ flex: 1, height: '4px', backgroundColor: '#e2e8f0', borderRadius: '2px', overflow: 'hidden' }}><div style={{ height: '100%', width: `${pct}%`, backgroundColor: pct >= 100 ? '#059669' : '#2563eb', borderRadius: '2px' }} /></div>
                                <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Documents & Reviews */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {/* Docs */}
                <div style={{ overflow: 'hidden', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={14} style={{ color: '#059669' }} />
                    <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>Documents ({docs.length})</h2>
                  </div>
                  {docs.length === 0 ? (
                    <div style={{ padding: '32px 20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>No documents</div>
                  ) : docs.map((doc: any) => {
                    const dt = doc.onboarding_program_document_requirements?.document_types;
                    const mand = doc.onboarding_program_document_requirements?.is_mandatory;
                    return (
                      <div key={doc.id} style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <FileText size={12} style={{ color: '#94a3b8', flexShrink: 0 }} />
                          <span style={{ fontSize: '13px', fontWeight: 500, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dt?.name || '—'}</span>
                          {mand && <span style={{ fontSize: '10px', fontWeight: 700, color: '#dc2626' }}>*</span>}
                        </div>
                        <span style={{ fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '9999px', backgroundColor: getDocStatusColor(doc.status), color: '#fff', flexShrink: 0 }}>{doc.status}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Reviews */}
                <div style={{ overflow: 'hidden', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CalendarRange size={14} style={{ color: '#7c3aed' }} />
                    <h2 style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>Reviews ({reviews.length})</h2>
                  </div>
                  {reviews.length === 0 ? (
                    <div style={{ padding: '32px 20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>No reviews</div>
                  ) : reviews.map((rev: any) => {
                    const tmpl = rev.review_templates;
                    const qc = tmpl?.review_template_questions?.length || 0;
                    const rc = rev.status === 'COMPLETED' ? '#059669' : rev.status === 'IN_PROGRESS' ? '#2563eb' : '#94a3b8';
                    return (
                      <div key={rev.id} style={{ padding: '12px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontSize: '13px', fontWeight: 500, color: '#1f2937', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tmpl?.name || '—'}</span>
                          <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                            <span style={{ fontSize: '11px', color: '#64748b' }}>{qc} questions</span>
                            <span style={{ fontSize: '11px', color: '#64748b' }}>Due: {fmtDate(rev.due_date)}</span>
                          </div>
                        </div>
                        <span style={{ fontSize: '10px', fontWeight: 700, padding: '4px 10px', borderRadius: '9999px', backgroundColor: rc, color: '#fff', flexShrink: 0 }}>{rev.status?.replace(/_/g, ' ')}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 28px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <button onClick={onClose} style={{ padding: '10px 24px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, border: '1px solid #e2e8f0', backgroundColor: '#fff', color: '#475569', cursor: 'pointer' }}>Close</button>
        </div>
      </div>
    </div>
  );
}