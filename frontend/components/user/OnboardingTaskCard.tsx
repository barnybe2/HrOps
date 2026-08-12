'use client';

import {
  Circle, PlayCircle, CheckCircle2, Pause, SkipForward, AlertTriangle,
  Clock, User, Building2, Flag, Lock,
} from 'lucide-react';
import type { OnboardingTask } from '@/services/user-onboarding.service';

interface Props {
  task: OnboardingTask;
  index: number;
}

const STATUS_CONFIG: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  NOT_STARTED: { icon: Circle, color: 'text-slate-400', bg: 'bg-slate-100', label: 'Not Started' },
  IN_PROGRESS: { icon: PlayCircle, color: 'text-blue-600', bg: 'bg-blue-100', label: 'In Progress' },
  ON_HOLD: { icon: Pause, color: 'text-amber-600', bg: 'bg-amber-100', label: 'On Hold' },
  COMPLETED: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-100', label: 'Completed' },
  SKIPPED: { icon: SkipForward, color: 'text-slate-400', bg: 'bg-slate-100', label: 'Skipped' },
};

export default function OnboardingTaskCard({ task, index }: Props) {
  const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.NOT_STARTED;
  const StatusIcon = statusConfig.icon;
  const isCompleted = task.status === 'COMPLETED' || task.status === 'SKIPPED';

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isOverdue = () => {
    if (!task.dueDate || isCompleted) return false;
    return new Date(task.dueDate) < new Date();
  };

  return (
    <div
      className={`bg-white rounded-xl border transition-all ${
        task.isBlocked
          ? 'border-amber-300 bg-amber-50/30'
          : isCompleted
          ? 'border-slate-200 opacity-60'
          : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          {/* Sequence Number */}
          <div className={`w-8 h-8 rounded-lg ${statusConfig.bg} flex items-center justify-center shrink-0`}>
            <span className={`text-xs font-bold ${statusConfig.color}`}>{index + 1}</span>
          </div>

          {/* Task Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h4 className={`text-sm font-semibold ${isCompleted ? 'text-slate-500' : 'text-slate-900'}`}>
                {task.name}
              </h4>
              {task.isMandatory && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                  REQUIRED
                </span>
              )}
              {task.isBlocked && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 flex items-center gap-0.5">
                  <Lock size={8} /> BLOCKED
                </span>
              )}
            </div>

            {task.description && (
              <p className={`text-xs leading-relaxed mb-2 ${isCompleted ? 'text-slate-400' : 'text-slate-500'}`}>
                {task.description}
              </p>
            )}

            {/* Meta info */}
            <div className="flex items-center gap-4 flex-wrap">
              {/* Status */}
              <div className="flex items-center gap-1.5">
                <StatusIcon size={12} className={statusConfig.color} />
                <span className={`text-[11px] font-semibold ${statusConfig.color}`}>
                  {statusConfig.label}
                </span>
              </div>

              {/* Due date */}
              {task.dueDate && (
                <div className={`flex items-center gap-1 ${isOverdue() ? 'text-red-600' : 'text-slate-500'}`}>
                  <Clock size={10} />
                  <span className="text-[11px] font-medium">
                    Due: {formatDate(task.dueDate)}
                    {isOverdue() && <span className="ml-1 font-bold">(Overdue)</span>}
                  </span>
                </div>
              )}

              {/* Priority */}
              {task.priority && (
                <div className="flex items-center gap-1">
                  <Flag size={10} style={{ color: task.priority.color || '#64748b' }} />
                  <span className="text-[11px] font-medium" style={{ color: task.priority.color || '#64748b' }}>
                    {task.priority.name}
                  </span>
                </div>
              )}

              {/* Category */}
              {task.category && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: task.category.color ? `${task.category.color}20` : '#f1f5f9',
                    color: task.category.color || '#64748b',
                  }}
                >
                  {task.category.name}
                </span>
              )}
            </div>

            {/* Owner info */}
            <div className="mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  {/* Department */}
                  <div className="flex items-center gap-1.5">
                    <Building2 size={11} className="text-slate-400" />
                    <span className="text-[11px] text-slate-600 font-medium">{task.owner.nodeName}</span>
                  </div>

                  {/* Assigned employee */}
                  {task.owner.assignedEmployee && (
                    <div className="flex items-center gap-1.5">
                      <User size={11} className="text-slate-400" />
                      <span className="text-[11px] text-slate-600">
                        {task.owner.assignedEmployee.name}
                        {task.owner.assignedEmployee.position && (
                          <span className="text-slate-400"> • {task.owner.assignedEmployee.position}</span>
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Progress */}
                {!isCompleted && task.completionPercentage > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${task.completionPercentage}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">{task.completionPercentage}%</span>
                  </div>
                )}

                {/* Completed date */}
                {task.status === 'COMPLETED' && task.completedDate && (
                  <span className="text-[10px] text-green-600 font-medium flex items-center gap-1">
                    <CheckCircle2 size={10} />
                    Completed {formatDate(task.completedDate)}
                  </span>
                )}
              </div>
            </div>

            {/* Blocked reason */}
            {task.isBlocked && task.remarks && (
              <div className="mt-2 flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
                <AlertTriangle size={12} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-700">{task.remarks}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}