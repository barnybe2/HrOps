'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2, X, Loader2, CalendarRange, Clock, Flag,
  FileText, UserPlus, PlayCircle, User, ChevronRight,
} from 'lucide-react';
import { assignOnboarding, getAvailablePrograms } from '@/services/onboarding.service';

interface OnboardingPromptProps {
  open: boolean;
  employee: any;
  user: any;
  onClose: () => void;
  onOnboardingStarted: () => void;
}

export default function OnboardingPrompt({
  open,
  employee,
  user,
  onClose,
  onOnboardingStarted,
}: OnboardingPromptProps) {
  const router = useRouter();
  const [step, setStep] = useState<'created' | 'assign' | 'success'>('created');
  const [programs, setPrograms] = useState<any[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignResult, setAssignResult] = useState<any>(null);

  useEffect(() => {
    if (open) {
      setStep('created');
      setPrograms([]);
      setSelectedProgramId('');
      setStartDate('');
      setAssignResult(null);
    }
  }, [open]);

  const loadPrograms = async () => {
    setLoadingPrograms(true);
    try {
      const data = await getAvailablePrograms();
      setPrograms(data || []);
      setStartDate(
        employee?.hire_date
          ? employee.hire_date.split('T')[0]
          : new Date().toISOString().split('T')[0],
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPrograms(false);
    }
  };

  const handleStartOnboarding = () => {
    setStep('assign');
    loadPrograms();
  };

  const handleAssign = async () => {
    if (!selectedProgramId) return;
    setIsAssigning(true);
    try {
      const result = await assignOnboarding({
        employee_id: employee.id,
        onboarding_program_id: selectedProgramId,
        start_date: startDate || undefined,
      });
      setAssignResult(result);
      setStep('success');
      onOnboardingStarted();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to assign onboarding');
    } finally {
      setIsAssigning(false);
    }
  };

  if (!open) return null;

  const fullName = employee
    ? `${employee.first_name || ''} ${employee.middle_name || ''} ${employee.last_name || ''}`.replace(/\s+/g, ' ').trim()
    : '';
  const initials = employee
    ? `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`.toUpperCase()
    : '?';
  const selectedProgram = programs.find((p) => p.id === selectedProgramId);

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[620px] max-w-[92%] max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        {/* ===== STEP 1: Employee Created ===== */}
        {step === 'created' && (
          <>
            <div className="px-8 pt-10 pb-6 text-center">
              {/* Success icon */}
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 size={34} className="text-green-500" />
              </div>

              <h2 className="text-xl font-extrabold text-slate-900 mb-2">
                Employee Created Successfully
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                <span className="font-semibold text-slate-700">{fullName}</span> has been added to the system
              </p>

              {/* Employee card */}
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200 text-left mb-6 mx-auto max-w-md">
                <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-base font-bold text-slate-800 shrink-0">
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 m-0 truncate">{fullName}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">{employee?.employee_code}</span>
                    {employee?.email && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-400 truncate">{employee.email}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* What's next info */}
              <div className="flex items-start gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200 text-left mb-2 mx-auto max-w-md">
                <PlayCircle size={16} className="text-blue-500 mt-0.5 shrink-0" />
                <p className="text-xs text-blue-700 m-0 leading-relaxed">
                  You can now <strong>start the onboarding process</strong> by assigning a program, or close this and do it later from the Onboarding Dashboard.
                </p>
              </div>
            </div>

            <div className="flex gap-3 px-8 pb-8 justify-center">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-lg bg-white text-slate-600 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleStartOnboarding}
                className="px-6 py-2.5 rounded-lg bg-[#0a0f1a] text-white text-sm font-bold border-none cursor-pointer flex items-center gap-2 hover:bg-slate-800 transition-colors"
              >
                <PlayCircle size={15} />
                Start Onboarding
              </button>
              <button
                onClick={() => {
                  onClose();
                  router.push('/dashboard/hr/employees');
                }}
                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-bold border-none cursor-pointer flex items-center gap-2 hover:bg-blue-700 transition-colors"
              >
                <UserPlus size={15} />
                Create Another
              </button>
            </div>
          </>
        )}

        {/* ===== STEP 2: Assign Program ===== */}
        {step === 'assign' && (
          <>
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 shrink-0">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 m-0">
                <PlayCircle size={18} className="text-violet-500" />
                Assign Onboarding Program
              </h3>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50"
              >
                <X size={16} className="text-slate-400" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto px-6 py-5">
              {/* Employee summary */}
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 mb-5">
                <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700 shrink-0">
                  {initials}
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-900">{fullName}</span>
                  <span className="text-xs text-slate-500 ml-2">({employee?.employee_code})</span>
                </div>
              </div>

              {loadingPrograms ? (
                <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 size={18} className="animate-spin" /> Loading programs...
                </div>
              ) : (
                <>
                  {/* Program list */}
                  <div className="mb-5">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
                      Select Program *
                    </label>
                    <div className="space-y-2 max-h-[280px] overflow-auto">
                      {programs.map((prog) => {
                        const isSelected = selectedProgramId === prog.id;
                        const taskCount = prog.onboarding_program_tasks?.length || 0;
                        const docCount = prog.onboarding_program_document_requirements?.length || 0;

                        return (
                          <label
                            key={prog.id}
                            className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer transition-all ${
                              isSelected
                                ? 'border-2 border-violet-500 bg-violet-50'
                                : 'border border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name="program"
                              value={prog.id}
                              checked={isSelected}
                              onChange={() => setSelectedProgramId(prog.id)}
                              className="mt-0.5 accent-violet-600"
                              style={{ width: '16px', height: '16px' }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="text-sm font-bold text-slate-900">{prog.name}</span>
                                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 bg-slate-100 rounded text-slate-500">
                                  {prog.code}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 bg-violet-100 text-violet-600 rounded">
                                  v{prog.version_no}
                                </span>
                              </div>
                              {prog.description && (
                                <p className="text-xs text-slate-500 m-0 mb-1.5 leading-relaxed">
                                  {prog.description}
                                </p>
                              )}
                              <div className="flex items-center gap-3">
                                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                  <Clock size={10} />
                                  {prog.duration_days}d
                                </span>
                                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                  <Flag size={10} />
                                  {taskCount} tasks
                                </span>
                                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                                  <FileText size={10} />
                                  {docCount} docs
                                </span>
                              </div>
                            </div>
                          </label>
                        );
                      })}

                      {programs.length === 0 && (
                        <div className="py-10 text-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                          <CalendarRange size={28} className="text-slate-300 mx-auto mb-2" />
                          No active onboarding programs available.
                          <br />
                          <span className="text-xs">Create one in Onboarding Management first.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Start date */}
                  {selectedProgramId && (
                    <div className="mb-4">
                      <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full max-w-[250px] border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none"
                      />
                      {startDate && selectedProgram && (
                        <p className="text-[11px] text-slate-400 mt-1.5">
                          Program ends:{' '}
                          {new Date(
                            new Date(startDate).getTime() +
                              selectedProgram.duration_days * 86400000,
                          ).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center px-6 py-4 border-t border-slate-200 shrink-0">
              <button
                onClick={() => setStep('created')}
                className="px-5 py-2.5 rounded-lg bg-slate-100 text-slate-600 text-sm font-bold border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleAssign}
                disabled={isAssigning || !selectedProgramId}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 transition-colors ${
                  isAssigning || !selectedProgramId
                    ? 'bg-slate-400 text-white cursor-not-allowed'
                    : 'bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800'
                }`}
              >
                {isAssigning ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <PlayCircle size={14} />
                )}
                Start Onboarding
              </button>
            </div>
          </>
        )}

        {/* ===== STEP 3: Success ===== */}
        {step === 'success' && assignResult && (
          <div className="px-8 pt-10 pb-8 text-center">
            {/* Success icon */}
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
              <PlayCircle size={30} className="text-green-500" />
            </div>

            <h2 className="text-xl font-extrabold text-slate-900 mb-2">
              Onboarding Started!
            </h2>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              <span className="font-semibold text-slate-700">{fullName}</span>'s onboarding program has been
              initiated.
              <br />
              Task owners have been notified.
            </p>

            {/* Summary cards */}
            <div className="grid grid-cols-3 gap-3 mb-8 max-w-sm mx-auto">
              {[
                {
                  label: 'Tasks',
                  value: assignResult.employee_onboarding_tasks?.length || 0,
                  color: 'text-blue-600',
                  bg: 'bg-blue-50',
                  border: 'border-blue-200',
                },
                {
                  label: 'Documents',
                  value: assignResult.employee_onboarding_documents?.length || 0,
                  color: 'text-emerald-600',
                  bg: 'bg-emerald-50',
                  border: 'border-emerald-200',
                },
                {
                  label: 'Reviews',
                  value: assignResult.employee_onboarding_reviews?.length || 0,
                  color: 'text-violet-600',
                  bg: 'bg-violet-50',
                  border: 'border-violet-200',
                },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`p-4 ${s.bg} rounded-xl border ${s.border}`}
                >
                  <p className={`text-2xl font-extrabold m-0 ${s.color}`}>{s.value}</p>
                  <p className="text-[11px] font-semibold text-slate-500 m-0 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Program info */}
            {assignResult.onboarding_programs && (
              <div className="flex items-center justify-center gap-2 mb-6 text-xs text-slate-400">
                <CalendarRange size={12} />
                <span>
                  {assignResult.onboarding_programs.name} v{assignResult.onboarding_programs.version_no}
                </span>
                <span>·</span>
                <Clock size={12} />
                <span>{assignResult.onboarding_programs.duration_days} days</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 justify-center">
              <button
                onClick={onClose}
                className="px-7 py-2.5 rounded-lg bg-[#0a0f1a] text-white text-sm font-bold border-none cursor-pointer hover:bg-slate-800 transition-colors"
              >
                Done
              </button>
              <button
                onClick={() => {
                  onClose();
                  router.push('/dashboard/hr/onboarding');
                }}
                className="px-6 py-2.5 rounded-lg bg-white text-slate-700 text-sm font-bold border border-slate-300 cursor-pointer flex items-center gap-2 hover:bg-slate-50 transition-colors"
              >
                <CalendarRange size={14} />
                View Dashboard
              </button>
              <button
                onClick={() => {
                  onClose();
                  router.push('/dashboard/hr/employees');
                }}
                className="px-6 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-bold border-none cursor-pointer flex items-center gap-2 hover:bg-blue-700 transition-colors"
              >
                <UserPlus size={14} />
                Create Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}