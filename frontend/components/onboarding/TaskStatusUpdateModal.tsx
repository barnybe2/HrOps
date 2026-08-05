'use client';

import { useEffect, useState } from 'react';
import { X, Loader2, Flag, Building2, User, Clock, Calendar, Shield, UserPlus, AlertCircle, CheckCircle2, Key, ToggleLeft, ToggleRight, Sparkles } from 'lucide-react';
import { getTaskStatuses, updateTaskStatus, checkAdminTask, adminCompleteTask, getAvailableRoles } from '@/services/onboarding.service';

interface Props {
  open: boolean;
  task: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function TaskStatusUpdateModal({ open, task, onClose, onSuccess }: Props) {
  const [statuses, setStatuses] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [percentage, setPercentage] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [adminCheck, setAdminCheck] = useState<any>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [username, setUsername] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);

  useEffect(() => {
    if (open && task?.id) {
      setLoading(true);
      setCheckingAdmin(true);
      setAdminCheck(null);
      setAdminMode(false);
      setUsername('');
      setSelectedRoleId('');
      setUsernameError('');
      setRoles([]);
      setSuggestions([]);

      getTaskStatuses()
        .then(d => setStatuses(Array.isArray(d) ? d : []))
        .catch(() => setStatuses([]))
        .finally(() => setLoading(false));

      checkAdminTask(task.id)
        .then(data => {
          setAdminCheck(data);
          if (data?.usernameSuggestions?.suggestions) {
            setSuggestions(data.usernameSuggestions.suggestions);
            if (data.usernameSuggestions.defaultUsername) setUsername(data.usernameSuggestions.defaultUsername);
          }
        })
        .catch(() => setAdminCheck(null))
        .finally(() => setCheckingAdmin(false));

      if (task) {
        setSelectedStatus(task.status || 'NOT_STARTED');
        setPercentage(Number(task.completion_percentage || 0));
        setRemarks('');
      }
    }
  }, [open, task]);

  useEffect(() => {
    if (adminMode && roles.length === 0) {
      setLoadingRoles(true);
      getAvailableRoles()
        .then(r => setRoles(Array.isArray(r) ? r : []))
        .catch(() => setRoles([]))
        .finally(() => setLoadingRoles(false));
    }
  }, [adminMode, roles.length]);

  useEffect(() => {
    if (selectedStatus === 'COMPLETED') setPercentage(100);
    else if (selectedStatus === 'NOT_STARTED') setPercentage(0);
  }, [selectedStatus]);

  const validateUsername = (value: string) => {
    if (!value) { setUsernameError('Username is required'); return false; }
    if (value.length < 3) { setUsernameError('Username must be at least 3 characters'); return false; }
    if (!/^[a-zA-Z0-9._@-]+$/.test(value)) { setUsernameError('Only letters, numbers, dots, underscores, @ and hyphens allowed'); return false; }
    setUsernameError('');
    return true;
  };

  const handleSelectSuggestion = (suggestion: any) => {
    setUsername(suggestion.username);
    setUsernameError('');
  };

