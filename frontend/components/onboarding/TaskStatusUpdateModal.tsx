'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  X, Loader2, Flag, Building2, User, Clock, Calendar, Shield, UserPlus,
  AlertCircle, CheckCircle2, Key, ToggleLeft, ToggleRight, Sparkles, Mail,
  AlertTriangle, Link2, Monitor, Lock, Unlock, Play, Square, ArrowRight,
  CircleDot, Send, RefreshCw,
} from 'lucide-react';
import {
  getTaskStatuses, updateTaskStatus, checkAdminTask, adminCompleteTask,
  getAvailableRoles, getTaskEmployeeEmail, resendActivationEmail,
} from '@/services/onboarding.service';
import ITTasksTab from './ITTasksTab';
import ITTaskStatusUpdateModal from './ITTaskStatusUpdateModal';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface Props {
  open: boolean;
  task: any;
  onClose: () => void;
  onSuccess: () => void;
}

interface DependencyInfo {
  taskName: string;
  taskCode?: string;
  status: string;
  taskId: string;
  dependencyType: string;
  dependencyTypeLabel: string;
  blocksStart: boolean;
  blocksCompletion: boolean;
  message: string;
}

interface TaskStatusFromDB {
  id: string;
  code: string;
  name: string;
  description?: string;
  display_order: number;
  color?: string;
}

interface EmployeeEmailInfo {
  email: string | null;
  emailCreatedByIT: boolean;
  itTaskCompleted: boolean;
  itTaskName?: string;
}

interface AdminCompleteResult {
  success: boolean;
  user: {
    id: string;
    username: string;
    role: { id: string; name: string; code: string };
    email: string;
    accountStatus: string;
  };
  activation: {
    emailSent: boolean;
    message: string;
    expiresAt?: string;
  };
  message: string;
}

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

const FALLBACK_COLOR = '#94a3b8';

const DEP_CONFIG: Record<string, { requirement: string; fromIcon: React.ReactNode; toIcon: React.ReactNode }> = {
  FS: { requirement: 'must be FINISHED before you can START this task', fromIcon: <Square size={12} style={{ color: '#059669' }} />, toIcon: <Play size={12} style={{ color: '#2563eb' }} /> },
  SS: { requirement: 'must be STARTED before you can START this task', fromIcon: <Play size={12} style={{ color: '#2563eb' }} />, toIcon: <Play size={12} style={{ color: '#2563eb' }} /> },
  FF: { requirement: 'must be FINISHED before you can FINISH this task', fromIcon: <Square size={12} style={{ color: '#059669' }} />, toIcon: <Square size={12} style={{ color: '#059669' }} /> },
  SF: { requirement: 'must be STARTED before you can FINISH this task', fromIcon: <Play size={12} style={{ color: '#2563eb' }} />, toIcon: <Square size={12} style={{ color: '#059669' }} /> },
};

const getDepCfg = (t: string) => DEP_CONFIG[t] || DEP_CONFIG['FS'];

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

