'use client';

import { useEffect, useState } from 'react';
import {
  X, Loader2, User, Clock, Flag, FileText, CheckCircle2,
  CalendarRange, Building2, Mail, Phone, Circle, AlertTriangle,
  Pause, SkipForward, PlayCircle, BarChart3,
} from 'lucide-react';
import { getOnboarding } from '@/services/onboarding.service';

interface Props {
  open: boolean;
  onboardingId: string | null;
  onClose: () => void;
}

const getTaskStatusConfig = (status: string) => {
  switch (status) {
    case 'COMPLETED': return { bg: 'bg-green-100', text: 'text-green-700', label: 'Completed', Icon: CheckCircle2 };
    case 'IN_PROGRESS': return { bg: 'bg-blue-100', text: 'text-blue-700', label: 'In Progress', Icon: PlayCircle };
    case 'ON_HOLD': return { bg: 'bg-amber-100', text: 'text-amber-700', label: 'On Hold', Icon: Pause };
    case 'SKIPPED': return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Skipped', Icon: SkipForward };
    default: return { bg: 'bg-slate-100', text: 'text-slate-500', label: 'Not Started', Icon: Circle };
  }
};

const getDocStatusColor = (status: string) => {
  switch (status) {
    case 'VERIFIED': case 'APPROVED': return 'bg-green-100 text-green-700';
    case 'SUBMITTED': return 'bg-blue-100 text-blue-700';
    case 'REJECTED': return 'bg-red-100 text-red-700';
    default: return 'bg-slate-100 text-slate-500';
  }
};

const getOnboardingStatusStyle = (status: string) => {
  switch (status) {
    case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700';
    case 'COMPLETED': return 'bg-green-100 text-green-700';
    case 'CANCELLED': return 'bg-red-100 text-red-700';
    default: return 'bg-slate-100 text-slate-500';
  }
};

