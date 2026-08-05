'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import {
  Search, Loader2, User, Clock, Flag, FileText,
  CheckCircle2, CalendarRange, BarChart3, Eye,
  X, PlayCircle, UserPlus,
} from 'lucide-react';
import { getActiveOnboardings, getAvailablePrograms, assignOnboarding } from '@/services/onboarding.service';
import { getEmployees } from '@/services/employee.service';
import OnboardingDetailModal from '@/components/onboarding/OnboardingDetailModal';

export default function OnboardingDashboardPage() {
  const router = useRouter();
  const [onboardings, setOnboardings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [loadingModal, setLoadingModal] = useState(false);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => { loadOnboardings(); }, [statusFilter]);

  const loadOnboardings = async () => {
    setLoading(true);
    try {
      const data = await getActiveOnboardings({
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        search: search || undefined,
      });
      setOnboardings(data || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const openAssignModal = async () => {
    setAssignModalOpen(true);
    setSelectedEmployeeId(''); setSelectedProgramId('');
    setStartDate(''); setEmployeeSearch('');
    setLoadingModal(true);
    try {
      const [emps, progs] = await Promise.all([getEmployees(), getAvailablePrograms()]);
      setEmployees((emps || []).filter((e: any) => e.is_active));
      setPrograms(progs || []);
    } catch (err) { console.error(err); }
    finally { setLoadingModal(false); }
  };

  const handleAssign = async () => {
    if (!selectedEmployeeId || !selectedProgramId) return;
    setIsAssigning(true);
    try {
      await assignOnboarding({ employee_id: selectedEmployeeId, onboarding_program_id: selectedProgramId, start_date: startDate || undefined });
      setAssignModalOpen(false); loadOnboardings();
    } catch (err: any) { alert(err?.response?.data?.message || 'Failed'); }
    finally { setIsAssigning(false); }
  };

  const getStatusStyle = (s: string) => {
    switch (s) { case 'IN_PROGRESS': return 'bg-blue-100 text-blue-600'; case 'COMPLETED': return 'bg-green-100 text-green-600'; case 'CANCELLED': return 'bg-red-100 text-red-600'; default: return 'bg-slate-100 text-slate-500'; }
  };
  const getStatusLabel = (s: string) => {
    switch (s) { case 'IN_PROGRESS': return 'In Progress'; case 'COMPLETED': return 'Completed'; case 'CANCELLED': return 'Cancelled'; case 'DRAFT': return 'Draft'; default: return s; }
  };

  const onboardedIds = new Set(
    onboardings.filter(o => o.status === 'IN_PROGRESS' || o.status === 'DRAFT')
      .map(o => o.employees_employee_onboarding_employee_idToemployees?.id).filter(Boolean),
  );

  const availableEmployees = employees.filter(e => {
    if (onboardedIds.has(e.id)) return false;
    if (!employeeSearch) return true;
    const q = employeeSearch.toLowerCase();
    const name = (e.full_name || `${e.first_name} ${e.last_name}`).toLowerCase();
    return name.includes(q) || (e.employee_code || '').toLowerCase().includes(q);
  });

  const selectedEmployee = employees.find(e => e.id === selectedEmployeeId);
  const selectedProgram = programs.find(p => p.id === selectedProgramId);

  return (
    <RoleGuard allowedRoles={['HR_ADMIN']}>
      <PermissionGuard permission="VIEW_ONBOARDING">
        <div className="flex flex-col gap-5">

          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-[22px] font-extrabold text-slate-900 m-0">Onboarding Dashboard</h1>
              <p className="text-[13px] text-slate-500 mt-1 m-0">Track and manage employee onboarding progress</p>
            </div>
            <button onClick={openAssignModal} className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a0f1a] text-white text-sm font-bold border-none cursor-pointer hover:bg-slate-800 transition-colors">
              <PlayCircle size={15} /> Start Onboarding
            </button>
          </div>

          <div className="flex gap-3 items-center">
            <div className="relative flex-1 max-w-[400px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search by name or code..." value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && loadOnboardings()} className="w-full border border-slate-300 rounded-lg pl-10 pr-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-[180px] border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer">
              <option value="ALL">All Statuses</option><option value="DRAFT">Draft</option><option value="IN_PROGRESS">In Progress</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Active', value: onboardings.filter(o => o.status === 'IN_PROGRESS').length, color: 'border-blue-500', bg: 'bg-blue-50', icon: PlayCircle, ic: 'text-blue-500' },
              { label: 'Completed', value: onboardings.filter(o => o.status === 'COMPLETED').length, color: 'border-green-500', bg: 'bg-green-50', icon: CheckCircle2, ic: 'text-green-500' },
              { label: 'Avg Progress', value: `${onboardings.length > 0 ? Math.round(onboardings.reduce((s, o) => s + (o.progress?.overall_percentage || 0), 0) / onboardings.length) : 0}%`, color: 'border-violet-500', bg: 'bg-violet-50', icon: BarChart3, ic: 'text-violet-500' },
              { label: 'Total', value: onboardings.length, color: 'border-amber-500', bg: 'bg-amber-50', icon: CalendarRange, ic: 'text-amber-500' },
            ].map((c, i) => { const I = c.icon; return (
              <div key={i} className={`p-4 bg-white rounded-xl border border-slate-200 border-l-4 ${c.color}`}>
                <div className="flex items-center justify-between"><div><p className="text-[11px] font-bold text-slate-500 uppercase m-0">{c.label}</p><p className="text-2xl font-extrabold text-slate-900 mt-1.5 m-0">{c.value}</p></div><div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center`}><I size={18} className={c.ic} /></div></div>
              </div>
            ); })}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-400 gap-2"><Loader2 size={20} className="animate-spin" /> Loading...</div>
          ) : onboardings.length === 0 ? (
            <div className="py-16 text-center bg-white rounded-xl border border-slate-200">
              <CalendarRange size={44} className="text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500 m-0 mb-1">No onboardings found</p>
              <p className="text-xs text-slate-400 m-0">Start by assigning a program to an employee</p>
            </div>
          ) : (
            <div className="space-y-3">
              {onboardings.map(ob => {
                const emp = ob.employees_employee_onboarding_employee_idToemployees;
                const prog = ob.onboarding_programs;
                const coord = ob.employees_employee_onboarding_coordinator_employee_idToemployees;
                const p = ob.progress; const pct = p?.overall_percentage || 0;
                return (
                  <div key={ob.id} className="flex items-center gap-4 p-5 bg-white rounded-xl border border-slate-200 hover:shadow-sm transition-shadow">
                    <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center text-sm font-bold text-slate-900 shrink-0">
                      {emp?.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('') || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">{emp?.full_name || '—'}</span>
                        <span className="text-[11px] text-slate-500">{emp?.employee_code}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${getStatusStyle(ob.status)}`}>{getStatusLabel(ob.status)}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[11px] text-slate-400 flex items-center gap-1"><CalendarRange size={10} />{prog?.name} v{prog?.version_no}</span>
                        {coord && <span className="text-[11px] text-slate-400 flex items-center gap-1"><User size={10} />{coord.full_name}</span>}
                        <span className="text-[11px] text-slate-400 flex items-center gap-1"><Flag size={10} />{p?.tasks?.completed}/{p?.tasks?.total} tasks</span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1"><FileText size={10} />{p?.documents?.completed}/{p?.documents?.total} docs</span>
                      </div>
                    </div>
                    <div className="w-[120px] shrink-0">
                      <div className="flex justify-between mb-1"><span className="text-[11px] font-bold text-slate-900">{pct}%</span></div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-300 ${pct >= 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button onClick={() => { setDetailId(ob.id); setDetailOpen(true); }} className="w-9 h-9 rounded-lg border border-slate-200 bg-blue-50 flex items-center justify-center cursor-pointer hover:bg-blue-100 transition-colors shrink-0">
                      <Eye size={15} className="text-blue-600" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Assign Modal */}
          {assignModalOpen && (
            <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-[1000]">
              <div className="bg-white rounded-2xl w-[640px] max-w-[90%] max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 shrink-0">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2 m-0"><PlayCircle size={18} className="text-violet-500" /> Start Onboarding</h3>
                  <button onClick={() => setAssignModalOpen(false)} className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50"><X size={16} className="text-slate-400" /></button>
                </div>
                <div className="flex-1 overflow-auto px-6 py-5">
                  {loadingModal ? (
                    <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2"><Loader2 size={18} className="animate-spin" /> Loading...</div>
                  ) : (
                    <>
                      <div className="mb-5">
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Select Employee *</label>
                        <div className="relative mb-3">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input type="text" placeholder="Search employees..." value={employeeSearch} onChange={e => setEmployeeSearch(e.target.value)} className="w-full border border-slate-300 rounded-lg pl-9 pr-3.5 py-2 text-sm font-medium text-black outline-none focus:border-blue-400" />
                        </div>
                        <div className="max-h-[200px] overflow-auto border border-slate-200 rounded-lg">
                          {availableEmployees.length === 0 ? (
                            <div className="py-8 text-center">
                              <p className="text-sm text-slate-400 m-0 mb-2">{employeeSearch ? 'No match' : 'All employees onboarded'}</p>
                              <button onClick={() => { setAssignModalOpen(false); router.push('/dashboard/hr/employees'); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 cursor-pointer hover:bg-blue-100"><UserPlus size={13} /> Create Employee</button>
                            </div>
                          ) : availableEmployees.map(emp => {
                            const nm = emp.full_name || `${emp.first_name} ${emp.last_name}`;
                            const ini = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase();
                            const sel = selectedEmployeeId === emp.id;
                            return (
                              <div key={emp.id} onClick={() => { setSelectedEmployeeId(emp.id); setStartDate(emp.hire_date ? emp.hire_date.split('T')[0] : ''); }}
                                className={`flex items-center gap-3 px-4 py-3 cursor-pointer border-b border-slate-100 last:border-b-0 transition-colors ${sel ? 'bg-blue-50' : 'hover:bg-slate-50'}`}>
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${sel ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>{ini}</div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-slate-900 m-0">{nm}</p>
                                  <span className="text-[11px] text-slate-500">{emp.employee_code}</span>
                                  {!emp.users && <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-600">New</span>}
                                </div>
                                {sel && <CheckCircle2 size={16} className="text-blue-600 shrink-0" />}
                              </div>
                            );
                          })}
                        </div>
                        {availableEmployees.length > 0 && (
                          <button onClick={() => { setAssignModalOpen(false); router.push('/dashboard/hr/employees'); }}
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 cursor-pointer hover:text-blue-700"><UserPlus size={12} /> Or create a new employee</button>
                        )}
                      </div>

                      {selectedEmployee && (
                        <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200 mb-5">
                          <User size={14} className="text-blue-500 shrink-0" />
                          <span className="text-sm font-bold text-slate-900">{selectedEmployee.full_name || `${selectedEmployee.first_name} ${selectedEmployee.last_name}`}</span>
                          <span className="text-xs text-slate-500">({selectedEmployee.employee_code})</span>
                        </div>
                      )}

                      <div className="mb-5">
                        <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Select Program *</label>
                        <div className="space-y-2">
                          {programs.map(prog => (
                            <label key={prog.id} className={`flex items-start gap-3 p-4 rounded-xl cursor-pointer transition-all ${selectedProgramId === prog.id ? 'border-2 border-violet-500 bg-violet-50' : 'border border-slate-200 bg-white hover:border-slate-300'}`}>
                              <input type="radio" name="prog" value={prog.id} checked={selectedProgramId === prog.id} onChange={() => setSelectedProgramId(prog.id)} className="mt-0.5 accent-violet-600" style={{ width: 16, height: 16 }} />
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1"><span className="text-sm font-bold text-slate-900">{prog.name}</span><span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 bg-slate-100 rounded text-slate-500">{prog.code}</span><span className="text-[10px] font-bold px-2 py-0.5 bg-violet-100 text-violet-600 rounded">v{prog.version_no}</span></div>
                                {prog.description && <p className="text-xs text-slate-500 m-0 mb-1.5">{prog.description}</p>}
                                <div className="flex items-center gap-3">
                                  <span className="text-[11px] text-slate-400 flex items-center gap-1"><Clock size={10} />{prog.duration_days}d</span>
                                  <span className="text-[11px] text-slate-400 flex items-center gap-1"><Flag size={10} />{prog.onboarding_program_tasks?.length || 0} tasks</span>
                                  <span className="text-[11px] text-slate-400 flex items-center gap-1"><FileText size={10} />{prog.onboarding_program_document_requirements?.length || 0} docs</span>
                                </div>
                              </div>
                            </label>
                          ))}
                          {programs.length === 0 && <div className="py-8 text-center text-sm text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-300">No active programs</div>}
                        </div>
                      </div>

                      {selectedProgramId && (
                        <div className="mb-4">
                          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Start Date</label>
                          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full max-w-[250px] border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" />
                          {startDate && selectedProgram && <p className="text-[11px] text-slate-400 mt-1.5">End: {new Date(new Date(startDate).getTime() + selectedProgram.duration_days * 86400000).toLocaleDateString()}</p>}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 shrink-0">
                  <button onClick={() => setAssignModalOpen(false)} className="px-5 py-2.5 rounded-lg bg-white text-slate-700 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50">Cancel</button>
                  <button onClick={handleAssign} disabled={isAssigning || !selectedEmployeeId || !selectedProgramId}
                    className={`px-6 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 ${isAssigning || !selectedEmployeeId || !selectedProgramId ? 'bg-slate-400 text-white cursor-not-allowed' : 'bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800'}`}>
                    {isAssigning ? <Loader2 size={14} className="animate-spin" /> : <PlayCircle size={14} />} Assign
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Detail Modal */}
          <OnboardingDetailModal
            open={detailOpen}
            onboardingId={detailId}
            onClose={() => { setDetailOpen(false); setDetailId(null); }}
          />
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}