  const handleSave = async () => {
    if (!task?.id) return;

    if (adminMode) {
      if (!validateUsername(username)) return;
      if (!selectedRoleId) { alert('Please select a role'); return; }
      setSaving(true);
      try {
        await adminCompleteTask(task.id, { username, role_id: selectedRoleId, remarks: remarks || undefined });
        onSuccess();
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Failed to create user account');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!selectedStatus) return;
    setSaving(true);
    try {
      await updateTaskStatus(task.id, { status: selectedStatus, completion_percentage: percentage, remarks: remarks || undefined });
      onSuccess();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (!open || !task) return null;

  const tt = task.onboarding_program_tasks?.onboarding_task_types;
  const emp = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
  const prog = task.employee_onboarding?.onboarding_programs;
  const priority = tt?.task_priorities;
  const ownerNode = task.organization_nodes?.name || tt?.organization_nodes?.name || '—';
  const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'COMPLETED' && task.status !== 'SKIPPED';
  const daysOverdue = task.due_date ? Math.max(0, Math.floor((Date.now() - new Date(task.due_date).getTime()) / (1000 * 60 * 60 * 24))) : 0;
  const selectedStatusObj = statuses.find(s => s.code === selectedStatus);
  const currentStatusObj = statuses.find(s => s.code === task.status);
  const selectedRole = roles.find(r => r.id === selectedRoleId);
  const canShowAdminToggle = adminCheck?.userAccess?.hasAdminAccess && !adminCheck?.existingUser?.hasAccount;

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[640px] max-w-[92%] max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="flex justify-between items-center px-6 py-5 border-b border-slate-200 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900 m-0">{adminMode ? 'Create User Account & Complete Task' : 'Update Task Status'}</h3>
              {adminMode && <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-100 text-violet-700">ADMIN</span>}
            </div>
            <p className="text-xs text-slate-500 m-0 mt-1">{adminMode ? 'Create system account for the employee and complete this task' : 'Change progress and status for this task'}</p>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50"><X size={16} className="text-slate-400" /></button>
        </div>

        <div className="flex-1 overflow-auto px-6 py-5">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 mb-5">
            <p className="text-sm font-bold text-slate-900 m-0 mb-2">{tt?.name || 'Task'}</p>
            <div className="flex items-center gap-3 flex-wrap">
              {emp && <span className="text-[11px] text-slate-500 flex items-center gap-1"><User size={10} />{emp.full_name}</span>}
              {prog && <span className="text-[11px] text-slate-500 flex items-center gap-1"><Calendar size={10} />{prog.name}</span>}
              <span className="text-[11px] text-slate-500 flex items-center gap-1"><Building2 size={10} />{ownerNode}</span>
              {priority && <span className="text-[11px] font-semibold flex items-center gap-1" style={{ color: priority.color || '#64748b' }}><Flag size={10} />{priority.name}</span>}
              <span className="text-[11px] text-slate-500 flex items-center gap-1"><Clock size={10} />Due: {fmtDate(task.due_date)}</span>
            </div>
            {currentStatusObj && !adminMode && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Current:</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: currentStatusObj.color || '#94a3b8' }} />
                  <span className="text-xs font-bold" style={{ color: currentStatusObj.color || '#94a3b8' }}>{currentStatusObj.name}</span>
                </div>
                <span className="text-[10px] text-slate-400">({Number(task.completion_percentage || 0)}%)</span>
              </div>
            )}
            {isOverdue && <div className="mt-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg"><p className="text-[11px] font-bold text-red-600 m-0">⚠ This task is {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue</p></div>}
            {task.is_blocked && <div className="mt-3 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg"><p className="text-[11px] font-bold text-amber-600 m-0">⚠ This task is currently blocked by dependencies</p></div>}
          </div>

          {checkingAdmin && <div className="flex items-center justify-center gap-2 py-4 text-slate-400 text-sm"><Loader2 size={14} className="animate-spin" /> Checking permissions...</div>}

          {!checkingAdmin && canShowAdminToggle && (
            <div className="mb-5 p-4 bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center shrink-0"><Shield size={18} className="text-violet-600" /></div>
                  <div>
                    <p className="text-sm font-bold text-violet-900 m-0">Admin Action Available</p>
                    <p className="text-[11px] text-violet-600 m-0 mt-0.5">Create user account for <strong>{adminCheck?.employee?.fullName}</strong></p>
                  </div>
                </div>
                <button type="button" onClick={() => setAdminMode(!adminMode)} className="flex items-center gap-2 px-4 py-2 rounded-lg transition-all" style={{ backgroundColor: adminMode ? '#7c3aed' : '#e2e8f0', color: adminMode ? '#fff' : '#64748b' }}>
                  {adminMode ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                  <span className="text-xs font-bold">{adminMode ? 'Enabled' : 'Enable'}</span>
                </button>
              </div>
            </div>
          )}

          {!checkingAdmin && adminCheck?.existingUser?.hasAccount && (
            <div className="mb-5 p-4 bg-green-50 border border-green-200 rounded-xl">
              <div className="flex items-center gap-2"><CheckCircle2 size={16} className="text-green-600" /><p className="text-sm font-bold text-green-800 m-0">Account Already Exists</p></div>
              <p className="text-xs text-green-700 m-0 mt-1">This employee already has a user account: <strong>{adminCheck.existingUser.username}</strong></p>
            </div>
          )}

          {adminMode && (
            <>
              <div className="mb-5">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Username <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2"><UserPlus size={16} className="text-slate-400" /></div>
                  <input type="text" value={username} onChange={e => { setUsername(e.target.value); validateUsername(e.target.value); }} placeholder="Enter username for the new account" className={`w-full border rounded-lg pl-10 pr-4 py-3 text-sm font-medium text-slate-800 outline-none transition-colors ${usernameError ? 'border-red-400 bg-red-50' : 'border-slate-300 focus:border-violet-400'}`} />
                </div>
                {usernameError && <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={10} /> {usernameError}</p>}

                {suggestions.length > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center gap-2 mb-2"><Sparkles size={12} className="text-violet-500" /><span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Click to use a suggestion</span></div>
                    <div className="flex flex-wrap gap-2">
                      {suggestions.map(s => (
                        <button key={s.code} type="button" onClick={() => handleSelectSuggestion(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${username === s.username ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-violet-100 hover:text-violet-700 border border-slate-200'}`}>
                          {s.is_default && <span className="text-[8px]">⭐</span>}
                          <span className="font-mono">{s.username}</span>
                          <span className="text-[9px] opacity-60">({s.label})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-5">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-3">Assign Role <span className="text-red-500">*</span></label>
                {loadingRoles ? (
                  <div className="py-6 text-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300"><Loader2 size={14} className="animate-spin mx-auto mb-2" />Loading roles...</div>
                ) : roles.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300">No roles available</div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 max-h-[180px] overflow-y-auto">
                    {roles.map(role => {
                      const isSelected = selectedRoleId === role.id;
                      return (
                        <button key={role.id} type="button" onClick={() => setSelectedRoleId(role.id)} className="text-left transition-all" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderRadius: '10px', border: isSelected ? '2px solid #7c3aed' : '2px solid #e2e8f0', backgroundColor: isSelected ? '#f5f3ff' : '#fff', cursor: 'pointer' }}>
                          <div className="shrink-0" style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: isSelected ? '#ede9fe' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Key size={14} className={isSelected ? 'text-violet-600' : 'text-slate-400'} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className={`text-sm font-bold m-0 ${isSelected ? 'text-violet-700' : 'text-slate-800'}`}>{role.name}</p>
                              {role.is_system_role && <span className="text-[8px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">SYSTEM</span>}
                            </div>
                            {role.description && <p className="text-[10px] text-slate-400 m-0 mt-0.5 truncate">{role.description}</p>}
                          </div>
                          {isSelected && <div className="w-5 h-5 rounded-full bg-violet-600 flex items-center justify-center shrink-0"><CheckCircle2 size={12} className="text-white" /></div>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {!adminMode && !checkingAdmin && (
            <>
              <div className="mb-5">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-3">Select New Status</label>
                {loading ? (
                  <div className="flex items-center gap-2 py-6 justify-center text-slate-400 text-sm"><Loader2 size={14} className="animate-spin" /> Loading statuses...</div>
                ) : statuses.length === 0 ? (
                  <div className="py-6 text-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300">No statuses configured</div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {statuses.map(s => {
                      const isSelected = selectedStatus === s.code;
                      const statusColor = s.color || '#94a3b8';
                      return (
                        <button key={s.id} type="button" onClick={() => setSelectedStatus(s.code)} className="text-left transition-all" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderRadius: '12px', border: isSelected ? `2px solid ${statusColor}` : '2px solid #e2e8f0', backgroundColor: isSelected ? `${statusColor}10` : '#fff', cursor: 'pointer' }}>
                          <div className="shrink-0" style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: `${statusColor}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ width: isSelected ? '14px' : '10px', height: isSelected ? '14px' : '10px', borderRadius: '50%', backgroundColor: statusColor, transition: 'all 0.15s' }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold m-0" style={{ color: isSelected ? statusColor : '#1e293b' }}>{s.name}</p>
                            {s.description && <p className="text-[10px] text-slate-400 m-0 mt-0.5 truncate">{s.description}</p>}
                          </div>
                          {isSelected && <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0" style={{ borderColor: statusColor }}><div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: statusColor }} /></div>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">Completion</label>
                  <span className="text-lg font-extrabold" style={{ color: selectedStatusObj?.color || '#94a3b8' }}>{percentage}%</span>
                </div>
                <div className="relative">
                  <input type="range" min={0} max={100} step={5} value={percentage} onChange={e => setPercentage(parseInt(e.target.value))} disabled={selectedStatus === 'COMPLETED' || selectedStatus === 'NOT_STARTED'} className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" style={{ accentColor: selectedStatusObj?.color || '#3b82f6' }} />
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2"><div className="h-full rounded-full transition-all duration-200" style={{ width: `${percentage}%`, backgroundColor: selectedStatusObj?.color || '#3b82f6' }} /></div>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-[10px] text-slate-400">0%</span>
                  <span className="text-[10px] text-slate-400">{selectedStatus === 'COMPLETED' ? 'Auto-set to 100%' : selectedStatus === 'NOT_STARTED' ? 'Auto-set to 0%' : 'Drag to adjust'}</span>
                  <span className="text-[10px] text-slate-400">100%</span>
                </div>
              </div>
            </>
          )}

          <div className="mb-4">
            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Remarks <span className="text-[10px] font-normal text-slate-400 normal-case">(optional)</span></label>
            <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} placeholder={adminMode ? "Add notes about the account setup..." : "Add notes about this update..."} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none resize-none focus:border-blue-400" />
          </div>

          {adminMode && username && selectedRoleId && (
            <div className="p-3 bg-violet-50 border border-violet-200 rounded-lg">
              <p className="text-[11px] font-bold text-violet-800 m-0 mb-1">Action Summary</p>
              <div className="text-xs text-violet-700 space-y-1">
                <div className="flex items-center gap-2"><UserPlus size={11} /><span>Create account: <strong className="font-mono">{username}</strong></span></div>
                <div className="flex items-center gap-2"><Key size={11} /><span>Assign role: <strong>{selectedRole?.name}</strong></span></div>
                <div className="flex items-center gap-2"><CheckCircle2 size={11} /><span>Complete task: <strong>{tt?.name}</strong></span></div>
              </div>
            </div>
          )}

          {!adminMode && selectedStatus !== task.status && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-[11px] font-bold text-blue-800 m-0 mb-1">Change Summary</p>
              <div className="flex items-center gap-2 text-xs text-blue-700">
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: currentStatusObj?.color || '#94a3b8' }} /><span>{currentStatusObj?.name || task.status}</span></div>
                <span className="text-blue-400">→</span>
                <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedStatusObj?.color || '#94a3b8' }} /><span className="font-bold">{selectedStatusObj?.name || selectedStatus}</span></div>
                <span className="text-blue-400 ml-1">|</span>
                <span>{Number(task.completion_percentage || 0)}% → <span className="font-bold">{percentage}%</span></span>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg bg-white text-slate-700 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50">Cancel</button>
          {adminMode ? (
            <button onClick={handleSave} disabled={saving || !username || !selectedRoleId || !!usernameError} className="px-6 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 transition-colors" style={{ backgroundColor: saving || !username || !selectedRoleId || !!usernameError ? '#94a3b8' : '#7c3aed', color: '#fff', cursor: saving || !username || !selectedRoleId || !!usernameError ? 'not-allowed' : 'pointer' }}>
              {saving && <Loader2 size={14} className="animate-spin" />}<UserPlus size={14} />Create Account & Complete
            </button>
          ) : (
            <button onClick={handleSave} disabled={saving || !selectedStatus} className="px-6 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 transition-colors" style={{ backgroundColor: saving || !selectedStatus ? '#94a3b8' : (selectedStatusObj?.color || '#0a0f1a'), color: '#fff', cursor: saving || !selectedStatus ? 'not-allowed' : 'pointer' }}>
              {saving && <Loader2 size={14} className="animate-spin" />}Update Status
            </button>
          )}
        </div>
      </div>
    </div>
  );
}