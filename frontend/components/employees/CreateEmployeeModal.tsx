'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  createEmployee, updateEmployee, getNodeTypesForRole,
  getNodesByType, getChildNodeTypes, getOrganizationRoleTypes,
  getSupervisorsByNode,
} from '@/services/employee.service';
import { getPositions } from '@/services/positions.service';
import {
  UserPlus, X, Loader2, Building2, Shield, Users,
  CheckCircle2, AlertTriangle, Info, Crown, SkipForward,
  MapPin, Circle, Undo2, ChevronsRight, Calendar,
} from 'lucide-react';
import OnboardingPrompt from './OnboardingPrompt';

interface Props { open: boolean; employee?: any; onClose: () => void; onSuccess: () => void; }
interface NT { id: string; name: string; code: string; hierarchy_order: number; }
interface ON { id: string; name: string; code?: string; parent_node_id?: string | null; hierarchy_level?: number; node_type_id: string; organization_node_types?: { id: string; name: string; code: string; hierarchy_order: number }; }
interface Step { nodeType: NT; nodes: ON[]; selected: string; skipped: boolean; autoSelected: boolean; }

const todayStr = () => new Date().toISOString().split('T')[0];
const addDays = (dateStr: string, days: number) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export default function CreateEmployeeModal({ open, employee, onClose, onSuccess }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [loadCascade, setLoadCascade] = useState(false);
  const [loadSup, setLoadSup] = useState(false);
  const [roleTypes, setRoleTypes] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [roleTypeId, setRoleTypeId] = useState('');
  const [maxDepth, setMaxDepth] = useState<number | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [showOB, setShowOB] = useState(false);
  const [createdEmp, setCreatedEmp] = useState<any>(null);

  const [fn, setFn] = useState('');
  const [mn, setMn] = useState('');
  const [ln, setLn] = useState('');
  const [gen, setGen] = useState('');
  const [bd, setBd] = useState('');
  const [em, setEm] = useState('');
  const [ph, setPh] = useState('');
  const [nid, setNid] = useState('');
  const [addr, setAddr] = useState('');
  const [ecn, setEcn] = useState('');
  const [ecp, setEcp] = useState('');
  const [hd, setHd] = useState(todayStr());
  const [pe, setPe] = useState('');
  const [pid, setPid] = useState('');
  const [sid, setSid] = useState('');
  const [mc, setMc] = useState('');
  const [ht, setHt] = useState('');
  const [tin, setTin] = useState('');
  const [pen, setPen] = useState('');

  const editing = !!employee;

  // Probation
  const probationMarkers = useMemo(() => {
    if (!hd) return [];
    return [
      { days: 30, label: '30 Days', date: addDays(hd, 30) },
      { days: 45, label: '45 Days', date: addDays(hd, 45) },
      { days: 60, label: '60 Days', date: addDays(hd, 60) },
      { days: 90, label: '90 Days', date: addDays(hd, 90) },
    ];
  }, [hd]);

  const probationDaysFromHire = useMemo(() => {
    if (!hd || !pe) return null;
    const diff = Math.round((new Date(pe).getTime() - new Date(hd).getTime()) / 86400000);
    return diff > 0 ? diff : null;
  }, [hd, pe]);

  // Cascade
  const lastSelIdx = (() => { for (let i = steps.length - 1; i >= 0; i--) if (steps[i].selected) return i; return -1; })();
  const finalNode = lastSelIdx >= 0 ? steps[lastSelIdx].selected : '';
  const pendingIdx = steps.findIndex((s, i) => i > lastSelIdx && !s.selected && !s.skipped);
  const hasPending = pendingIdx >= 0;

  const rt = roleTypes.find(r => r.id === roleTypeId);
  const rtName = rt?.name || '';
  const reachedMax = maxDepth !== null && lastSelIdx >= 0 && steps[lastSelIdx].nodeType.hierarchy_order >= maxDepth;

  const done = (() => {
    if (!roleTypeId || lastSelIdx < 0) return false;
    if (reachedMax) return true;
    if (!hasPending && steps.every((s, i) => i <= lastSelIdx || s.skipped || s.selected)) return true;
    return false;
  })();

  const hasSkips = steps.some(s => s.skipped || s.autoSelected);
  const showSkipAll = !!(finalNode && hasPending && !done);
  const isRoot = lastSelIdx === 0;
  const noSup = rt?.hierarchy_rank === 1 && isRoot;
  const lastNodeName = lastSelIdx >= 0 ? steps[lastSelIdx].nodes.find(n => n.id === steps[lastSelIdx].selected)?.name || '' : '';
  const valid = !!(fn && ln && hd && finalNode && roleTypeId && pid && done);

  // ===== LOAD =====
  const loadData = useCallback(async () => {
    try {
      const [r, p] = await Promise.all([getOrganizationRoleTypes(), getPositions()]);
      setRoleTypes((r || []).sort((a: any, b: any) => (a.hierarchy_rank ?? 999) - (b.hierarchy_rank ?? 999)));
      setPositions((p || []).filter((x: any) => x.is_active));
    } catch (e) { console.error(e); }
  }, []);

  // ===== ROLE =====
  const onRole = useCallback(async (id: string) => {
    setRoleTypeId(id); setSteps([]); setMaxDepth(null);
    setSupervisors([]); setSid('');
    if (!id) return;
    setLoadCascade(true);
    try {
      const d = await getNodeTypesForRole(id);
      if (!d?.nodeTypes?.length) return;
      setMaxDepth(d.maxDepth);
      const f = d.nodeTypes[0];
      const roots = await getNodesByType(f.id, undefined);
      setSteps([{ nodeType: f, nodes: roots || [], selected: '', skipped: false, autoSelected: false }]);
    } catch (e) { console.error(e); }
    finally { setLoadCascade(false); }
  }, []);

  // ===== NODE =====
  const onNode = useCallback(async (idx: number, nodeId: string) => {
    setSteps(prev => prev.map((s, i) => i === idx ? { ...s, selected: nodeId, skipped: false, autoSelected: false } : s).slice(0, idx + 1));
    setSid(''); setSupervisors([]);
    if (!nodeId) return;
    const cur = steps[idx];
    if (maxDepth !== null && cur && cur.nodeType.hierarchy_order >= maxDepth) return;
    setLoadCascade(true);
    try {
      const ct = await getChildNodeTypes(nodeId);
      if (ct?.length > 0) {
        let allowed = ct;
        if (maxDepth !== null) allowed = ct.filter((c: NT) => c.hierarchy_order <= maxDepth);
        if (allowed.length > 0) {
          const next = allowed[0];
          const children = await getNodesByType(next.id, nodeId);
          if (children?.length > 0) {
            setSteps(prev => [...prev.slice(0, idx + 1), { nodeType: next, nodes: children, selected: '', skipped: false, autoSelected: false }]);
          }
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoadCascade(false); }
  }, [steps, maxDepth]);

  // ===== SKIP THIS =====
  const onSkipThis = useCallback(async (idx: number) => {
    setSteps(prev => prev.map((s, i) => i === idx ? { ...s, skipped: true, selected: '' } : s));
    const skippedStep = steps[idx];
    if (!skippedStep?.nodes?.length) return;
    setLoadCascade(true);
    try {
      for (const sn of skippedStep.nodes) {
        const ct = await getChildNodeTypes(sn.id);
        if (ct?.length > 0) {
          let allowed = ct;
          if (maxDepth !== null) allowed = ct.filter((c: NT) => c.hierarchy_order <= maxDepth);
          if (allowed.length > 0) {
            const next = allowed[0];
            const allKids: ON[] = [];
            for (const n of skippedStep.nodes) {
              const kids = await getNodesByType(next.id, n.id);
              if (kids?.length) allKids.push(...kids);
            }
            if (allKids.length > 0) {
              setSteps(prev => [...prev.slice(0, idx + 1), { nodeType: next, nodes: allKids, selected: '', skipped: false, autoSelected: false }]);
              break;
            }
          }
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoadCascade(false); }
  }, [steps, maxDepth]);

  // ===== SKIP ALL =====
  const onSkipAll = useCallback(async () => {
    if (lastSelIdx < 0) return;
    setLoadCascade(true);
    try {
      let currentSteps = [...steps];
      let currentParentId = currentSteps[lastSelIdx].selected;
      currentSteps = currentSteps.map((s, i) => i > lastSelIdx ? { ...s, skipped: true } : s);
      let safety = 0;
      while (safety < 20) {
        safety++;
        const ct = await getChildNodeTypes(currentParentId);
        if (!ct?.length) break;
        let allowed = ct;
        if (maxDepth !== null) allowed = ct.filter((c: NT) => c.hierarchy_order <= maxDepth);
        if (!allowed.length) break;
        const nextType = allowed[0];
        const children = await getNodesByType(nextType.id, currentParentId);
        if (!children?.length) break;
        const autoNode = children[0];
        currentSteps.push({ nodeType: nextType, nodes: children, selected: autoNode.id, skipped: false, autoSelected: true });
        currentParentId = autoNode.id;
        if (maxDepth !== null && nextType.hierarchy_order >= maxDepth) break;
      }
      setSteps(currentSteps);
    } catch (e) { console.error(e); }
    finally { setLoadCascade(false); }
  }, [steps, lastSelIdx, maxDepth]);

  // ===== REVERSE =====
  const onReverse = useCallback(async () => {
    if (lastSelIdx < 0) return;
    let manualIdx = lastSelIdx;
    for (let i = steps.length - 1; i >= 0; i--) {
      if (steps[i].selected && !steps[i].autoSelected && !steps[i].skipped) { manualIdx = i; break; }
    }
    const lastManualNode = steps[manualIdx].selected;
    setLoadCascade(true);
    try {
      let rebuilt = steps.slice(0, manualIdx + 1).map(s => ({ ...s, skipped: false, autoSelected: false }));
      const ct = await getChildNodeTypes(lastManualNode);
      if (ct?.length > 0) {
        let allowed = ct;
        if (maxDepth !== null) allowed = ct.filter((c: NT) => c.hierarchy_order <= maxDepth);
        if (allowed.length > 0) {
          const next = allowed[0];
          const children = await getNodesByType(next.id, lastManualNode);
          if (children?.length > 0) rebuilt.push({ nodeType: next, nodes: children, selected: '', skipped: false, autoSelected: false });
        }
      }
      setSteps(rebuilt);
    } catch (e) { console.error(e); }
    finally { setLoadCascade(false); }
  }, [steps, lastSelIdx, maxDepth]);

  // ===== SUPERVISORS =====
  useEffect(() => {
    if (!finalNode || !roleTypeId || !done) { setSupervisors([]); setSid(''); return; }
    setLoadSup(true);
    getSupervisorsByNode(finalNode, roleTypeId, editing ? employee?.id : undefined)
      .then(d => { setSupervisors(d || []); if (!editing) setSid(''); else if (!(d || []).some((s: any) => s.employee_id === employee?.supervisor_employee_id)) setSid(''); })
      .catch(() => setSupervisors([]))
      .finally(() => setLoadSup(false));
  }, [finalNode, roleTypeId, done, editing, employee]);

  // ===== INIT =====
  useEffect(() => {
    if (!open) return;
    loadData();
    if (employee) {
      setFn(employee.first_name || ''); setMn(employee.middle_name || '');
      setLn(employee.last_name || ''); setGen(employee.gender || '');
      setBd(employee.birth_date ? employee.birth_date.split('T')[0] : '');
      setEm(employee.email || ''); setPh(employee.phone_number || '');
      setNid(employee.national_id || ''); setAddr(employee.address || '');
      setEcn(employee.emergency_contact_name || ''); setEcp(employee.emergency_contact_phone || '');
      setHd(employee.hire_date ? employee.hire_date.split('T')[0] : todayStr());
      setPe(employee.probation_end_date ? employee.probation_end_date.split('T')[0] : '');
      setPid(employee.current_position_id || ''); setSid(employee.supervisor_employee_id || '');
      setMc(employee.manual_employee_code || ''); setHt(employee.hire_type || '');
      setTin(employee.tin_number || ''); setPen(employee.pension_number || '');
      const pri = employee.organization_node_roles?.find((r: any) => r.is_primary && r.is_active);
      if (pri) { setRoleTypeId(pri.role_type_id); rebuildCascade(employee, pri.role_type_id); }
    } else { resetAll(); }
  }, [open, employee]);

  const rebuildCascade = useCallback(async (emp: any, rtId: string) => {
    try {
      const rd = await getNodeTypesForRole(rtId);
      if (rd) setMaxDepth(rd.maxDepth);
      const path: any[] = emp.organization_path || [];
      if (!path.length) return;
      const built: Step[] = [];
      for (let i = 0; i < path.length; i++) {
        const p = path[i]; const parentId = i > 0 ? path[i - 1].id : undefined;
        const nodes = await getNodesByType(p.node_type_id, parentId);
        built.push({ nodeType: { id: p.node_type_id, name: p.node_type, code: '', hierarchy_order: p.hierarchy_level }, nodes: nodes || [], selected: p.id, skipped: false, autoSelected: false });
      }
      setSteps(built);
    } catch (e) { console.error(e); }
  }, []);

  const resetAll = () => {
    setFn(''); setMn(''); setLn(''); setGen(''); setBd('');
    setEm(''); setPh(''); setNid(''); setAddr('');
    setEcn(''); setEcp(''); setHd(todayStr()); setPe('');
    setRoleTypeId(''); setPid(''); setSid(''); setMc('');
    setHt(''); setTin(''); setPen('');
    setSupervisors([]); setSteps([]); setMaxDepth(null);
    setShowOB(false); setCreatedEmp(null);
  };

  // ===== SAVE =====
  const save = async () => {
    setSubmitting(true);
    try {
      const p: any = { first_name: fn, last_name: ln, hire_date: hd, organization_node_id: finalNode, organization_role_type_id: roleTypeId, current_position_id: pid };
      if (mn) p.middle_name = mn; if (gen) p.gender = gen; if (bd) p.birth_date = bd;
      if (em) p.email = em; if (ph) p.phone_number = ph; if (nid) p.national_id = nid;
      if (addr) p.address = addr; if (ecn) p.emergency_contact_name = ecn;
      if (ecp) p.emergency_contact_phone = ecp; if (pe) p.probation_end_date = pe;
      if (sid) p.supervisor_employee_id = sid; if (mc) p.manual_employee_code = mc;
      if (ht) p.hire_type = ht; if (tin) p.tin_number = tin; if (pen) p.pension_number = pen;

      if (editing) { await updateEmployee(employee.id, p); onSuccess(); }
      else { const r = await createEmployee(p); setCreatedEmp(r.employee); setShowOB(true); }
    } catch (e: any) { alert(e?.response?.data?.message || 'Failed'); }
    finally { setSubmitting(false); }
  };

  // ===== GUARDS =====
  if (!open) return null;
  if (showOB && createdEmp) return <OnboardingPrompt open employee={createdEmp} user={null} onClose={() => { setShowOB(false); setCreatedEmp(null); onSuccess(); }} onOnboardingStarted={() => {}} />;

  // Groups
  const grp: Record<string, { label: string; same: boolean; level: number; items: any[] }> = {};
  supervisors.forEach((s: any) => { const k = s.group_label || 'Unknown'; if (!grp[k]) grp[k] = { label: k, same: s.is_same_node, level: s.hierarchy_level, items: [] }; grp[k].items.push(s); });
  const sg = Object.values(grp).sort((a, b) => { if (a.same && !b.same) return 1; if (!a.same && b.same) return -1; return a.level - b.level; });

  const bc = steps.filter(s => s.selected && !s.skipped).map(s => ({ type: s.nodeType.name, name: s.nodes.find(n => n.id === s.selected)?.name || '', auto: s.autoSelected }));

  return (
    <div className="fixed inset-0 bg-black/45 flex justify-center items-center z-[1000]">
      <div className="bg-white rounded-2xl w-[780px] max-w-[94%] max-h-[94vh] overflow-hidden shadow-2xl flex flex-col">

        {/* Header */}
        <div className="flex justify-between items-center px-7 py-5 border-b border-slate-200 shrink-0">
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2.5 m-0">
            <div className="w-9 h-9 rounded-[10px] bg-blue-100 flex items-center justify-center"><UserPlus size={18} className="text-blue-600" /></div>
            {editing ? 'Edit Employee' : 'Create New Employee'}
          </h3>
          <button onClick={onClose} className="w-9 h-9 rounded-[10px] border border-slate-200 bg-white flex items-center justify-center cursor-pointer hover:bg-slate-50">
            <X size={18} className="text-slate-400" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-7 py-7">

          {/* Personal */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200">Personal Information</p>
          <div className="grid grid-cols-3 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">First Name *</label><input placeholder="First name" value={fn} onChange={e => setFn(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Middle Name</label><input placeholder="Middle" value={mn} onChange={e => setMn(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Last Name *</label><input placeholder="Last name" value={ln} onChange={e => setLn(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Gender</label><select value={gen} onChange={e => setGen(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer"><option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option></select></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Birth Date</label><input type="date" value={bd} onChange={e => setBd(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
          </div>

          {/* Contact */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200">Contact Information</p>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Email</label><input type="email" placeholder="email@example.com" value={em} onChange={e => setEm(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Phone</label><input placeholder="Phone" value={ph} onChange={e => setPh(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none focus:border-blue-400" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">National ID</label><input placeholder="ID" value={nid} onChange={e => setNid(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Address</label><input placeholder="Address" value={addr} onChange={e => setAddr(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
          </div>

          {/* Emergency */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200">Emergency Contact</p>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Name</label><input placeholder="Name" value={ecn} onChange={e => setEcn(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Phone</label><input placeholder="Phone" value={ecp} onChange={e => setEcp(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
          </div>

          {/* Employment */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200 flex items-center gap-2">
            <Calendar size={15} className="text-slate-600" /> Employment Details
          </p>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Hire Date *</label>
              <input type="date" value={hd} min={editing ? undefined : todayStr()} onChange={e => { setHd(e.target.value); setPe(''); }} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" />
              {!editing && <p className="text-[11px] text-slate-400 mt-1.5">Cannot be in the past</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Probation End</label>
              <input type="date" value={pe} min={hd ? addDays(hd, 30) : todayStr()} onChange={e => setPe(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" />
              {pe && probationDaysFromHire !== null && <p className="text-[11px] text-green-600 font-semibold mt-1.5">{probationDaysFromHire}-day probation</p>}
              {!pe && <p className="text-[11px] text-slate-400 mt-1.5">Minimum 30 days from hire date</p>}
            </div>
          </div>

          {hd && (
            <div className="mb-5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-500">Quick set:</span>
                {probationMarkers.map(m => (
                  <button key={m.days} type="button" onClick={() => setPe(m.date)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${pe === m.date ? 'bg-[#0a0f1a] text-white border-[#0a0f1a]' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="mt-3 relative">
                <div className="h-1.5 bg-slate-200 rounded-full relative overflow-hidden">
                  <div className="absolute left-0 top-0 h-full bg-red-100 rounded-l-full" style={{ width: `${(30 / 90) * 100}%` }} />
                  {pe && probationDaysFromHire !== null && probationDaysFromHire >= 30 && (
                    <div className="absolute top-0 h-full bg-blue-500 rounded-full transition-all" style={{ width: `${Math.min((probationDaysFromHire / 90) * 100, 100)}%` }} />
                  )}
                </div>
                <div className="flex mt-1.5" style={{ paddingLeft: `${(30 / 90) * 100}%` }}>
                  {probationMarkers.map((m, i) => (
                    <div key={m.days} className="text-center flex-1">
                      <span className={`text-[9px] font-bold ${pe === m.date ? 'text-blue-600' : 'text-slate-400'}`}>{m.days}d</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-5">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Manual Code</label><input placeholder="Optional" value={mc} onChange={e => setMc(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Hire Type</label><select value={ht} onChange={e => setHt(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer"><option value="">Select</option><option value="New Hire">New Hire</option><option value="Transfer">Transfer</option><option value="Rehire">Rehire</option><option value="Contract">Contract</option></select></div>
          </div>

          {/* Financial */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200">Financial Information</p>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">TIN</label><input placeholder="TIN" value={tin} onChange={e => setTin(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
            <div><label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Pension</label><input placeholder="Pension" value={pen} onChange={e => setPen(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none" /></div>
          </div>

          {/* Organization */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200 flex items-center gap-2"><Building2 size={16} className="text-blue-600" /> Organization Assignment</p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-7">
            <div className="flex gap-3 p-4 bg-white rounded-lg border border-slate-200 mb-5">
              <Info size={15} className="text-slate-400 mt-0.5 shrink-0" />
              <p className="text-xs text-slate-500 leading-relaxed m-0"><strong>Skip This</strong> bypasses the current level. <strong>Skip All</strong> auto-selects to the deepest node. <strong>Reverse</strong> undoes skips.</p>
            </div>

            <div className={`p-5 bg-white rounded-xl mb-5 ${roleTypeId ? 'border-2 border-green-300' : 'border border-slate-200'}`}>
              <label className={`block text-xs font-bold uppercase tracking-wide mb-2.5 flex items-center gap-2 ${roleTypeId ? 'text-green-800' : 'text-slate-800'}`}>
                {roleTypeId ? <CheckCircle2 size={14} className="text-green-500" /> : <Crown size={14} className="text-amber-500" />} Role Type *
              </label>
              <select value={roleTypeId} onChange={e => onRole(e.target.value)} className={`w-full rounded-lg px-3.5 py-2.5 text-sm font-semibold text-black outline-none cursor-pointer ${roleTypeId ? 'border border-green-300' : 'border border-slate-300'}`}>
                <option value="">— Select role type —</option>
                {roleTypes.map(r => <option key={r.id} value={r.id}>{r.name}{r.hierarchy_rank ? ` (Rank ${r.hierarchy_rank})` : ''}</option>)}
              </select>
              {roleTypeId && <p className="text-[11px] text-slate-500 mt-2.5">{rtName}{maxDepth !== null ? ` — max ${maxDepth} levels` : ' — flexible placement'}</p>}
            </div>

            {bc.length > 0 && (
              <div className="flex items-center flex-wrap mb-5 px-4 py-3 bg-blue-50 rounded-lg border border-blue-200">
                <Shield size={14} className="text-emerald-600 mr-2.5 shrink-0" />
                <span className="px-3 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-bold">{rtName}</span>
                {bc.map((b, i) => (
                  <span key={i} className="inline-flex items-center">
                    <Circle size={5} className="text-blue-300 fill-blue-300 mx-2 shrink-0" />
                    <span className={`px-3 py-1 rounded-md text-[11px] font-bold ${i === bc.length - 1 ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700'}`}>
                      {b.name}{b.auto && <span className="ml-1 text-[9px] opacity-70">(auto)</span>}
                    </span>
                  </span>
                ))}
                {done && <span className="inline-flex items-center ml-2.5"><MapPin size={13} className="text-green-500" /><span className="text-[10px] font-bold text-green-600 ml-1">Placed</span></span>}
              </div>
            )}

            {loadCascade && (
              <div className="flex items-center justify-center gap-2.5 py-5 text-slate-400 bg-white rounded-lg border border-slate-200">
                <Loader2 size={18} className="animate-spin text-blue-500" /> Loading...
              </div>
            )}

            {steps.map((step, idx) => {
              if (step.skipped) return (
                <div key={`s-${idx}`} className="mb-3.5 px-5 py-3 bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-2 opacity-50">
                  <SkipForward size={13} className="text-slate-400" />
                  <span className="text-xs font-semibold text-slate-400">{step.nodeType.name}</span>
                  <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 bg-white rounded border border-slate-200">Skipped</span>
                </div>
              );
              if (step.autoSelected) return (
                <div key={`s-${idx}`} className="mb-3.5 px-5 py-3 bg-amber-50 rounded-lg border border-amber-200 flex items-center gap-2">
                  <ChevronsRight size={13} className="text-amber-500" />
                  <span className="text-xs font-semibold text-amber-700">{step.nodeType.name}</span>
                  <span className="text-[10px] font-bold text-amber-600 px-2 py-0.5 bg-amber-100 rounded border border-amber-200">Auto: {step.nodes.find(n => n.id === step.selected)?.name}</span>
                </div>
              );
              const isSel = !!step.selected;
              const canSkip = !isSel && lastSelIdx >= 0 && idx > lastSelIdx;
              return (
                <div key={`s-${idx}`} className={`mb-4 p-5 bg-white rounded-xl ${isSel ? 'border-2 border-green-300' : 'border border-slate-200'}`}>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className={`text-xs font-bold uppercase tracking-wide flex items-center gap-2 ${isSel ? 'text-green-800' : 'text-slate-800'}`}>
                      {isSel ? <CheckCircle2 size={14} className="text-green-500" /> : <Building2 size={14} className="text-slate-400" />} {step.nodeType.name}
                    </label>
                    {canSkip && (
                      <button type="button" onClick={() => onSkipThis(idx)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors">
                        <SkipForward size={12} /> Skip This
                      </button>
                    )}
                  </div>
                  <select value={step.selected} onChange={e => onNode(idx, e.target.value)} className={`w-full rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer ${isSel ? 'border border-green-300' : 'border border-slate-300'}`}>
                    <option value="">— Select {step.nodeType.name} ({step.nodes.length}) —</option>
                    {step.nodes.map(n => <option key={n.id} value={n.id}>{n.name}{n.code ? ` (${n.code})` : ''}</option>)}
                  </select>
                </div>
              );
            })}

            {(showSkipAll || hasSkips) && !loadCascade && (
              <div className="flex items-center gap-3 mb-4">
                {showSkipAll && (
                  <button type="button" onClick={onSkipAll} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-[#0a0f1a] border-none cursor-pointer hover:bg-slate-800 transition-colors">
                    <ChevronsRight size={16} /> Skip All to Deepest
                  </button>
                )}
                {hasSkips && (
                  <button type="button" onClick={onReverse} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-slate-500 bg-white border border-slate-300 cursor-pointer hover:bg-slate-50 transition-colors">
                    <Undo2 size={14} /> Reverse
                  </button>
                )}
              </div>
            )}

            {done && finalNode && !loadCascade && (
              <div className="flex items-center gap-2.5 px-5 py-3.5 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle2 size={16} className="text-green-500" />
                <span className="text-sm text-green-800 font-semibold">Employee will be placed at <strong>{lastNodeName}</strong>{noSup && ' — no supervisor required'}</span>
              </div>
            )}
          </div>

          {/* Position & Supervisor */}
          <p className="text-sm font-bold text-slate-900 mb-4 pb-2.5 border-b border-slate-200 flex items-center gap-2"><Users size={16} className="text-violet-500" /> Position & Reporting</p>
          <div className="grid grid-cols-2 gap-4 mb-5">
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Position *</label>
              <select value={pid} onChange={e => setPid(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer">
                <option value="">Select</option>
                {positions.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Supervisor</label>
              {loadSup ? (
                <div className="flex items-center gap-2 px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Loading...</div>
              ) : (
                <select value={sid} onChange={e => setSid(e.target.value)} disabled={!done || noSup} className={`w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-black outline-none cursor-pointer ${(!done || noSup) ? 'opacity-50' : ''}`}>
                  <option value="">{!roleTypeId ? 'Select role type first' : !done ? 'Complete org selection' : noSup ? 'No supervisor needed' : supervisors.length === 0 ? 'No eligible supervisors' : 'Select supervisor (optional)'}</option>
                  {sg.map(g => (
                    <optgroup key={g.label} label={`── ${g.label} ──`}>
                      {g.items.filter((s: any) => s.employee_id !== employee?.id).map((s: any) => (
                        <option key={s.employee_id} value={s.employee_id}>{s.full_name} — {s.role_type} ({s.employee_code})</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
            </div>
          </div>

          {done && noSup && <div className="flex items-start gap-2.5 px-4 py-3.5 bg-sky-50 border border-sky-200 rounded-lg mb-4"><Info size={15} className="text-sky-700 mt-0.5 shrink-0" /><p className="text-xs text-sky-700 m-0"><strong>Top-level role</strong> — no supervisor required.</p></div>}
          {done && !noSup && supervisors.length > 0 && <div className="flex items-start gap-2.5 px-4 py-3.5 bg-blue-50 border border-blue-200 rounded-lg mb-4"><Info size={15} className="text-blue-700 mt-0.5 shrink-0" /><p className="text-xs text-blue-700 m-0"><strong>{supervisors.length}</strong> eligible supervisor(s) from <strong>{sg.filter(g => !g.same).length}</strong> ancestor node(s){sg.some(g => g.same) ? ' + higher ranks at same node' : ''}.</p></div>}
          {done && !noSup && supervisors.length === 0 && !loadSup && <div className="flex items-start gap-2.5 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-lg mb-4"><AlertTriangle size={15} className="text-amber-700 mt-0.5 shrink-0" /><p className="text-xs text-amber-700 m-0"><strong>No supervisors found.</strong> Assign one later.</p></div>}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-7 py-5 border-t border-slate-200 shrink-0 bg-slate-50/80">
          <button onClick={onClose} className="px-6 py-2.5 rounded-lg bg-white text-slate-800 text-sm font-bold border border-slate-300 cursor-pointer hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={submitting || !valid} className={`px-7 py-2.5 rounded-lg text-sm font-bold border-none flex items-center gap-2 ${submitting || !valid ? 'bg-slate-400 text-white cursor-not-allowed' : 'bg-[#0a0f1a] text-white cursor-pointer hover:bg-slate-800'}`}>
            {submitting && <Loader2 size={14} className="animate-spin" />}
            {editing ? 'Update Employee' : 'Create Employee'}
          </button>
        </div>
      </div>
    </div>
  );
}