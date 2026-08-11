'use client';

import { useEffect, useState } from 'react';
import {
  Loader2, Monitor, User, Calendar, Building2, Flag, Clock,
  CheckCircle2, AlertTriangle, Link2, UserPlus, RefreshCw, Search, Filter,
} from 'lucide-react';
import { getITDepartmentTasks, getTaskStatuses } from '@/services/onboarding.service';

interface Props {
  onSelectTask: (task: any) => void;
  refreshTrigger?: number;
}

interface TaskStatusConfig {
  code: string;
  name: string;
  color: string;
}

const FALLBACK_COLOR = '#94a3b8';
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

export default function ITTasksTab({ onSelectTask, refreshTrigger }: Props) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState(true);
  const [statusMap, setStatusMap] = useState<Record<string, TaskStatusConfig>>({});
  const [search, setSearch] = useState('');

  const getStatusStyle = (code: string) => {
    const s = statusMap[code];
    return { label: s?.name || code.replace(/_/g, ' '), color: s?.color || FALLBACK_COLOR };
  };

  const loadTasks = async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, statuses] = await Promise.all([getITDepartmentTasks(), getTaskStatuses()]);
      setTasks(result.tasks || []);
      setHasAccess(result.hasAccess !== false);
      if (result.message && !result.hasAccess) setError(result.message);
      if (Array.isArray(statuses)) {
        const m: Record<string, TaskStatusConfig> = {};
        statuses.forEach((s: any) => { m[s.code] = { code: s.code, name: s.name, color: s.color || FALLBACK_COLOR }; });
        setStatusMap(m);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load IT tasks');
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTasks(); }, [refreshTrigger]);

  const filtered = tasks.filter((t) => {
    if (!search) return true;
    const s = search.toLowerCase();
    const tt = t.onboarding_program_tasks?.onboarding_task_types;
    const emp = t.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
    return tt?.name?.toLowerCase().includes(s) || emp?.full_name?.toLowerCase().includes(s) || emp?.employee_code?.toLowerCase().includes(s);
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', color: '#64748b', fontSize: '14px' }}>
        <Loader2 size={18} className="animate-spin" style={{ marginRight: '8px' }} /> Loading IT tasks...
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div style={{ padding: '48px 20px', textAlign: 'center' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <AlertTriangle size={24} style={{ color: '#d97706' }} />
        </div>
        <p style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937', margin: 0 }}>Access Restricted</p>
        <p style={{ fontSize: '13px', color: '#64748b', margin: '8px 0 0' }}>{error || 'No access to IT department tasks'}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '48px 20px', textAlign: 'center' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <AlertTriangle size={24} style={{ color: '#dc2626' }} />
        </div>
        <p style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937', margin: 0 }}>{error}</p>
        <button onClick={loadTasks} style={{ marginTop: '16px', display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px', backgroundColor: '#f59e0b', color: '#fff', fontSize: '13px', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
          <RefreshCw size={14} /> Try Again
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', backgroundColor: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Monitor size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={{ fontSize: '16px', fontWeight: 800, color: '#0a0f1a', margin: 0 }}>IT Department Tasks</p>
            <p style={{ fontSize: '12px', color: '#64748b', margin: '2px 0 0' }}>{tasks.length} task{tasks.length !== 1 ? 's' : ''} pending</p>
          </div>
        </div>
        <button onClick={loadTasks} title="Refresh" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}>
          <RefreshCw size={16} style={{ color: '#64748b' }} />
        </button>
      </div>

      {/* Search */}
      <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', marginBottom: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Filter size={16} style={{ color: '#000' }} />
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#000' }}>Search Tasks</span>
        </div>
        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
          <input type="text" placeholder="Search by task name or employee..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: 500, color: '#000', outline: 'none', backgroundColor: '#fff', boxSizing: 'border-box' }} />
        </div>
      </div>

      {/* Table or Empty */}
      {filtered.length === 0 ? (
        <div style={{ padding: '48px 20px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <CheckCircle2 size={24} style={{ color: '#059669' }} />
          </div>
          <p style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937', margin: 0 }}>{search ? 'No matching tasks' : 'No Pending IT Tasks'}</p>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '8px 0 0' }}>{search ? 'Try a different search' : 'All IT tasks completed'}</p>
        </div>
      ) : (
        <div style={{ overflow: 'hidden', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Employee', 'Task', 'Status', 'Due Date', 'Actions'].map((h) => (
                    <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#fff' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((task: any) => {
                  const tt = task.onboarding_program_tasks?.onboarding_task_types;
                  const emp = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
                  const sc = getStatusStyle(task.status);
                  const depCheck = task.dependencyCheck;
                  const hasDepIssues = depCheck && !depCheck.allDependenciesMet;
                  const hasAccount = task.existingUser?.hasAccount;
                  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'COMPLETED';
                  const initials = emp?.full_name ? emp.full_name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() : '?';

                  return (
                    <tr key={task.id} style={{ borderBottom: '1px solid #e2e8f0', cursor: 'pointer', transition: 'background-color 0.2s' }}
                      onClick={() => onSelectTask(task)}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#d97706', flexShrink: 0 }}>{initials}</div>
                          <div>
                            <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#1f2937' }}>{emp?.full_name || '—'}</p>
                            <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#64748b' }}>{emp?.employee_code}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#1f2937' }}>{tt?.name || 'Task'}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                          {task.is_blocked && <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fef3c7', color: '#d97706' }}>Blocked</span>}
                          {hasAccount && <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#d1fae5', color: '#059669' }}>Has Account</span>}
                          {hasDepIssues && <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '3px' }}><Link2 size={9} /> {depCheck.incompleteDependencies.length} dep</span>}
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: sc.color, fontSize: '11px', fontWeight: 700, color: '#fff' }}>{sc.label}</span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={12} style={{ color: isOverdue ? '#dc2626' : '#64748b' }} />
                          <span style={{ fontSize: '13px', color: isOverdue ? '#dc2626' : '#1f2937', fontWeight: isOverdue ? 700 : 400 }}>{fmtDate(task.due_date)}</span>
                        </div>
                        {isOverdue && <p style={{ fontSize: '10px', fontWeight: 700, color: '#dc2626', margin: '4px 0 0' }}>Overdue</p>}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <button style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', backgroundColor: '#f59e0b', color: '#fff', fontSize: '12px', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
                          <UserPlus size={14} /> Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}