export default function TaskStatusUpdateModal({ open, task, onClose, onSuccess }: Props) {
  const [activeTab, setActiveTab] = useState<'status' | 'it-tasks'>('status');
  const [statuses, setStatuses] = useState<TaskStatusFromDB[]>([]);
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
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [itTasksRefresh, setItTasksRefresh] = useState(0);
  const [selectedITTask, setSelectedITTask] = useState<any>(null);
  const [showITTaskModal, setShowITTaskModal] = useState(false);
  const [employeeEmailInfo, setEmployeeEmailInfo] = useState<EmployeeEmailInfo | null>(null);

  // Account creation result state
  const [accountCreated, setAccountCreated] = useState(false);
  const [accountResult, setAccountResult] = useState<AdminCompleteResult | null>(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  const currentTask = selectedITTask || task;

  // ── Status map from DB ──
  const statusMap = useMemo(() => {
    const m: Record<string, TaskStatusFromDB> = {};
    statuses.forEach((s) => { m[s.code] = s; });
    return m;
  }, [statuses]);

  const getSD = (code: string) => {
    const s = statusMap[code];
    return { name: s?.name || code.replace(/_/g, ' '), color: s?.color || FALLBACK_COLOR };
  };

  // ── Dependency data from backend ──
  const deps = adminCheck?.dependencies;
  const incompleteDeps: DependencyInfo[] = deps?.incompleteDependencies || [];

  const isBlocked = useMemo(() => {
    if (checkingAdmin) return true;
    if (!deps) return false;
    return deps.isBlocked === true;
  }, [checkingAdmin, deps]);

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
  const startBlockers = incompleteDeps.filter((d) => d.blocksStart);
  const completionBlockers = incompleteDeps.filter((d) => d.blocksCompletion);
  const taskIsLocked = isBlocked && currentTask?.status === 'NOT_STARTED';
  const canEnableAdmin = canComplete && adminCheck?.userAccess?.hasAdminAccess && !adminCheck?.existingUser?.hasAccount;
  const emailIsReadOnly = employeeEmailInfo?.emailCreatedByIT && !!employeeEmailInfo?.email;

  // Existing user helpers
  const existingUser = adminCheck?.existingUser;
  const existingUserIsInvited = existingUser?.hasAccount && existingUser?.accountStatus === 'INVITED';
  const existingUserIsActive = existingUser?.hasAccount && existingUser?.accountStatus === 'ACTIVE';

  // ── Effects ──
  useEffect(() => { if (open && currentTask?.id) loadTaskData(); }, [open, currentTask?.id]);
  useEffect(() => { if (open && !task) setActiveTab('it-tasks'); else if (open && task) setActiveTab('status'); }, [open, task]);
  useEffect(() => {
    if (adminMode && roles.length === 0) {
      setLoadingRoles(true);
      getAvailableRoles().then((r) => setRoles(Array.isArray(r) ? r : [])).catch(() => setRoles([])).finally(() => setLoadingRoles(false));
    }
  }, [adminMode, roles.length]);
  useEffect(() => {
    if (selectedStatus === 'COMPLETED') setPercentage(100);
    else if (selectedStatus === 'NOT_STARTED') setPercentage(0);
  }, [selectedStatus]);

  // ── Data loading ──
  const loadTaskData = async () => {
    if (!currentTask?.id) return;
    setLoading(true); setCheckingAdmin(true); setAdminCheck(null); setAdminMode(false);
    setUsername(''); setEmail(''); setEmailError(''); setSelectedRoleId('');
    setUsernameError(''); setRoles([]); setSuggestions([]); setEmployeeEmailInfo(null);
    setAccountCreated(false); setAccountResult(null); setResendSuccess(false); setResendError('');

    try { const d = await getTaskStatuses(); setStatuses(Array.isArray(d) ? d : []); }
    catch { setStatuses([]); } finally { setLoading(false); }

    try {
      const data = await checkAdminTask(currentTask.id);
      setAdminCheck(data);
      if (data?.usernameSuggestions?.suggestions) {
        setSuggestions(data.usernameSuggestions.suggestions);
        if (data.usernameSuggestions.defaultUsername) setUsername(data.usernameSuggestions.defaultUsername);
      }
      if (data?.employee?.email) setEmail(data.employee.email);
    } catch { setAdminCheck(null); } finally { setCheckingAdmin(false); }

    try {
      const ed = await getTaskEmployeeEmail(currentTask.id);
      const info: EmployeeEmailInfo = { email: ed.employee?.email || null, emailCreatedByIT: ed.emailCreatedByIT || false, itTaskCompleted: ed.itTaskCompleted || false, itTaskName: ed.itTaskName };
      setEmployeeEmailInfo(info);
      if (info.emailCreatedByIT && info.email) setEmail(info.email);
    } catch { setEmployeeEmailInfo(null); }

    if (currentTask) { setSelectedStatus(currentTask.status || 'NOT_STARTED'); setPercentage(Number(currentTask.completion_percentage || 0)); setRemarks(''); }
  };

  // ── Validators ──
  const validateUsername = (v: string): boolean => {
    if (!v) { setUsernameError('Username is required'); return false; }
    if (v.length < 3) { setUsernameError('Minimum 3 characters'); return false; }
    if (!/^[a-zA-Z0-9._@-]+$/.test(v)) { setUsernameError('Invalid characters'); return false; }
    setUsernameError(''); return true;
  };

  const validateEmail = (v: string): boolean => {
    if (!v) { setEmailError(''); return true; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setEmailError('Invalid email address'); return false; }
    setEmailError(''); return true;
  };

  // ── Handlers ──
  const handleSelectITTask = (t: any) => { setSelectedITTask(t); setShowITTaskModal(true); };
  const handleITClose = () => { setShowITTaskModal(false); setSelectedITTask(null); };

  const handleITSuccess = async () => {
    setItTasksRefresh((p) => p + 1); setShowITTaskModal(false); setSelectedITTask(null);
    if (task?.id) {
      try {
        const ed = await getTaskEmployeeEmail(task.id);
        const info: EmployeeEmailInfo = { email: ed.employee?.email || null, emailCreatedByIT: ed.emailCreatedByIT || false, itTaskCompleted: ed.itTaskCompleted || false, itTaskName: ed.itTaskName };
        setEmployeeEmailInfo(info);
        if (info.emailCreatedByIT && info.email) setEmail(info.email);
      } catch { /* silent */ }
    }
  };

  const handleClose = () => {
    setSelectedITTask(null); setShowITTaskModal(false); setActiveTab('status');
    setAccountCreated(false); setAccountResult(null);
    onClose();
  };

  const handleSuccess = () => {
    setItTasksRefresh((p) => p + 1); setSelectedITTask(null); setShowITTaskModal(false);
    onSuccess();
  };

  const handleResendEmail = async (userId: string) => {
    if (!userId) return;
    setResending(true); setResendError(''); setResendSuccess(false);
    try {
      const result = await resendActivationEmail(userId);
      if (result.success) {
        setResendSuccess(true);
        if (accountResult) {
          setAccountResult((prev) => prev ? {
            ...prev,
            activation: { ...prev.activation, emailSent: true, message: result.message, expiresAt: result.data?.expiresAt }
          } : prev);
        }
      } else {
        setResendError(result.message || 'Failed to resend');
      }
    } catch (e: any) {
      setResendError(e?.response?.data?.message || 'Failed to resend activation email');
    } finally {
      setResending(false);
    }
  };

  const handleSave = async () => {
    if (!currentTask?.id) return;

    if (adminMode) {
      if (!canComplete) { alert(`Blocked by: ${completionBlockers.map((d) => d.taskName).join(', ')}`); return; }
      if (!validateUsername(username)) return;
      if (!emailIsReadOnly && email && !validateEmail(email)) return;
      if (!selectedRoleId) { alert('Please select a role'); return; }
      setSaving(true);
      try {
        const result = await adminCompleteTask(currentTask.id, {
          username,
          role_id: selectedRoleId,
          email: email.trim() || undefined,
          remarks: remarks || undefined
        });
        setAccountResult(result);
        setAccountCreated(true);
      } catch (e: any) {
        alert(e?.response?.data?.message || 'Failed to create account');
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!selectedStatus) return;
    if (selectedStatus === 'IN_PROGRESS' && !canStart) { alert(`Cannot start. Blocked: ${startBlockers.map((d) => d.taskName).join(', ')}`); return; }
    if (selectedStatus === 'COMPLETED' && !canComplete) { alert(`Cannot complete. Blocked: ${completionBlockers.map((d) => d.taskName).join(', ')}`); return; }

    setSaving(true);
    try { await updateTaskStatus(currentTask.id, { status: selectedStatus, completion_percentage: percentage, remarks: remarks || undefined }); handleSuccess(); }
    catch (e: any) { alert(e?.response?.data?.message || 'Failed to update'); } finally { setSaving(false); }
  };

  // ── Early returns ──
  if (!open) return null;
  if (showITTaskModal && selectedITTask) return <ITTaskStatusUpdateModal open={true} task={selectedITTask} onClose={handleITClose} onSuccess={handleITSuccess} />;

  // ── Display data ──
  const tt = currentTask?.onboarding_program_tasks?.onboarding_task_types;
  const emp = currentTask?.employee_onboarding?.employees_employee_onboarding_employee_idToemployees;
  const prog = currentTask?.employee_onboarding?.onboarding_programs;
  const priority = tt?.task_priorities;
  const ownerNode = currentTask?.organization_nodes || tt?.organization_nodes;
  const ownerNodeName = ownerNode?.name || '—';
  const ownerNodeCode = (ownerNode?.code || '').toUpperCase();
  const isITTask = ownerNodeCode.startsWith('IT') || ownerNodeCode.includes('ICT');
  const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const fmtDateTime = (d: string | null) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
  const isOverdue = currentTask?.due_date && new Date(currentTask.due_date) < new Date() && !['COMPLETED', 'SKIPPED'].includes(currentTask.status);
  const daysOverdue = currentTask?.due_date ? Math.max(0, Math.floor((Date.now() - new Date(currentTask.due_date).getTime()) / 86400000)) : 0;
  const selSD = getSD(selectedStatus);
  const curSD = currentTask ? getSD(currentTask.status) : null;
  const selRole = roles.find((r) => r.id === selectedRoleId);
  const adminSaveDisabled = saving || !username || !selectedRoleId || !!usernameError || (!emailIsReadOnly && !!emailError) || !canComplete;
  const normalSaveDisabled = saving || !selectedStatus || taskIsLocked;

  // ── Shared styles ──
  const overlayStyle: React.CSSProperties = { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 };
  const modalStyle: React.CSSProperties = { backgroundColor: '#ffffff', borderRadius: '12px', width: '700px', maxWidth: '95%', maxHeight: '94vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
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
  const cancelBtnStyle: React.CSSProperties = { padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#475569', cursor: 'pointer' };
  const actionBtnStyle = (disabled: boolean, bg: string): React.CSSProperties => ({ padding: '10px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, border: 'none', display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: disabled ? '#cbd5e1' : bg, color: disabled ? '#94a3b8' : '#ffffff', cursor: disabled ? 'not-allowed' : 'pointer' });
  const tabBtnStyle = (active: boolean): React.CSSProperties => ({ display: 'flex', alignItems: 'center', gap: '6px', padding: '12px 18px', fontSize: '13px', fontWeight: 700, borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: active ? '2px solid #0a0f1a' : '2px solid transparent', color: active ? '#0a0f1a' : '#64748b', backgroundColor: 'transparent', cursor: 'pointer' });
  const metaStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#475569' };

  // ═══════════════════════════════════════════════════════════════
  // ACCOUNT CREATED SUCCESS VIEW
  // ═══════════════════════════════════════════════════════════════
  if (accountCreated && accountResult) {
    const emailSent = accountResult.activation.emailSent;
    const expiresAt = accountResult.activation.expiresAt;

    return (
      <div style={overlayStyle}>
        <div style={{ ...modalStyle, width: '520px' }}>
          {/* Header */}
          <div style={headerStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle2 size={22} style={{ color: '#059669' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0a0f1a', margin: 0 }}>Account Created</h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>User account has been set up successfully</p>
              </div>
            </div>
            <button onClick={() => { handleSuccess(); }} style={closeBtnStyle}><X size={18} style={{ color: '#64748b' }} /></button>
          </div>

          {/* Body */}
          <div style={bodyStyle}>
            {/* User Details Card */}
            <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <UserPlus size={24} style={{ color: '#7c3aed' }} />
                </div>
                <div>
                  <p style={{ fontSize: '16px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>{emp?.full_name || 'Employee'}</p>
                  <p style={{ fontSize: '13px', color: '#64748b', margin: '2px 0 0' }}>{emp?.employee_code}</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>Username</p>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#0a0f1a', margin: 0, fontFamily: 'monospace', backgroundColor: '#ffffff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>{accountResult.user.username}</p>
                </div>
                <div>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>Role</p>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#0a0f1a', margin: 0, backgroundColor: '#ffffff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>{accountResult.user.role.name}</p>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <p style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>Email</p>
                  <p style={{ fontSize: '14px', fontWeight: 600, color: '#0a0f1a', margin: 0, backgroundColor: '#ffffff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Mail size={14} style={{ color: '#64748b' }} />
                    {accountResult.user.email}
                  </p>
                </div>
              </div>
            </div>

            {/* Activation Email Status */}
            {emailSent || resendSuccess ? (
              <div style={{ padding: '16px 20px', backgroundColor: '#d1fae5', borderRadius: '12px', border: '1px solid #6ee7b7', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#a7f3d0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Send size={18} style={{ color: '#059669' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '14px', fontWeight: 700, color: '#047857', margin: '0 0 4px' }}>Activation Email Sent</p>
                    <p style={{ fontSize: '12px', color: '#059669', margin: 0, lineHeight: 1.5 }}>
                      A magic link has been sent to <strong>{accountResult.user.email}</strong>. The user can click the link to set their password and activate their account.
                    </p>
                    {expiresAt && (
                      <p style={{ fontSize: '11px', color: '#047857', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={12} />
                        Expires: {fmtDateTime(expiresAt)}
                      </p>
                    )}
                    {resendSuccess && (
                      <p style={{ fontSize: '11px', fontWeight: 600, color: '#047857', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={11} /> New activation email sent successfully
                      </p>
                    )}
                    {/* Resend even on success - in case user needs another */}
                    <button
                      onClick={() => handleResendEmail(accountResult.user.id)}
                      disabled={resending}
                      style={{
                        marginTop: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 12px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 700,
                        border: '1px solid #6ee7b7',
                        backgroundColor: resending ? '#d1fae5' : '#ffffff',
                        color: resending ? '#94a3b8' : '#047857',
                        cursor: resending ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {resending ? <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={12} />}
                      {resending ? 'Sending...' : 'Resend Activation Email'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: '16px 20px', backgroundColor: '#fef3c7', borderRadius: '12px', border: '1px solid #fbbf24', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AlertTriangle size={18} style={{ color: '#d97706' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '14px', fontWeight: 700, color: '#92400e', margin: '0 0 4px' }}>Email Delivery Failed</p>
                    <p style={{ fontSize: '12px', color: '#a16207', margin: 0, lineHeight: 1.5 }}>
                      {accountResult.activation.message || 'The activation email could not be sent. Please try resending.'}
                    </p>
                    {resendError && (
                      <p style={{ fontSize: '11px', color: '#dc2626', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <AlertCircle size={11} /> {resendError}
                      </p>
                    )}
                    <button
                      onClick={() => handleResendEmail(accountResult.user.id)}
                      disabled={resending}
                      style={{
                        marginTop: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 700,
                        border: 'none',
                        backgroundColor: resending ? '#e5e7eb' : '#d97706',
                        color: resending ? '#9ca3af' : '#ffffff',
                        cursor: resending ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {resending ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={14} />}
                      {resending ? 'Sending...' : 'Resend Activation Email'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Account Status */}
            <div style={{ padding: '12px 16px', backgroundColor: '#f1f5f9', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>Account Status</span>
                <span style={{ fontSize: '12px', fontWeight: 700, padding: '4px 10px', borderRadius: '6px', backgroundColor: '#fef3c7', color: '#92400e' }}>
                  INVITED
                </span>
              </div>
              <p style={{ fontSize: '11px', color: '#94a3b8', margin: '6px 0 0' }}>
                Account will be activated when the user sets their password via the magic link.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div style={footerStyle}>
            <button onClick={() => { handleSuccess(); }} style={{ ...actionBtnStyle(false, '#059669') }}>
              <CheckCircle2 size={16} />
              Done
            </button>
          </div>
        </div>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════
  // MAIN MODAL VIEW
  // ═══════════════════════════════════════════════════════════════
  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>

        {/* ═══ HEADER ═══ */}
        <div style={headerStyle}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#0a0f1a', margin: 0 }}>
                {activeTab === 'it-tasks' ? 'IT Department Tasks' : adminMode ? 'Create User Account' : 'Update Task Status'}
              </h3>
              {taskIsLocked && activeTab === 'status' && <span style={tagStyle('#fee2e2', '#dc2626')}><Lock size={10} /> LOCKED</span>}
              {adminMode && activeTab === 'status' && <span style={tagStyle('#ede9fe', '#7c3aed')}>ADMIN</span>}
              {isITTask && !adminMode && activeTab === 'status' && <span style={tagStyle('#dbeafe', '#2563eb')}><Monitor size={10} /> IT</span>}
            </div>
            <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0' }}>
              {activeTab === 'it-tasks' ? 'Manage IT department onboarding tasks' : taskIsLocked ? 'This task is locked due to unmet dependencies' : adminMode ? 'Create system account and send activation email' : 'Change progress and status for this task'}
            </p>
          </div>
          <button onClick={handleClose} style={closeBtnStyle}><X size={18} style={{ color: '#64748b' }} /></button>
        </div>

        {/* ═══ TABS ═══ */}
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', padding: '0 24px', backgroundColor: '#ffffff' }}>
          <button onClick={() => setActiveTab('status')} style={tabBtnStyle(activeTab === 'status')}>Task Status</button>
          <button onClick={() => setActiveTab('it-tasks')} style={tabBtnStyle(activeTab === 'it-tasks')}><Monitor size={14} /> IT Tasks</button>
        </div>

        {/* ═══ BODY ═══ */}
        <div style={bodyStyle}>

          {/* IT Tasks Tab */}
          {activeTab === 'it-tasks' && <ITTasksTab onSelectTask={handleSelectITTask} refreshTrigger={itTasksRefresh} />}

          {/* Status Tab */}
          {activeTab === 'status' && currentTask && (
            <>
              {/* ── Task Info Card ── */}
              <div style={cardStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: '#0a0f1a', margin: 0 }}>{tt?.name || 'Task'}</p>
                  {isITTask && <span style={tagStyle('#dbeafe', '#2563eb')}>IT Dept</span>}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                  {emp && <span style={metaStyle}><User size={12} /> {emp.full_name}</span>}
                  {prog && <span style={metaStyle}><Calendar size={12} /> {prog.name}</span>}
                  <span style={metaStyle}><Building2 size={12} /> {ownerNodeName}</span>
                  {priority && <span style={{ ...metaStyle, fontWeight: 600, color: priority.color || '#64748b' }}><Flag size={12} /> {priority.name}</span>}
                  <span style={metaStyle}><Clock size={12} /> Due: {fmtDate(currentTask.due_date)}</span>
                </div>
                {curSD && !adminMode && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Current:</span>
                    <span style={pillStyle(curSD.color)}>{curSD.name}</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>({Number(currentTask.completion_percentage || 0)}%)</span>
                  </div>
                )}
                {isOverdue && (
                  <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#fee2e2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                    <p style={{ fontSize: '12px', fontWeight: 600, color: '#dc2626', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><AlertTriangle size={12} /> {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue</p>
                  </div>
                )}
              </div>

              {/* ── Dependencies (from backend) ── */}
              {!checkingAdmin && hasDeps && (
                <div style={{ padding: '16px 20px', backgroundColor: '#fffbeb', borderRadius: '12px', border: '2px solid #fbbf24', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={iconBoxStyle('#fef3c7')}><Link2 size={22} style={{ color: '#d97706' }} /></div>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: 700, color: '#92400e', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        Task Dependencies
                        {taskIsLocked && <span style={tagStyle('#fee2e2', '#dc2626')}><Lock size={9} /> Locked</span>}
                      </p>
                      <p style={{ fontSize: '12px', color: '#a16207', margin: '2px 0 0' }}>{incompleteDeps.length} blocking dependenc{incompleteDeps.length === 1 ? 'y' : 'ies'}</p>
                    </div>
                  </div>

                  {incompleteDeps.map((dep, i) => {
                    const cfg = getDepCfg(dep.dependencyType);
                    const ds = getSD(dep.status);
                    return (
                      <div key={dep.taskId || i} style={{ backgroundColor: '#ffffff', borderRadius: '10px', border: '1px solid #fde68a', overflow: 'hidden', marginBottom: '10px' }}>
                        <div style={{ padding: '12px 16px', backgroundColor: '#fffbeb', borderBottom: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: `${ds.color}20`, border: `1px solid ${ds.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: ds.color }} />
                            </div>
                            <div>
                              <p style={{ fontSize: '13px', fontWeight: 600, color: '#1f2937', margin: 0 }}>{dep.taskName}</p>
                              {dep.taskCode && <p style={{ fontSize: '10px', color: '#94a3b8', margin: 0, fontFamily: 'monospace' }}>{dep.taskCode}</p>}
                            </div>
                          </div>
                          <span style={pillStyle(ds.color)}>{ds.name}</span>
                        </div>
                        <div style={{ padding: '12px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px', backgroundColor: '#f1f5f9', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                              {cfg.fromIcon}<ArrowRight size={10} style={{ color: '#94a3b8' }} />{cfg.toIcon}
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' }}>{dep.dependencyTypeLabel} ({dep.dependencyType})</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '10px 12px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a' }}>
                            <AlertTriangle size={12} style={{ color: '#d97706', marginTop: '2px', flexShrink: 0 }} />
                            <div>
                              <p style={{ fontSize: '12px', fontWeight: 600, color: '#92400e', margin: 0 }}>&quot;{dep.taskName}&quot; {cfg.requirement}</p>
                              <p style={{ fontSize: '11px', color: '#a16207', margin: '4px 0 0' }}>{dep.message}</p>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #f1f5f9' }}>
                            {dep.blocksStart && <span style={tagStyle('#fee2e2', '#dc2626')}><Lock size={9} /> Blocks Starting</span>}
                            {dep.blocksCompletion && <span style={tagStyle('#ffedd5', '#ea580c')}><Lock size={9} /> Blocks Completion</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div style={{ marginTop: '12px', padding: '12px 16px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #fde68a' }}>
                    {!canStart && !canComplete
                      ? <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, color: '#dc2626' }}><Lock size={14} /> Cannot START or COMPLETE until dependencies are met</div>
                      : !canStart
                        ? <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, color: '#dc2626' }}><Lock size={14} /> Cannot START until dependencies are met</div>
                        : !canComplete
                          ? <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, color: '#ea580c' }}><Unlock size={14} /> Can START but cannot COMPLETE until dependencies are met</div>
                          : <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: 700, color: '#059669' }}><CheckCircle2 size={14} /> All dependencies satisfied</div>}
                  </div>
                </div>
              )}

              {/* No dependencies */}
              {!checkingAdmin && !hasDeps && adminCheck?.dependencies && (
                <div style={{ padding: '12px 16px', backgroundColor: '#d1fae5', borderRadius: '12px', border: '1px solid #6ee7b7', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={16} style={{ color: '#059669' }} />
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#047857', margin: 0 }}>No dependency requirements — you can proceed freely</p>
                </div>
              )}

              {/* Loading deps */}
              {checkingAdmin && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '20px', color: '#64748b', fontSize: '14px' }}>
                  <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Checking dependencies and permissions...
                </div>
              )}

              {/* ── Admin Toggle ── */}
              {!checkingAdmin && adminCheck?.userAccess?.hasAdminAccess && !adminCheck?.existingUser?.hasAccount && (
                <div style={{ padding: '16px 20px', backgroundColor: '#f5f3ff', borderRadius: '12px', border: '1px solid #c4b5fd', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={iconBoxStyle('#ede9fe')}><Shield size={22} style={{ color: '#7c3aed' }} /></div>
                      <div>
                        <p style={{ fontSize: '14px', fontWeight: 700, color: '#4c1d95', margin: 0 }}>Admin Action Available</p>
                        <p style={{ fontSize: '12px', color: '#7c3aed', margin: '4px 0 0' }}>Create user account for <strong>{adminCheck?.employee?.fullName}</strong></p>
                      </div>
                    </div>
                    <button onClick={() => { if (canEnableAdmin) setAdminMode(!adminMode); }} disabled={!canEnableAdmin}
                      style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: 'none', backgroundColor: !canEnableAdmin ? '#e2e8f0' : adminMode ? '#7c3aed' : '#f1f5f9', color: !canEnableAdmin ? '#94a3b8' : adminMode ? '#ffffff' : '#64748b', cursor: !canEnableAdmin ? 'not-allowed' : 'pointer' }}>
                      {adminMode ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                      {adminMode ? 'Enabled' : 'Enable'}
                    </button>
                  </div>
                  {!canEnableAdmin && !canComplete && (
                    <div style={{ marginTop: '12px', padding: '10px 12px', backgroundColor: '#fee2e2', borderRadius: '8px', border: '1px solid #fecaca' }}>
                      <p style={{ fontSize: '11px', fontWeight: 700, color: '#dc2626', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><Lock size={11} /> Blocked — {completionBlockers.length} dependenc{completionBlockers.length === 1 ? 'y' : 'ies'}:</p>
                      <ul style={{ margin: '6px 0 0', padding: 0, listStyle: 'none' }}>
                        {completionBlockers.slice(0, 3).map((d, i) => (
                          <li key={i} style={{ fontSize: '11px', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}><CircleDot size={9} /> &quot;{d.taskName}&quot; — {getSD(d.status).name}</li>
                        ))}
                        {completionBlockers.length > 3 && <li style={{ fontSize: '11px', color: '#dc2626' }}>+{completionBlockers.length - 3} more</li>}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* ── Account Already Exists ── */}
              {!checkingAdmin && existingUser?.hasAccount && (
                <div style={{ padding: '16px 20px', borderRadius: '12px', marginBottom: '20px', backgroundColor: existingUserIsActive ? '#d1fae5' : '#f0f7ff', border: existingUserIsActive ? '1px solid #6ee7b7' : '1px solid #bae6fd' }}>
                  {/* Header row */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: existingUserIsInvited ? '12px' : '0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle2 size={16} style={{ color: existingUserIsActive ? '#059669' : '#2563eb' }} />
                      <p style={{ fontSize: '14px', fontWeight: 700, color: existingUserIsActive ? '#047857' : '#1e40af', margin: 0 }}>Account Already Exists</p>
                    </div>
                    <span style={{
                      fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px',
                      backgroundColor: existingUserIsActive ? '#d1fae5' : '#fef3c7',
                      color: existingUserIsActive ? '#059669' : '#92400e',
                      border: `1px solid ${existingUserIsActive ? '#6ee7b7' : '#fbbf24'}`,
                    }}>
                      {existingUser.accountStatus}
                    </span>
                  </div>

                  {/* Username */}
                  <p style={{ fontSize: '13px', color: existingUserIsActive ? '#059669' : '#1e40af', margin: existingUserIsInvited ? '0 0 12px' : '6px 0 0' }}>
                    Username: <strong style={{ fontFamily: 'monospace' }}>{existingUser.username}</strong>
                  </p>

                  {/* Resend section - only for INVITED status */}
                  {existingUserIsInvited && (
                    <div style={{ paddingTop: '12px', borderTop: `1px solid ${existingUserIsActive ? '#6ee7b7' : '#bae6fd'}` }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 2px' }}>
                            User has not yet activated their account.
                          </p>
                          <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0 }}>
                            You can resend the activation email if needed.
                          </p>
                        </div>
                        <button
                          onClick={() => handleResendEmail(existingUser.id)}
                          disabled={resending}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 700,
                            border: 'none',
                            backgroundColor: resending ? '#e2e8f0' : '#7c3aed',
                            color: resending ? '#94a3b8' : '#ffffff',
                            cursor: resending ? 'not-allowed' : 'pointer',
                            flexShrink: 0,
                          }}
                        >
                          {resending ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={14} />}
                          {resending ? 'Sending...' : 'Resend Activation'}
                        </button>
                      </div>

                      {/* Resend success message */}
                      {resendSuccess && (
                        <div style={{ marginTop: '10px', padding: '8px 12px', backgroundColor: '#d1fae5', borderRadius: '6px', border: '1px solid #6ee7b7', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <CheckCircle2 size={12} style={{ color: '#059669' }} />
                          <p style={{ fontSize: '11px', fontWeight: 600, color: '#047857', margin: 0 }}>
                            Activation email resent successfully
                          </p>
                        </div>
                      )}

                      {/* Resend error message */}
                      {resendError && (
                        <div style={{ marginTop: '10px', padding: '8px 12px', backgroundColor: '#fee2e2', borderRadius: '6px', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertCircle size={12} style={{ color: '#dc2626' }} />
                          <p style={{ fontSize: '11px', fontWeight: 600, color: '#dc2626', margin: 0 }}>
                            {resendError}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Admin Mode Fields ── */}
              {adminMode && (
                <>
                  {/* Username */}
                  <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                    <label style={labelStyle}>Username <span style={{ color: '#dc2626' }}>*</span></label>
                    <div style={{ position: 'relative' }}>
                      <UserPlus size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                      <input type="text" value={username} onChange={(e) => { setUsername(e.target.value); validateUsername(e.target.value); }} placeholder="Enter username" style={inputStyle(!!usernameError)} />
                    </div>
                    {usernameError && <p style={{ fontSize: '12px', color: '#dc2626', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} /> {usernameError}</p>}

                    {suggestions.length > 0 && (
                      <div style={{ marginTop: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                          <Sparkles size={12} style={{ color: '#7c3aed' }} />
                          <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Suggestions</span>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {suggestions.map((s: any) => (
                            <button key={s.code} onClick={() => { setUsername(s.username); setUsernameError(''); }}
                              style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 500, fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', borderTop: 'none', borderLeft: 'none', borderRight: 'none', borderBottom: username === s.username ? '2px solid #7c3aed' : '1px solid #e2e8f0', backgroundColor: username === s.username ? '#7c3aed' : '#ffffff', color: username === s.username ? '#ffffff' : '#475569' }}>
                              {s.is_default && <Sparkles size={10} />} {s.username} <span style={{ fontSize: '10px', opacity: 0.6 }}>({s.label})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                    <label style={labelStyle}>
                      Employee Email{' '}
                      {emailIsReadOnly
                        ? <span style={{ fontSize: '11px', fontWeight: 400, color: '#059669', textTransform: 'none', letterSpacing: 0, display: 'inline-flex', alignItems: 'center', gap: '4px' }}><CheckCircle2 size={11} /> Created by IT{employeeEmailInfo?.itTaskName ? ` (${employeeEmailInfo.itTaskName})` : ''}</span>
                        : <span style={{ fontSize: '11px', fontWeight: 400, color: '#dc2626', textTransform: 'none', letterSpacing: 0 }}>* Required for activation email</span>}
                    </label>
                    {emailIsReadOnly ? (
                      <div style={{ padding: '12px 16px', backgroundColor: '#d1fae5', borderRadius: '8px', border: '2px solid #6ee7b7' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Mail size={16} style={{ color: '#059669' }} />
                          <span style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: 600, color: '#047857' }}>{email}</span>
                        </div>
                        <p style={{ fontSize: '11px', color: '#059669', margin: '6px 0 0 24px' }}>Created by IT — read only</p>
                      </div>
                    ) : (
                      <>
                        <div style={{ position: 'relative' }}>
                          <Mail size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                          <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); validateEmail(e.target.value); }} placeholder="employee@company.com" style={inputStyle(!!emailError)} />
                        </div>
                        {emailError && <p style={{ fontSize: '12px', color: '#dc2626', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} /> {emailError}</p>}
                        {!employeeEmailInfo?.itTaskCompleted && <p style={{ fontSize: '11px', color: '#d97706', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertTriangle size={11} /> IT task not completed yet. You can enter email manually or wait for IT.</p>}
                      </>
                    )}
                  </div>

                  {/* Role Selection */}
                  <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                    <label style={labelStyle}>Assign Role <span style={{ color: '#dc2626' }}>*</span></label>
                    {loadingRoles ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '2px dashed #e2e8f0' }}><Loader2 size={16} style={{ margin: '0 auto 8px', display: 'block', animation: 'spin 1s linear infinite' }} /> Loading roles...</div>
                    ) : roles.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '2px dashed #e2e8f0' }}>No roles available</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                        {roles.map((r: any) => {
                          const sel = selectedRoleId === r.id;
                          return (
                            <div key={r.id} onClick={() => setSelectedRoleId(r.id)}
                              style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '10px', border: sel ? '2px solid #7c3aed' : '1px solid #e2e8f0', backgroundColor: sel ? '#f5f3ff' : '#ffffff', cursor: 'pointer', transition: 'background-color 0.2s' }}
                              onMouseEnter={(e) => { if (!sel) e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                              onMouseLeave={(e) => { if (!sel) e.currentTarget.style.backgroundColor = '#ffffff'; }}>
                              <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: sel ? '#ede9fe' : '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', border: sel ? '1px solid #c4b5fd' : '1px solid #e2e8f0', flexShrink: 0 }}>
                                <Key size={14} style={{ color: sel ? '#7c3aed' : '#94a3b8' }} />
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <p style={{ fontSize: '13px', fontWeight: 600, margin: 0, color: sel ? '#7c3aed' : '#1f2937' }}>{r.name}</p>
                                  {r.is_system_role && <span style={{ fontSize: '9px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#f1f5f9', color: '#475569' }}>SYSTEM</span>}
                                </div>
                                {r.description && <p style={{ fontSize: '11px', color: '#94a3b8', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.description}</p>}
                              </div>
                              {sel && <div style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><CheckCircle2 size={12} style={{ color: '#ffffff' }} /></div>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ── Normal Status Mode ── */}
              {!adminMode && !checkingAdmin && (
                <>
                  {/* Status Grid */}
                  <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                    <label style={labelStyle}>Select New Status</label>
                    {loading ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}><Loader2 size={18} style={{ margin: '0 auto 8px', display: 'block', animation: 'spin 1s linear infinite' }} /> Loading statuses...</div>
                    ) : statuses.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '2px dashed #e2e8f0' }}>No statuses configured</div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                        {statuses.map((s) => {
                          const sel = selectedStatus === s.code;
                          const clr = s.color || FALLBACK_COLOR;
                          const blocked = (s.code === 'IN_PROGRESS' && !canStart) || (s.code === 'COMPLETED' && !canComplete);
                          return (
                            <div key={s.id} onClick={() => { if (!blocked) setSelectedStatus(s.code); }}
                              style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderRadius: '12px', position: 'relative' as const, border: sel ? `2px solid ${clr}` : '1px solid #e2e8f0', backgroundColor: sel ? `${clr}15` : '#ffffff', cursor: blocked ? 'not-allowed' : 'pointer', opacity: blocked ? 0.5 : 1, transition: 'background-color 0.2s' }}
                              onMouseEnter={(e) => { if (!blocked && !sel) e.currentTarget.style.backgroundColor = '#fffbeb'; }}
                              onMouseLeave={(e) => { if (!blocked && !sel) e.currentTarget.style.backgroundColor = '#ffffff'; }}>
                              {blocked && <Lock size={11} style={{ position: 'absolute', top: '8px', right: '8px', color: '#d97706' }} />}
                              <div style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: `${clr}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <div style={{ width: sel ? '14px' : '10px', height: sel ? '14px' : '10px', borderRadius: '50%', backgroundColor: clr, transition: 'all 0.15s' }} />
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: '13px', fontWeight: 600, margin: 0, color: sel ? clr : '#1f2937' }}>{s.name}</p>
                                {s.description && <p style={{ fontSize: '10px', color: '#94a3b8', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.description}</p>}
                                {blocked && <p style={{ fontSize: '10px', color: '#d97706', margin: '4px 0 0', display: 'flex', alignItems: 'center', gap: '4px' }}><Lock size={9} /> {s.code === 'IN_PROGRESS' ? `Blocked: ${startBlockers.map((d) => d.taskName).slice(0, 2).join(', ')}` : `Blocked: ${completionBlockers.map((d) => d.taskName).slice(0, 2).join(', ')}`}</p>}
                              </div>
                              {sel && !blocked && <div style={{ width: '20px', height: '20px', borderRadius: '50%', border: `2px solid ${clr}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: clr }} /></div>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Completion Slider */}
                  <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <label style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Completion</label>
                      <span style={{ fontSize: '28px', fontWeight: 900, color: selSD.color }}>{percentage}%</span>
                    </div>
                    <input type="range" min={0} max={100} step={5} value={percentage} onChange={(e) => setPercentage(parseInt(e.target.value))} disabled={selectedStatus === 'COMPLETED' || selectedStatus === 'NOT_STARTED' || taskIsLocked} style={{ width: '100%', accentColor: selSD.color }} />
                    <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', marginTop: '8px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${percentage}%`, backgroundColor: selSD.color, borderRadius: '3px', transition: 'width 0.2s' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
                      <span style={{ fontSize: '10px', color: '#94a3b8' }}>0%</span>
                      <span style={{ fontSize: '10px', color: '#94a3b8' }}>{taskIsLocked ? 'Task is locked' : selectedStatus === 'COMPLETED' ? 'Auto-set to 100%' : selectedStatus === 'NOT_STARTED' ? 'Auto-set to 0%' : 'Drag to adjust'}</span>
                      <span style={{ fontSize: '10px', color: '#94a3b8' }}>100%</span>
                    </div>
                  </div>
                </>
              )}

              {/* Remarks */}
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <label style={labelStyle}>Remarks <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0, color: '#64748b' }}>(optional)</span></label>
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} disabled={taskIsLocked && !adminMode} placeholder={taskIsLocked ? 'Task is locked' : adminMode ? 'Notes about account setup...' : 'Notes about this update...'}
                  style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: 500, color: '#000000', outline: 'none', resize: 'none', boxSizing: 'border-box' as const, backgroundColor: taskIsLocked && !adminMode ? '#f8fafc' : '#ffffff', opacity: taskIsLocked && !adminMode ? 0.6 : 1 }} />
              </div>

              {/* ── Action Summaries ── */}
              {adminMode && username && selectedRoleId && (
                <div style={{ padding: '16px 20px', backgroundColor: '#f5f3ff', borderRadius: '12px', border: '1px solid #c4b5fd', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#7c3aed', margin: '0 0 12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action Summary</p>
                  <div style={{ fontSize: '13px', color: '#6d28d9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><UserPlus size={14} /> Create account: <strong style={{ fontFamily: 'monospace' }}>{username}</strong></div>
                    {email && <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><Mail size={14} /> Email: <strong>{email}</strong>{emailIsReadOnly && <span style={{ color: '#059669', fontSize: '11px' }}>(by IT)</span>}</div>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><Key size={14} /> Role: <strong>{selRole?.name}</strong></div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}><Send size={14} /> Send activation email to set password</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><CheckCircle2 size={14} /> Complete task: <strong>{tt?.name}</strong></div>
                  </div>
                </div>
              )}

              {!adminMode && !taskIsLocked && selectedStatus !== currentTask?.status && (
                <div style={{ padding: '16px 20px', backgroundColor: '#f0f7ff', borderRadius: '12px', border: '1px solid #bae6fd', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                  <p style={{ fontSize: '12px', fontWeight: 700, color: '#1e3a5f', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Change Summary</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#1e40af' }}>
                    <span style={pillStyle(curSD?.color || FALLBACK_COLOR)}>{curSD?.name}</span>
                    <ArrowRight size={16} style={{ color: '#93c5fd' }} />
                    <span style={pillStyle(selSD.color)}>{selSD.name}</span>
                    <span style={{ color: '#93c5fd', margin: '0 4px' }}>|</span>
                    <span>{Number(currentTask?.completion_percentage || 0)}% → <strong>{percentage}%</strong></span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ═══ FOOTER ═══ */}
        <div style={footerStyle}>
          <button onClick={handleClose} style={cancelBtnStyle}>Cancel</button>
          {activeTab === 'status' && currentTask && (
            adminMode ? (
              <button onClick={handleSave} disabled={adminSaveDisabled} style={actionBtnStyle(adminSaveDisabled, '#7c3aed')}>
                {saving && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
                {!canComplete ? <><Lock size={14} /> Blocked by Dependencies</> : <><Send size={14} /> Create Account & Send Activation</>}
              </button>
            ) : (
              <button onClick={handleSave} disabled={normalSaveDisabled} style={actionBtnStyle(normalSaveDisabled, selSD.color || '#0a0f1a')}>
                {saving && <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />}
                {taskIsLocked ? <><Lock size={14} /> Task Locked</> : 'Update Status'}
              </button>
            )
          )}
        </div>

        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    </div>
  );
}