const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export default function OnboardingDetailModal({ open, onboardingId, onClose }: Props) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && onboardingId) {
      setLoading(true);
      setData(null);
      getOnboarding(onboardingId)
        .then(d => setData(d))
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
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
  const initials = fullName !== '—'
    ? fullName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[860px] max-w-[95%] max-h-[94vh] overflow-hidden shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex justify-between items-center px-7 py-5 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-blue-100 flex items-center justify-center">
              <CalendarRange size={18} className="text-blue-600" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 m-0">Onboarding Details</h3>
              {prog && (
                <p className="text-[11px] text-slate-500 m-0 mt-0.5">
                  {prog.name} v{prog.version_no} · {prog.duration_days}d program
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {data && (
              <span className={`text-[11px] font-bold px-3 py-1 rounded-lg ${getOnboardingStatusStyle(data.status)}`}>
                {data.status?.replace(/_/g, ' ')}
              </span>
            )}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50"
            >
              <X size={18} className="text-slate-400" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-7 py-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
              <Loader2 size={22} className="animate-spin" /> Loading...
            </div>
          ) : !data ? (
            <div className="py-20 text-center">
              <AlertTriangle size={36} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-500">Could not load onboarding data</p>
            </div>
          ) : (
            <>
              {/* Top section: Employee + Progress + Info */}
              <div className="grid grid-cols-5 gap-4 mb-6">
                {/* Employee card — 3 cols */}
                <div className="col-span-3 p-5 bg-white rounded-xl border border-slate-200">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center text-lg font-bold text-slate-800 shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-bold text-slate-900 m-0 truncate">{fullName}</p>
                      <p className="text-xs text-slate-500 m-0 mt-0.5">{emp?.employee_code}</p>
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        {emp?.email && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1"><Mail size={10} />{emp.email}</span>
                        )}
                        {emp?.phone_number && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1"><Phone size={10} />{emp.phone_number}</span>
                        )}
                        {emp?.positions?.title && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1"><Building2 size={10} />{emp.positions.title}</span>
                        )}
                        {emp?.organization_nodes?.name && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1"><Building2 size={10} />{emp.organization_nodes.name}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress — 1 col */}
                <div className="p-5 bg-white rounded-xl border border-slate-200 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 size={14} className="text-blue-500" />
                    <p className="text-[11px] font-bold text-slate-500 uppercase m-0">Progress</p>
                  </div>
                  <p className="text-3xl font-extrabold text-slate-900 m-0">{progress}%</p>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-3">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${progress >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2 m-0">{completedTasks}/{tasks.length} tasks</p>
                </div>

                {/* Info — 1 col */}
                <div className="p-5 bg-white rounded-xl border border-slate-200">
                  <p className="text-[11px] font-bold text-slate-500 uppercase m-0 mb-3">Info</p>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <CalendarRange size={11} className="text-slate-400 shrink-0" />
                      <span className="truncate">Start: {fmtDate(data.start_date)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Clock size={11} className="text-slate-400 shrink-0" />
                      <span className="truncate">Target: {fmtDate(data.target_completion_date)}</span>
                    </div>
                    {coord && (
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <User size={11} className="text-slate-400 shrink-0" />
                        <span className="truncate">{coord.full_name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Summary pills */}
              <div className="flex items-center gap-2 mb-5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-200">
                  {tasks.length} Tasks
                </span>
                {completedTasks > 0 && (
                  <span className="text-[11px] font-bold text-green-600 px-3 py-1.5 bg-green-50 rounded-lg border border-green-200">
                    {completedTasks} Completed
                  </span>
                )}
                {inProgressTasks > 0 && (
                  <span className="text-[11px] font-bold text-blue-600 px-3 py-1.5 bg-blue-50 rounded-lg border border-blue-200">
                    {inProgressTasks} In Progress
                  </span>
                )}
                {blockedTasks > 0 && (
                  <span className="text-[11px] font-bold text-amber-600 px-3 py-1.5 bg-amber-50 rounded-lg border border-amber-200">
                    {blockedTasks} Blocked
                  </span>
                )}
                {docs.length > 0 && (
                  <span className="text-[11px] font-bold text-emerald-600 px-3 py-1.5 bg-emerald-50 rounded-lg border border-emerald-200">
                    {docs.length} Documents
                  </span>
                )}
                {reviews.length > 0 && (
                  <span className="text-[11px] font-bold text-violet-600 px-3 py-1.5 bg-violet-50 rounded-lg border border-violet-200">
                    {reviews.length} Reviews
                  </span>
                )}
              </div>

              {/* Tasks */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-5">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
                  <Flag size={14} className="text-blue-500" />
                  <h2 className="text-sm font-bold text-slate-900 m-0">Tasks</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {tasks.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-slate-400">No tasks assigned</div>
                  ) : (
                    tasks.map((task: any, idx: number) => {
                      const tt = task.onboarding_program_tasks?.onboarding_task_types;
                      const sc = getTaskStatusConfig(task.status);
                      const SIcon = sc.Icon;
                      const pct = Number(task.completion_percentage || 0);
                      const ownerNode = task.organization_nodes?.name || tt?.organization_nodes?.name || '—';
                      const priority = tt?.task_priorities;
                      const assignee = task.employees_employee_onboarding_tasks_assigned_employee_idToemployees;

                      return (
                        <div key={task.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50/50 transition-colors">
                          <span className="text-[11px] font-bold text-slate-400 w-5 text-center shrink-0">{idx + 1}</span>
                          <div className={`w-7 h-7 rounded-lg ${sc.bg} flex items-center justify-center shrink-0`}>
                            <SIcon size={13} className={sc.text} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-sm font-semibold text-slate-900 truncate">{tt?.name || '—'}</span>
                              {task.is_blocked && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-600 shrink-0">Blocked</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="text-[10px] text-slate-400 flex items-center gap-1"><Building2 size={9} />{ownerNode}</span>
                              {priority && (
                                <span className="text-[10px] font-semibold flex items-center gap-1" style={{ color: priority.color || '#64748b' }}>
                                  <Flag size={9} />{priority.name}
                                </span>
                              )}
                              {assignee && (
                                <span className="text-[10px] text-slate-400 flex items-center gap-1"><User size={9} />{assignee.full_name}</span>
                              )}
                              <span className="text-[10px] text-slate-400">Due: {fmtDate(task.due_date)}</span>
                            </div>
                          </div>
                          <div className="w-16 shrink-0">
                            <div className="text-[10px] font-bold text-slate-700 text-right mb-1">{pct}%</div>
                            <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${pct >= 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded shrink-0 ${sc.bg} ${sc.text}`}>
                            {sc.label}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Documents & Reviews side by side */}
              <div className="grid grid-cols-2 gap-4">
                {/* Documents */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2">
                    <FileText size={14} className="text-emerald-500" />
                    <h2 className="text-sm font-bold text-slate-900 m-0">Documents ({docs.length})</h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {docs.length === 0 ? (
                      <div className="px-5 py-8 text-center text-sm text-slate-400">No documents</div>
                    ) : (
                      docs.map((doc: any) => {
                        const dt = doc.onboarding_program_document_requirements?.document_types;
                        const mandatory = doc.onboarding_program_document_requirements?.is_mandatory;
                        return (
                          <div key={doc.id} className="px-5 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText size={12} className="text-slate-400 shrink-0" />
                              <span className="text-sm font-medium text-slate-800 truncate">{dt?.name || '—'}</span>
                              {mandatory && <span className="text-[9px] font-bold text-red-500 shrink-0">*</span>}
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${getDocStatusColor(doc.status)}`}>
                              {doc.status}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Reviews */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200 flex items-center gap-2">
                    <CalendarRange size={14} className="text-violet-500" />
                    <h2 className="text-sm font-bold text-slate-900 m-0">Reviews ({reviews.length})</h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {reviews.length === 0 ? (
                      <div className="px-5 py-8 text-center text-sm text-slate-400">No reviews</div>
                    ) : (
                      reviews.map((rev: any) => {
                        const tmpl = rev.review_templates;
                        const qCount = tmpl?.review_template_questions?.length || 0;
                        const revColor = rev.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-700'
                          : rev.status === 'IN_PROGRESS'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-slate-100 text-slate-500';
                        return (
                          <div key={rev.id} className="px-5 py-3 flex items-center justify-between">
                            <div className="min-w-0">
                              <span className="text-sm font-medium text-slate-800 truncate block">{tmpl?.name || '—'}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-slate-400">{qCount} questions</span>
                                <span className="text-[10px] text-slate-400">Due: {fmtDate(rev.due_date)}</span>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${revColor}`}>
                              {rev.status?.replace(/_/g, ' ')}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-7 py-4 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}