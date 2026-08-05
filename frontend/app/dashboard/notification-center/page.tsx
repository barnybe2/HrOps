'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  Bell, Clock, CheckCircle2, AlertTriangle, Search,
  ArrowRight, Check, Loader2, RefreshCw, Flag,
  Building2, ListChecks,
} from 'lucide-react';
import { getMyNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/services/notification.service';
import { getMyOnboardingTasks, getTaskStatuses } from '@/services/onboarding.service';
import OnboardingDetailModal from '@/components/onboarding/OnboardingDetailModal';
import TaskStatusUpdateModal from '@/components/onboarding/TaskStatusUpdateModal';

export default function NotificationCenterPage() {
  const [activeTab, setActiveTab] = useState<'notifications' | 'my-tasks'>('notifications');

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(true);
  const [notifFilter, setNotifFilter] = useState<'ALL' | 'UNREAD' | 'ACTION'>('ALL');
  const [notifSearch, setNotifSearch] = useState('');

  const [myTasks, setMyTasks] = useState<any[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [taskFilter, setTaskFilter] = useState<'ALL' | 'PENDING' | 'OVERDUE' | 'COMPLETED'>('PENDING');
  const [taskStatuses, setTaskStatuses] = useState<any[]>([]);

  const [onboardingDetailOpen, setOnboardingDetailOpen] = useState(false);
  const [onboardingDetailId, setOnboardingDetailId] = useState<string | null>(null);
  const [taskUpdateOpen, setTaskUpdateOpen] = useState(false);
  const [taskToUpdate, setTaskToUpdate] = useState<any>(null);

  const statusMap = new Map(taskStatuses.map(s => [s.code, s]));
  const getStatusColor = (code: string): string => statusMap.get(code)?.color || '#94a3b8';
  const getStatusName = (code: string): string => statusMap.get(code)?.name || code.replace(/_/g, ' ');

  const loadNotifications = useCallback(async () => {
    setLoadingNotifs(true);
    try {
      const [notifs, count] = await Promise.all([getMyNotifications(100), getUnreadCount()]);
      setNotifications(notifs || []);
      setUnreadCount(count?.count || 0);
    } catch { setNotifications([]); }
    finally { setLoadingNotifs(false); }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true);
    try {
      const [tasks, statuses] = await Promise.all([getMyOnboardingTasks(), getTaskStatuses()]);
      setMyTasks(Array.isArray(tasks) ? tasks : []);
      setTaskStatuses(Array.isArray(statuses) ? statuses : []);
    } catch { setMyTasks([]); }
    finally { setLoadingTasks(false); }
  }, []);

  useEffect(() => { loadNotifications(); loadTasks(); }, [loadNotifications, loadTasks]);

  const handleMarkRead = async (id: string) => {
    try {
      await markAsRead(id);
      setNotifications(p => p.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(p => Math.max(0, p - 1));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try { await markAllAsRead(); setNotifications(p => p.map(n => ({ ...n, is_read: true }))); setUnreadCount(0); } catch {}
  };

  const handleNotifClick = (notif: any) => {
    if (!notif.is_read) handleMarkRead(notif.id);

    const isAction = notif.type === 'ACTION_REQUIRED' || notif.type === 'ACTION';
    const isOnboarding = notif.entity_type === 'EMPLOYEE_ONBOARDING' && notif.entity_id;
    const isTaskAssignment = isOnboarding && (
      notif.title?.includes('Task') && (notif.title?.includes('Assigned') || notif.title?.includes('Unblocked'))
    );

    if (isTaskAssignment) {
      // Switch to My Tasks tab for task-related action notifications
      setActiveTab('my-tasks');
      setTaskFilter('PENDING');
      return;
    }

    if (isOnboarding) {
      setOnboardingDetailId(notif.entity_id);
      setOnboardingDetailOpen(true);
      return;
    }
  };

  const handleTaskUpdate = (task: any) => { setTaskToUpdate(task); setTaskUpdateOpen(true); };

  const handleTaskUpdateSuccess = () => {
    setTaskUpdateOpen(false); setTaskToUpdate(null); loadTasks(); loadNotifications();
  };

  const fmtRel = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000); const h = Math.floor(m / 60); const dy = Math.floor(h / 24);
    if (m < 1) return 'Just now'; if (m < 60) return `${m}m ago`; if (h < 24) return `${h}h ago`;
    if (dy < 7) return `${dy}d ago`;
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const fmtDate = (d: string | null) =>
    d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  const isOverdue = (dueDate: string | null, status: string) => {
    if (!dueDate || status === 'COMPLETED' || status === 'SKIPPED') return false;
    return new Date(dueDate) < new Date();
  };

  const getDaysOverdue = (dueDate: string | null) => {
    if (!dueDate) return 0;
    return Math.max(0, Math.floor((Date.now() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24)));
  };

  const getNotifTypeColor = (type: string) => {
    switch (type) {
      case 'ACTION_REQUIRED': case 'ACTION': return { color: '#f59e0b', bg: '#fef3c7', border: '#f59e0b' };
      case 'SUCCESS': return { color: '#16a34a', bg: '#dcfce7', border: '#16a34a' };
      case 'ERROR': return { color: '#dc2626', bg: '#fee2e2', border: '#dc2626' };
      case 'WARNING': return { color: '#d97706', bg: '#fef3c7', border: '#d97706' };
      case 'INFO': return { color: '#3b82f6', bg: '#dbeafe', border: '#3b82f6' };
      default: return { color: '#64748b', bg: '#f1f5f9', border: '#64748b' };
    }
  };

  const filteredNotifs = notifications.filter(n => {
    if (notifFilter === 'UNREAD' && n.is_read) return false;
    if (notifFilter === 'ACTION' && n.type !== 'ACTION_REQUIRED' && n.type !== 'ACTION') return false;
    if (notifSearch) {
      const q = notifSearch.toLowerCase();
      return (n.title || '').toLowerCase().includes(q) || (n.message || '').toLowerCase().includes(q);
    }
    return true;
  });

  const filteredTasks = myTasks.filter(t => {
    if (taskFilter === 'PENDING') return t.status !== 'COMPLETED' && t.status !== 'SKIPPED';
    if (taskFilter === 'OVERDUE') return isOverdue(t.due_date, t.status);
    if (taskFilter === 'COMPLETED') return t.status === 'COMPLETED' || t.status === 'SKIPPED';
    return true;
  });

  const pendingCount = myTasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').length;
  const overdueCount = myTasks.filter(t => isOverdue(t.due_date, t.status)).length;
  const completedCount = myTasks.filter(t => t.status === 'COMPLETED').length;
  const actionNotifCount = notifications.filter(n => !n.is_read && (n.type === 'ACTION_REQUIRED' || n.type === 'ACTION')).length;

  return (
    <div className="flex flex-col gap-5 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-[22px] font-extrabold text-slate-900 m-0">Notification Center</h1>
          <p className="text-[13px] text-slate-500 mt-1 m-0">Manage notifications and track your onboarding tasks</p>
        </div>
        <button onClick={() => { loadNotifications(); loadTasks(); }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-600 text-sm font-semibold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-0">
        <button onClick={() => setActiveTab('notifications')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer bg-transparent border-x-0 border-t-0 ${activeTab === 'notifications' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <Bell size={15} /> Notifications
          {unreadCount > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{unreadCount}</span>}
          {actionNotifCount > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">{actionNotifCount} action</span>}
        </button>
        <button onClick={() => setActiveTab('my-tasks')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer bg-transparent border-x-0 border-t-0 ${activeTab === 'my-tasks' ? 'border-violet-600 text-violet-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
          <ListChecks size={15} /> My Tasks
          {pendingCount > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">{pendingCount}</span>}
          {overdueCount > 0 && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-600">{overdueCount} overdue</span>}
        </button>
      </div>

      {/* ==================== NOTIFICATIONS TAB ==================== */}
      {activeTab === 'notifications' && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex-1 max-w-[360px]">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search notifications..." value={notifSearch} onChange={e => setNotifSearch(e.target.value)}
                className="w-full border border-slate-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" />
            </div>
            <div className="flex gap-1.5">
              {([
                { key: 'ALL' as const, label: 'All' },
                { key: 'UNREAD' as const, label: `Unread (${unreadCount})` },
                { key: 'ACTION' as const, label: `Action (${actionNotifCount})` },
              ]).map(f => (
                <button key={f.key} onClick={() => setNotifFilter(f.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-all ${notifFilter === f.key
                    ? (f.key === 'ACTION' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-900 text-white border-slate-900')
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>
                  {f.label}
                </button>
              ))}
            </div>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead}
                className="ml-auto flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors">
                <Check size={12} /> Mark All Read
              </button>
            )}
          </div>

          {loadingNotifs ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2"><Loader2 size={18} className="animate-spin" /> Loading notifications...</div>
          ) : filteredNotifs.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-slate-200">
              <Bell size={40} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500 m-0">No notifications found</p>
              <p className="text-xs text-slate-400 mt-1 m-0">{notifFilter !== 'ALL' ? 'Try changing the filter' : 'You\'re all caught up!'}</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              {filteredNotifs.map(n => {
                const typeStyle = getNotifTypeColor(n.type);
                const isAction = n.type === 'ACTION_REQUIRED' || n.type === 'ACTION';
                const isOB = n.entity_type === 'EMPLOYEE_ONBOARDING' && n.entity_id;
                const isTaskNotif = isOB && n.title?.includes('Task') && (n.title?.includes('Assigned') || n.title?.includes('Unblocked'));
                const clickable = isOB || isTaskNotif;

                return (
                  <div key={n.id} onClick={() => clickable && handleNotifClick(n)}
                    className={`flex items-start gap-4 p-5 transition-colors ${clickable ? 'cursor-pointer hover:bg-slate-50' : ''} ${!n.is_read ? (isAction ? 'bg-amber-50/40' : 'bg-blue-50/30') : ''}`}
                    style={{ borderLeft: !n.is_read ? `3px solid ${typeStyle.border}` : '3px solid transparent' }}>
                    {/* Color indicator dot */}
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: typeStyle.bg }}>
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: typeStyle.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className={`text-sm ${n.is_read ? 'font-medium text-slate-700' : 'font-bold text-slate-900'}`}>{n.title}</span>
                        {isAction && (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: typeStyle.bg, color: typeStyle.color }}>
                            Action Required
                          </span>
                        )}
                        {!n.is_read && <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: typeStyle.border }} />}
                      </div>
                      <p className="text-sm text-slate-500 m-0 leading-relaxed whitespace-pre-line">{n.message}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs text-slate-400 flex items-center gap-1"><Clock size={11} /> {fmtRel(n.created_at)}</span>
                        {n.entity_type && <span className="text-[10px] text-slate-400 px-2 py-0.5 bg-slate-100 rounded">{n.entity_type.replace(/_/g, ' ')}</span>}
                        {isTaskNotif && (
                          <span className="text-xs font-semibold text-violet-600 flex items-center gap-1 ml-auto">
                            <ArrowRight size={12} /> Go to My Tasks
                          </span>
                        )}
                        {isOB && !isTaskNotif && (
                          <span className="text-xs font-semibold text-blue-600 flex items-center gap-1 ml-auto">
                            <ArrowRight size={12} /> View Details
                          </span>
                        )}
                      </div>
                    </div>
                    {!n.is_read && (
                      <button onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id); }}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50 shrink-0" title="Mark as read">
                        <Check size={14} className="text-slate-400" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MY TASKS TAB ==================== */}
      {activeTab === 'my-tasks' && (
        <div>
          {/* Summary Cards */}
          <div className="grid grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Total', value: myTasks.length, borderColor: '#94a3b8' },
              { label: 'Pending', value: pendingCount, borderColor: '#3b82f6' },
              { label: 'Overdue', value: overdueCount, borderColor: '#dc2626' },
              { label: 'Completed', value: completedCount, borderColor: '#16a34a' },
            ].map((c, i) => (
              <div key={i} className="p-4 bg-white rounded-xl border border-slate-200" style={{ borderLeftWidth: '4px', borderLeftColor: c.borderColor }}>
                <p className="text-[11px] font-bold text-slate-500 uppercase m-0">{c.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1 m-0">{c.value}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-1.5 mb-4">
            {([
              { key: 'PENDING' as const, label: `Pending (${pendingCount})` },
              { key: 'OVERDUE' as const, label: `Overdue (${overdueCount})` },
              { key: 'ALL' as const, label: 'All' },
              { key: 'COMPLETED' as const, label: `Done (${completedCount})` },
            ]).map(f => (
              <button key={f.key} onClick={() => setTaskFilter(f.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer transition-all ${taskFilter === f.key
                  ? (f.key === 'OVERDUE' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-900 text-white border-slate-900')
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>
                {f.label}
              </button>
            ))}
          </div>

          {loadingTasks ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2"><Loader2 size={18} className="animate-spin" /> Loading tasks...</div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-slate-200">
              <ListChecks size={40} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500 m-0">
                {taskFilter === 'OVERDUE' ? 'No overdue tasks — great job!' : taskFilter === 'COMPLETED' ? 'No completed tasks yet' : 'No tasks assigned to you'}
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {/* Table header */}
              <div className="hidden md:grid grid-cols-[1fr_140px_120px_100px_100px_100px] gap-3 px-5 py-3 bg-slate-50 border-b border-slate-200">
                {['Task', 'Employee', 'Owner', 'Priority', 'Status', 'Action'].map(h => (
                  <span key={h} className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{h}</span>
                ))}
              </div>

              <div className="divide-y divide-slate-100">
                {filteredTasks.map(task => {
                  const tt = task.onboarding_program_tasks?.onboarding_task_types;
                  const emp = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
                  const prog = task.employee_onboarding?.onboarding_programs;
                  const pri = tt?.task_priorities;
                  const ownerNode = task.organization_nodes?.name || tt?.organization_nodes?.name || '—';
                  const pct = Number(task.completion_percentage || 0);
                  const isDone = task.status === 'COMPLETED' || task.status === 'SKIPPED';
                  const overdue = isOverdue(task.due_date, task.status);
                  const daysOver = getDaysOverdue(task.due_date);
                  const sc = getStatusColor(task.status);
                  const statusName = getStatusName(task.status);

                  return (
                    <div key={task.id}
                      className={`grid grid-cols-1 md:grid-cols-[1fr_140px_120px_100px_100px_100px] gap-3 px-5 py-3.5 items-center transition-colors hover:bg-slate-50/50 ${isDone ? 'opacity-50' : ''}`}>
                      {/* Task info */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-sm font-semibold text-slate-900 truncate">{tt?.name || 'Task'}</span>
                          {task.is_blocked && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-600 shrink-0">Blocked</span>}
                          {overdue && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-600 shrink-0">{daysOver}d overdue</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400">Due: {fmtDate(task.due_date)}</span>
                          {prog && <span className="text-[10px] text-slate-400">· {prog.name}</span>}
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden max-w-[120px]">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: overdue ? '#dc2626' : sc }} />
                          </div>
                          <span className="text-[10px] font-bold" style={{ color: overdue ? '#dc2626' : sc }}>{pct}%</span>
                        </div>
                      </div>

                      {/* Employee */}
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-700 shrink-0">
                          {emp?.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('') || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-800 truncate m-0">{emp?.full_name || '—'}</p>
                          <p className="text-[10px] text-slate-400 m-0">{emp?.employee_code}</p>
                        </div>
                      </div>

                      {/* Owner */}
                      <span className="text-xs text-slate-500 flex items-center gap-1 truncate">
                        <Building2 size={11} className="text-slate-400 shrink-0" />{ownerNode}
                      </span>

                      {/* Priority — color from DB */}
                      {pri ? (
                        <span className="text-[11px] font-bold flex items-center gap-1" style={{ color: pri.color || '#64748b' }}>
                          <Flag size={11} />{pri.name}
                        </span>
                      ) : <span className="text-xs text-slate-400">—</span>}

                      {/* Status — dynamic dot + name from DB */}
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sc }} />
                        <span className="text-[11px] font-bold" style={{ color: sc }}>{statusName}</span>
                      </div>

                      {/* Action */}
                      {!isDone ? (
                        <button onClick={() => handleTaskUpdate(task)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border-none cursor-pointer transition-all ${overdue ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}>
                          <ArrowRight size={12} /> Update
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 px-3 py-2 bg-slate-50 rounded-lg text-center">
                          {task.status === 'COMPLETED' ? '✓ Done' : 'Skipped'}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <OnboardingDetailModal open={onboardingDetailOpen} onboardingId={onboardingDetailId}
        onClose={() => { setOnboardingDetailOpen(false); setOnboardingDetailId(null); }} />
      <TaskStatusUpdateModal open={taskUpdateOpen} task={taskToUpdate}
        onClose={() => { setTaskUpdateOpen(false); setTaskToUpdate(null); }}
        onSuccess={handleTaskUpdateSuccess} />
    </div>
  );
}