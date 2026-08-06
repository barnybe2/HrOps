'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Bell, LogOut, KeyRound, ChevronDown, Clock, CheckCircle, XCircle,
  FileText, Check, AlertTriangle, Zap, Info, User, PlayCircle,
  ListChecks, Building2, Circle, Flag, Pause, SkipForward, ArrowRight,
  Settings, Shield, RefreshCw, Lock, Eye, EyeOff, AlertCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  logout, getUser, isAdmin, isITDepartmentUser, canSwitchRole, isRoleSwitched,
  getOriginalRole, switchToAdminRole, switchToUserRole, switchBackToOriginalRole,
  clearUserCache, requiresPasswordForAdminSwitch,
} from '@/lib/auth';
import { verifyAdminPassword, getRolePermissions } from '@/lib/api';
import type { AuthUserData } from '@/lib/api';
import { getPendingAssignmentCount, getPendingAssignments } from '@/services/role-assignment.service';
import { getMyNotifications, getUnreadCount, markAsRead, markAllAsRead } from '@/services/notification.service';
import { getServiceRequest, reviewServiceRequest, type ServiceRequest, type ReviewServiceRequestDto } from '@/services/service-requests.service';
import { getActiveOnboardings, getMyOnboardingTasks } from '@/services/onboarding.service';
import RoleAssignmentModal from '@/components/employees/RoleAssignmentModal';
import ReviewRequestModal from '@/components/service-management/ReviewRequestModal';
import ChangePasswordModal from '@/components/auth/ChangePasswordModal';
import OnboardingDetailModal from '@/components/onboarding/OnboardingDetailModal';
import TaskStatusUpdateModal from '@/components/onboarding/TaskStatusUpdateModal';
import UsernameConfigModal from '@/components/onboarding/UsernameConfigModal';

function isActionRequired(type: string): boolean { return type === 'ACTION_REQUIRED'; }

const STATUS_ICONS: Record<string, any> = { NOT_STARTED: Circle, IN_PROGRESS: PlayCircle, ON_HOLD: Pause, COMPLETED: CheckCircle, SKIPPED: SkipForward };
const STATUS_COLORS: Record<string, string> = { NOT_STARTED: '#94a3b8', IN_PROGRESS: '#3b82f6', ON_HOLD: '#f59e0b', COMPLETED: '#16a34a', SKIPPED: '#94a3b8' };

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'SYSTEM_ADMIN', 'SYSADMIN'];
const HR_ROLES = ['HR_ADMIN', 'HR_MANAGER', 'HR_OFFICER', 'HR_STAFF', 'HR'];
const ADMIN_ROLE_CODE = 'SUPER_ADMIN';

export default function Header() {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [isLoadingNotifs, setIsLoadingNotifs] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [activeNotifTab, setActiveNotifTab] = useState<'notifications' | 'assignments' | 'onboarding'>('notifications');
  const [notifFilter, setNotifFilter] = useState<'ALL' | 'ACTION_REQUIRED' | 'INFO'>('ALL');
  const [reviewRequest, setReviewRequest] = useState<ServiceRequest | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isLoadingReviewRequest, setIsLoadingReviewRequest] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [onboardings, setOnboardings] = useState<any[]>([]);
  const [isLoadingOnboardings, setIsLoadingOnboardings] = useState(false);
  const [onboardingDetailOpen, setOnboardingDetailOpen] = useState(false);
  const [onboardingDetailId, setOnboardingDetailId] = useState<string | null>(null);
  const [myTasks, setMyTasks] = useState<any[]>([]);
  const [isLoadingMyTasks, setIsLoadingMyTasks] = useState(false);
  const [taskUpdateOpen, setTaskUpdateOpen] = useState(false);
  const [taskToUpdate, setTaskToUpdate] = useState<any>(null);
  const [onboardingSubTab, setOnboardingSubTab] = useState<'my-tasks' | 'overview'>('my-tasks');
  const [showUsernameConfig, setShowUsernameConfig] = useState(false);
  const [showRoleSwitchMenu, setShowRoleSwitchMenu] = useState(false);

  // Admin password verification modal state
  const [showAdminPasswordModal, setShowAdminPasswordModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminPasswordError, setAdminPasswordError] = useState('');
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [showAdminPasswordField, setShowAdminPasswordField] = useState(false);

  // Role switch loading state
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [switchError, setSwitchError] = useState('');

  const [user, setUserState] = useState<AuthUserData | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const roleSwitchRef = useRef<HTMLDivElement>(null);
  const adminPasswordInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const refreshUser = useCallback(() => {
    clearUserCache();
    setUserState(getUser());
  }, []);

  useEffect(() => { refreshUser(); }, [refreshUser]);

  const username = user?.username || '';
  const role = user?.role || '';
  const roleCode = user?.roleCode || user?.role || '';
  const userId = user?.id || '';
  
  // Use EXACT role matching
  const normalizedRoleCode = (roleCode || '').toUpperCase().trim();
  const isSuperAdmin = ADMIN_ROLES.includes(normalizedRoleCode);
  const isHrAdmin = HR_ROLES.includes(normalizedRoleCode);
  const isITUser = isITDepartmentUser();
  const isAdminUser = isAdmin();
  
  // Settings button: ONLY for actual admin roles (SUPER_ADMIN, ADMIN, etc.)
  // NOT for HR_ADMIN, IT users, or regular employees
  const showSettingsButton = isSuperAdmin;
  
  // Switch role button: Only for admins OR IT department users
  const showSwitchButton = canSwitchRole();
  
  const switched = user?.isRoleSwitched || false;
  const originalRoleCode = user?.originalRoleCode || '';

  const actionRequiredCount = notifications.filter(n => !n.is_read && isActionRequired(n.type)).length;
  const activeOnboardingCount = onboardings.filter(o => o.status === 'IN_PROGRESS').length;
  const pendingTaskCount = myTasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').length;
  
  // Badge count: Include pending assignments for admins and IT users
  const canManageAssignments = isSuperAdmin || isITUser;
  const totalBadgeCount = unreadCount + (canManageAssignments ? pendingCount : 0);

  const loadNotifications = useCallback(async () => { if (!userId) { setNotifications([]); return; } setIsLoadingNotifs(true); try { setNotifications((await getMyNotifications(30)) || []); } catch { setNotifications([]); } finally { setIsLoadingNotifs(false); } }, [userId]);
  const loadUnreadCount = useCallback(async () => { if (!userId) { setUnreadCount(0); return; } try { setUnreadCount((await getUnreadCount()).count || 0); } catch { setUnreadCount(0); } }, [userId]);
  const loadPendingRequests = useCallback(async () => { if (!canManageAssignments) return; setIsLoadingRequests(true); try { setPendingRequests((await getPendingAssignments()) || []); } catch { setPendingRequests([]); } finally { setIsLoadingRequests(false); } }, [canManageAssignments]);
  
  // Can view onboarding: HR roles or IT users
  const canViewOnboarding = isHrAdmin || isITUser;
  const loadOnboardings = useCallback(async () => { if (!canViewOnboarding) return; setIsLoadingOnboardings(true); try { setOnboardings((await getActiveOnboardings({ status: 'IN_PROGRESS' })) || []); } catch { setOnboardings([]); } finally { setIsLoadingOnboardings(false); } }, [canViewOnboarding]);
  const loadMyTasks = useCallback(async () => { if (!userId) return; setIsLoadingMyTasks(true); try { setMyTasks((await getMyOnboardingTasks()) || []); } catch { setMyTasks([]); } finally { setIsLoadingMyTasks(false); } }, [userId]);

  useEffect(() => { setNotifications([]); setUnreadCount(0); setPendingCount(0); setNotifOpen(false); if (userId) { loadUnreadCount(); loadNotifications(); loadMyTasks(); } }, [userId, loadUnreadCount, loadNotifications, loadMyTasks]);
  useEffect(() => { if (!userId) return; const i = setInterval(loadUnreadCount, 15000); return () => clearInterval(i); }, [userId, loadUnreadCount]);
  useEffect(() => { if (!canManageAssignments) { setPendingCount(0); return; } const load = async () => { try { setPendingCount((await getPendingAssignmentCount()).count || 0); } catch { } }; load(); const i = setInterval(load, 30000); return () => clearInterval(i); }, [canManageAssignments]);
  useEffect(() => { if (notifOpen && userId) { loadNotifications(); loadMyTasks(); if (canManageAssignments) loadPendingRequests(); if (canViewOnboarding) loadOnboardings(); } }, [notifOpen, userId, canManageAssignments, canViewOnboarding, loadNotifications, loadPendingRequests, loadOnboardings, loadMyTasks]);

  // Focus password input when modal opens
  useEffect(() => {
    if (showAdminPasswordModal && adminPasswordInputRef.current) {
      setTimeout(() => adminPasswordInputRef.current?.focus(), 100);
    }
  }, [showAdminPasswordModal]);

  // Handle admin password verification for role switch (IT users)
  const handleAdminPasswordVerification = async () => {
    if (!adminPassword.trim()) {
      setAdminPasswordError('Please enter the admin password');
      return;
    }

    setIsVerifyingPassword(true);
    setAdminPasswordError('');

    try {
      const result = await verifyAdminPassword(adminPassword);
      
      if (result.success && result.permissions && result.role) {
        // Password verified - switch to admin role with verified permissions from API
        switchToAdminRole(result.permissions, result.role);
        refreshUser();
        
        // Close modal and reset state
        setShowAdminPasswordModal(false);
        setAdminPassword('');
        setShowAdminPasswordField(false);
        setShowRoleSwitchMenu(false);
        
        // Reload data based on new role
        loadNotifications();
        loadMyTasks();
        loadUnreadCount();
      } else {
        setAdminPasswordError('Invalid admin password or no permissions returned');
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || 'Invalid admin password. Please try again.';
      setAdminPasswordError(message);
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  // Handle password input key press
  const handlePasswordKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdminPasswordVerification();
    }
    if (e.key === 'Escape') {
      setShowAdminPasswordModal(false);
      setAdminPassword('');
      setAdminPasswordError('');
      setShowAdminPasswordField(false);
    }
  };

  // Handle switch to admin for users who are already admins (fetch permissions from API)
  const handleAdminSwitchWithoutPassword = async () => {
    setIsSwitchingRole(true);
    setSwitchError('');

    try {
      // Fetch admin role permissions from the API
      const result = await getRolePermissions(ADMIN_ROLE_CODE);
      
      if (result.permissions && result.permissions.length > 0 && result.role) {
        switchToAdminRole(result.permissions, result.role);
        refreshUser();
        setShowRoleSwitchMenu(false);
        
        // Reload data
        loadNotifications();
        loadMyTasks();
        loadUnreadCount();
      } else {
        setSwitchError('Failed to fetch admin permissions');
      }
    } catch (error: any) {
      console.error('Failed to switch to admin:', error);
      setSwitchError('Failed to switch role. Please try again.');
    } finally {
      setIsSwitchingRole(false);
    }
  };

  // Handle switch to user view (fetch user role permissions from API)
  const handleUserSwitch = async () => {
    setIsSwitchingRole(true);
    setSwitchError('');

    try {
      const result = await getRolePermissions('EMP');
      
      if (result.permissions && result.role) {
        switchToUserRole(result.permissions, result.role);
        refreshUser();
        setShowRoleSwitchMenu(false);
        
        // Reload data
        loadNotifications();
        loadMyTasks();
        loadUnreadCount();
      } else {
        // If EMP role doesn't exist, use minimal permissions
        setSwitchError('User role not found in system');
      }
    } catch (error: any) {
      console.error('Failed to switch to user view:', error);
      setSwitchError('Failed to switch role. Please try again.');
    } finally {
      setIsSwitchingRole(false);
    }
  };

  // Role switch handler
  const handleRoleSwitch = async (targetRole: 'admin' | 'user' | 'original') => {
    setSwitchError('');
    
    if (targetRole === 'admin') {
      // Check if password verification is required
      if (requiresPasswordForAdminSwitch()) {
        // IT user needs to verify admin password
        setShowAdminPasswordModal(true);
        setAdminPassword('');
        setAdminPasswordError('');
        setShowAdminPasswordField(false);
        setShowRoleSwitchMenu(false);
        return;
      }
      // Admin user - fetch permissions from API and switch
      await handleAdminSwitchWithoutPassword();
    } else if (targetRole === 'user') {
      // Fetch user role permissions and switch
      await handleUserSwitch();
    } else {
      // Switch back to original
      setShowRoleSwitchMenu(false);
      switchBackToOriginalRole();
      refreshUser();
      loadNotifications();
      loadMyTasks();
      loadUnreadCount();
    }
  };

  const handleNotificationClick = async (notif: any) => {
    if (!notif.is_read) { try { await markAsRead(notif.id); setUnreadCount(p => Math.max(0, p - 1)); setNotifications(p => p.map(n => n.id === notif.id ? { ...n, is_read: true } : n)); } catch { } }
    const canReviewSR = canViewOnboarding && isActionRequired(notif.type) && notif.entity_type === 'SERVICE_REQUEST' && notif.entity_id && (notif.title?.includes('Needs Your Approval') || notif.message?.includes('forwarded for your final approval'));
    if (canReviewSR) { setNotifOpen(false); setIsLoadingReviewRequest(true); try { const r = await getServiceRequest(notif.entity_id); if (r.status === 'PENDING_HR_HEAD') { setReviewRequest(r); setShowReviewModal(true); } else if (notif.link?.trim()) router.push(notif.link); } catch { if (notif.link?.trim()) router.push(notif.link); } finally { setIsLoadingReviewRequest(false); } return; }
    if (notif.entity_type === 'EMPLOYEE_ONBOARDING' && notif.entity_id) { setNotifOpen(false); setOnboardingDetailId(notif.entity_id); setOnboardingDetailOpen(true); return; }
    if (notif.link?.trim()) { setNotifOpen(false); router.push(notif.link); }
  };

  const handleReviewSubmit = async (id: string, data: ReviewServiceRequestDto) => { await reviewServiceRequest(id, data); };
  const handleReviewModalClose = () => { setShowReviewModal(false); setReviewRequest(null); loadNotifications(); loadUnreadCount(); };
  const handleRevocationReviewed = () => { setShowReviewModal(false); setReviewRequest(null); loadNotifications(); loadUnreadCount(); };
  const handleMarkAllRead = async () => { try { await markAllAsRead(); setUnreadCount(0); setNotifications(p => p.map(n => ({ ...n, is_read: true }))); } catch { } };
  const handleRequestClick = (r: any) => { setSelectedRequest(r); setNotifOpen(false); setShowAssignModal(true); };
  const handleAssignSuccess = async () => { setShowAssignModal(false); setSelectedRequest(null); try { setPendingCount((await getPendingAssignmentCount()).count || 0); setPendingRequests((await getPendingAssignments()) || []); } catch { } };
  const handleOnboardingClick = (id: string) => { setNotifOpen(false); setOnboardingDetailId(id); setOnboardingDetailOpen(true); };
  const handleTaskAction = (task: any) => { setNotifOpen(false); setTaskToUpdate(task); setTaskUpdateOpen(true); };
  const handleTaskUpdateSuccess = () => { setTaskUpdateOpen(false); setTaskToUpdate(null); loadMyTasks(); loadNotifications(); loadUnreadCount(); if (canViewOnboarding) loadOnboardings(); };

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
      if (!notifRef.current?.contains(e.target as Node)) setNotifOpen(false);
      if (!roleSwitchRef.current?.contains(e.target as Node)) setShowRoleSwitchMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const getGreeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good Morning' : h < 18 ? 'Good Afternoon' : 'Good Evening'; };
  const getInitials = () => { if (!username) return 'U'; const p = username.split('.'); return p.length >= 2 ? `${p[0][0]}${p[1][0]}`.toUpperCase() : username[0]?.toUpperCase() || 'U'; };
  const fmtRel = (d: string) => { const diff = Date.now() - new Date(d).getTime(); const m = Math.floor(diff / 60000); const h = Math.floor(m / 60); const dy = Math.floor(h / 24); if (m < 1) return 'Just now'; if (m < 60) return `${m}m`; if (h < 24) return `${h}h`; if (dy < 7) return `${dy}d`; return new Date(d).toLocaleDateString(); };
  const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';
  const getNotifIcon = (t: string) => { switch (t) { case 'ACTION_REQUIRED': return { icon: Zap, color: '#f59e0b' }; case 'ACTION': return { icon: PlayCircle, color: '#8b5cf6' }; case 'SUCCESS': return { icon: CheckCircle, color: '#16a34a' }; case 'ERROR': return { icon: XCircle, color: '#dc2626' }; case 'WARNING': return { icon: AlertTriangle, color: '#d97706' }; case 'DOCUMENT': return { icon: FileText, color: '#3b82f6' }; case 'INFO': return { icon: Info, color: '#6366f1' }; default: return { icon: Bell, color: '#64748b' }; } };

  const filteredNotifs = (() => { if (!canViewOnboarding || notifFilter === 'ALL') return notifications; if (notifFilter === 'ACTION_REQUIRED') return notifications.filter(n => isActionRequired(n.type)); return notifications.filter(n => !isActionRequired(n.type)); })();
  const isHRReview = (n: any) => canViewOnboarding && isActionRequired(n.type) && n.entity_type === 'SERVICE_REQUEST' && n.entity_id && (n.title?.includes('Needs Your Approval') || n.message?.includes('forwarded for your final approval'));

  const renderNotif = (n: any) => {
    const { icon: NI, color: nc } = getNotifIcon(n.type); const isAct = isActionRequired(n.type); const isOB = n.entity_type === 'EMPLOYEE_ONBOARDING' && n.entity_id; const isHR = isHRReview(n); const click = n.link?.trim() || isHR || isOB;
    return (
      <button key={n.id} type="button" onClick={() => handleNotificationClick(n)} style={{ width: '100%', display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px', backgroundColor: n.is_read ? 'transparent' : isAct ? 'rgba(245,158,11,0.06)' : 'rgba(29,78,216,0.04)', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.04)', borderLeft: isAct && !n.is_read ? '2px solid #f59e0b' : '2px solid transparent', cursor: click ? 'pointer' : 'default', textAlign: 'left', transition: 'background-color 0.15s' }} onMouseEnter={e => { if (click) e.currentTarget.style.backgroundColor = isAct ? 'rgba(245,158,11,0.1)' : 'rgba(29,78,216,0.06)'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = n.is_read ? 'transparent' : isAct ? 'rgba(245,158,11,0.06)' : 'rgba(29,78,216,0.04)'; }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: `${nc}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><NI size={14} style={{ color: nc }} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}><p style={{ margin: 0, fontSize: 12, fontWeight: n.is_read ? 500 : 700, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 220 }}>{n.title}</p>{isAct && <span style={{ padding: '1px 6px', borderRadius: 3, backgroundColor: 'rgba(245,158,11,0.15)', color: '#fbbf24', fontSize: 8, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2 }}><Zap size={7} /> Action</span>}{!n.is_read && <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: isAct ? '#f59e0b' : '#1d4ed8' }} />}</div>
          <p style={{ margin: '3px 0 0', fontSize: 11, color: '#64748b', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.message}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}><span style={{ fontSize: 10, color: '#475569', display: 'flex', alignItems: 'center', gap: 3 }}><Clock size={9} /> {fmtRel(n.created_at)}</span>{click && <span style={{ fontSize: 9, fontWeight: 600, color: isAct ? '#fbbf24' : isOB ? '#a78bfa' : '#60a5fa', marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>{isHR ? <><Zap size={8} /> Review</> : isOB ? <><PlayCircle size={8} /> View</> : 'View →'}</span>}</div>
        </div>
      </button>
    );
  };

  const renderTask = (task: any) => {
    const tt = task.onboarding_program_tasks?.onboarding_task_types; const emp = task.employee_onboarding?.employees_employee_onboarding_employee_idToemployees; const pri = tt?.task_priorities; const SI = STATUS_ICONS[task.status] || Circle; const sc = STATUS_COLORS[task.status] || '#94a3b8'; const pct = Number(task.completion_percentage || 0); const isDone = task.status === 'COMPLETED' || task.status === 'SKIPPED';
    return (
      <div key={task.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', opacity: isDone ? 0.45 : 1 }}>
        <div style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: `${sc}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><SI size={12} style={{ color: sc }} /></div>
        <div style={{ flex: 1, minWidth: 0 }}><p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tt?.name || 'Task'}</p><div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>{emp && <span style={{ fontSize: 10, color: '#475569', display: 'flex', alignItems: 'center', gap: 2 }}><User size={8} />{emp.full_name}</span>}{pri && <span style={{ fontSize: 9, fontWeight: 700, color: pri.color || '#64748b', display: 'flex', alignItems: 'center', gap: 2 }}><Flag size={8} />{pri.name}</span>}<span style={{ fontSize: 9, color: '#475569', display: 'flex', alignItems: 'center', gap: 2 }}><Clock size={8} />Due: {fmtDate(task.due_date)}</span>{task.is_blocked && <span style={{ fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3, backgroundColor: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>Blocked</span>}</div></div>
        <div style={{ width: 36, flexShrink: 0, textAlign: 'right' }}><div style={{ fontSize: 10, fontWeight: 700, color: sc, marginBottom: 2 }}>{pct}%</div><div style={{ width: '100%', height: 3, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', borderRadius: 2, backgroundColor: sc }} /></div></div>
        {!isDone ? <button type="button" onClick={() => handleTaskAction(task)} style={{ padding: '5px 10px', borderRadius: 6, fontSize: 10, fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, backgroundColor: 'rgba(59,130,246,0.15)', color: '#60a5fa', transition: 'all 0.15s', flexShrink: 0 }} onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(59,130,246,0.25)'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(59,130,246,0.15)'; }}><ArrowRight size={10} /> Update</button> : <span style={{ fontSize: 9, fontWeight: 700, color: '#475569', padding: '3px 8px', borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.04)', flexShrink: 0 }}>{task.status === 'COMPLETED' ? 'Done' : 'Skipped'}</span>}
      </div>
    );
  };

  // Build tabs based on user role
  const buildTabs = (): { key: 'notifications' | 'assignments' | 'onboarding'; label: string; count: number; Icon: any }[] | null => {
    const tabs: { key: 'notifications' | 'assignments' | 'onboarding'; label: string; count: number; Icon: any }[] = [
      { key: 'notifications', label: 'Notifications', count: unreadCount, Icon: Bell },
    ];

    if (canManageAssignments) {
      tabs.push({ key: 'assignments', label: 'Roles', count: pendingCount, Icon: User });
    }

    if (canViewOnboarding || pendingTaskCount > 0) {
      tabs.push({ key: 'onboarding', label: canViewOnboarding ? 'Onboarding' : 'My Tasks', count: pendingTaskCount, Icon: ListChecks });
    }

    return tabs.length > 1 ? tabs : null;
  };

  const activeTabs = buildTabs();
  const showOnboardingOverview = canViewOnboarding;

  return (
    <>
      <header style={{ height: 72, background: 'linear-gradient(90deg,#0a0f1a 0%,#0d1424 100%)', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 28px' }}>
        <div>
          <p style={{ fontSize: 13, color: '#64748b', margin: 0, fontWeight: 500 }}>
            {getGreeting()}, <span style={{ color: '#f1f5f9', fontWeight: 600 }}>{username || 'User'}</span>
          </p>
          {/* IT Department indicator */}
          {isITUser && !switched && !isAdminUser && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.1))', color: '#93c5fd', display: 'flex', alignItems: 'center', gap: 3, border: '1px solid rgba(59,130,246,0.2)' }}>
                <Building2 size={8} />
                IT Department
              </span>
            </div>
          )}
          {/* Switched role indicator */}
          {switched && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(239,68,68,0.1))', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 3, border: '1px solid rgba(245,158,11,0.2)' }}>
                <RefreshCw size={8} />
                Viewing as: {user?.roleName}
              </span>
              <button
                type="button"
                onClick={() => handleRoleSwitch('original')}
                disabled={isSwitchingRole}
                style={{ fontSize: 9, fontWeight: 600, color: '#60a5fa', backgroundColor: 'transparent', border: 'none', cursor: isSwitchingRole ? 'not-allowed' : 'pointer', textDecoration: 'underline', padding: 0, opacity: isSwitchingRole ? 0.5 : 1 }}
              >
                Switch back
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Role Switch Button - Only for admins and IT department users */}
          {showSwitchButton && (
            <div ref={roleSwitchRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowRoleSwitchMenu(p => !p)}
                disabled={isSwitchingRole}
                title="Switch Role"
                style={{
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0 12px',
                  color: switched ? '#fbbf24' : '#64748b',
                  backgroundColor: switched ? 'rgba(245,158,11,0.08)' : 'transparent',
                  border: switched ? '1px solid rgba(245,158,11,0.2)' : '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 8,
                  cursor: isSwitchingRole ? 'not-allowed' : 'pointer',
                  transition: 'all 0.15s',
                  fontSize: 11,
                  fontWeight: 600,
                  opacity: isSwitchingRole ? 0.6 : 1,
                }}
                onMouseEnter={e => { if (!isSwitchingRole) { e.currentTarget.style.backgroundColor = switched ? 'rgba(245,158,11,0.12)' : 'rgba(139,92,246,0.08)'; e.currentTarget.style.color = switched ? '#fbbf24' : '#a78bfa'; } }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = switched ? 'rgba(245,158,11,0.08)' : 'transparent'; e.currentTarget.style.color = switched ? '#fbbf24' : '#64748b'; }}
              >
                {isSwitchingRole ? (
                  <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.2)', borderTopColor: switched ? '#fbbf24' : '#a78bfa', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
                ) : (
                  <Shield size={14} />
                )}
                {isSwitchingRole ? 'Switching...' : switched ? 'Switched' : 'Switch Role'}
              </button>

              {showRoleSwitchMenu && !isSwitchingRole && (
                <div style={{ position: 'absolute', right: 0, marginTop: 8, width: 280, backgroundColor: '#0d1424', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, boxShadow: '0 16px 32px rgba(0,0,0,0.4)', overflow: 'hidden', zIndex: 60 }}>
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Switch View</p>
                    <p style={{ margin: '4px 0 0', fontSize: 10, color: '#475569' }}>
                      Current: <span style={{ color: switched ? '#fbbf24' : '#60a5fa', fontWeight: 600 }}>{user?.roleName || roleCode}</span>
                      {switched && <span style={{ color: '#334155' }}> (original: {user?.originalRoleName || user?.originalRoleCode})</span>}
                    </p>
                    {isITUser && !isAdminUser && !switched && (
                      <p style={{ margin: '3px 0 0', fontSize: 9, color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Building2 size={8} /> IT Department — Password required for admin access
                      </p>
                    )}
                  </div>

                  {/* Error message */}
                  {switchError && (
                    <div style={{ padding: '8px 14px', backgroundColor: 'rgba(239,68,68,0.1)', borderBottom: '1px solid rgba(239,68,68,0.2)' }}>
                      <p style={{ margin: 0, fontSize: 10, color: '#f87171', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <AlertCircle size={10} /> {switchError}
                      </p>
                    </div>
                  )}

                  <div style={{ padding: '6px 0' }}>
                    {/* Switch to Admin - show for IT users (with lock icon) and hidden for already-active admins */}
                    {(!(isSuperAdmin && !switched)) && (
                      <button
                        type="button"
                        onClick={() => handleRoleSwitch('admin')}
                        disabled={isSwitchingRole}
                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background-color 0.15s' }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(139,92,246,0.08)'; }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(99,102,241,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Shield size={14} style={{ color: '#a78bfa' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#e2e8f0', display: 'flex', alignItems: 'center', gap: 6 }}>
                            Administrator
                            {requiresPasswordForAdminSwitch() && (
                              <Lock size={10} style={{ color: '#f59e0b' }} />
                            )}
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: 10, color: '#475569' }}>
                            {requiresPasswordForAdminSwitch() ? 'Requires admin password' : 'Full admin access & controls'}
                          </p>
                        </div>
                      </button>
                    )}

                    {/* Show active indicator if already admin and not switched */}
                    {isSuperAdmin && !switched && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', opacity: 0.6 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(99,102,241,0.15))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Shield size={14} style={{ color: '#a78bfa' }} />
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#334155' }}>Administrator</p>
                          <p style={{ margin: '2px 0 0', fontSize: 10, color: '#475569' }}>Full admin access & controls</p>
                        </div>
                        <span style={{ marginLeft: 'auto', fontSize: 8, fontWeight: 700, padding: '2px 6px', borderRadius: 3, backgroundColor: 'rgba(59,130,246,0.12)', color: '#60a5fa' }}>ACTIVE</span>
                      </div>
                    )}

                    {/* Switch to User - available for admins and IT users */}
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('user')}
                      disabled={isSwitchingRole}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background-color 0.15s' }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(34,197,94,0.06)'; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(34,197,94,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <User size={14} style={{ color: '#4ade80' }} />
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>User View</p>
                        <p style={{ margin: '2px 0 0', fontSize: 10, color: '#475569' }}>Standard employee experience</p>
                      </div>
                    </button>

                    {/* Switch back to original */}
                    {switched && (
                      <>
                        <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.06)', margin: '4px 14px' }} />
                        <button
                          type="button"
                          onClick={() => handleRoleSwitch('original')}
                          disabled={isSwitchingRole}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'background-color 0.15s' }}
                          onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(245,158,11,0.06)'; }}
                          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                        >
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(245,158,11,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <RefreshCw size={14} style={{ color: '#fbbf24' }} />
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#fbbf24' }}>Switch Back</p>
                            <p style={{ margin: '2px 0 0', fontSize: 10, color: '#475569' }}>Return to {user?.originalRoleName || user?.originalRoleCode}</p>
                          </div>
                        </button>
                      </>
                    )}
                  </div>

                  <div style={{ padding: '8px 14px', borderTop: '1px solid rgba(255,255,255,0.06)', backgroundColor: 'rgba(0,0,0,0.15)' }}>
                    <p style={{ margin: 0, fontSize: 9, color: '#334155', lineHeight: 1.4 }}>
                      {isITUser && !isAdminUser
                        ? 'IT users require admin password verification. Permissions are fetched from the database.'
                        : 'Role switching is session-only. Permissions are fetched from the database.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Settings Button - ONLY for actual admin roles (SUPER_ADMIN, ADMIN, etc.) */}
          {showSettingsButton && (
            <button type="button" onClick={() => setShowUsernameConfig(true)} title="Account Settings" style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s' }} onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(139,92,246,0.1)'; e.currentTarget.style.color = '#a78bfa'; e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}><Settings size={16} /></button>
          )}

          {/* Notifications */}
          <div ref={notifRef} style={{ position: 'relative' }}>
            <button type="button" onClick={() => setNotifOpen(p => !p)} style={{ position: 'relative', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s' }} onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#f1f5f9'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#64748b'; }}><Bell size={16} />{(totalBadgeCount > 0 || pendingTaskCount > 0) && <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: pendingTaskCount > 0 ? '#8b5cf6' : actionRequiredCount > 0 ? '#f59e0b' : '#dc2626', color: '#fff', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px', border: '2px solid #0a0f1a' }}>{Math.min(totalBadgeCount + pendingTaskCount, 99) || pendingTaskCount}</span>}</button>
            {notifOpen && (
              <div style={{ position: 'absolute', right: 0, marginTop: 8, width: 420, backgroundColor: '#0d1424', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, boxShadow: '0 16px 32px rgba(0,0,0,0.4)', overflow: 'hidden', zIndex: 50 }}>
                {activeTabs && <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{activeTabs.map(t => <button key={t.key} onClick={() => setActiveNotifTab(t.key)} style={{ flex: 1, padding: 10, fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: activeNotifTab === t.key ? 'rgba(29,78,216,0.1)' : 'transparent', color: activeNotifTab === t.key ? '#93c5fd' : '#475569', borderBottom: activeNotifTab === t.key ? '2px solid #1d4ed8' : '2px solid transparent' }}><t.Icon size={12} /> {t.label}{t.count > 0 && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 8, backgroundColor: activeNotifTab === t.key ? 'rgba(29,78,216,0.2)' : 'rgba(255,255,255,0.06)', color: activeNotifTab === t.key ? '#93c5fd' : '#475569' }}>{t.count}</span>}</button>)}</div>}
                {!activeTabs && <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>Notifications</h4>{unreadCount > 0 && <p style={{ margin: '3px 0 0', fontSize: 10, color: '#475569' }}>{unreadCount} unread</p>}</div>{unreadCount > 0 && <button onClick={handleMarkAllRead} style={{ fontSize: 10, fontWeight: 600, color: '#475569', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Check size={10} /> Mark all read</button>}</div>}
                {canViewOnboarding && activeNotifTab === 'notifications' && <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}><div style={{ padding: '10px 16px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{unreadCount > 0 && <span style={{ fontSize: 10, color: '#475569' }}>{unreadCount} unread</span>}{actionRequiredCount > 0 && <span style={{ padding: '1px 6px', borderRadius: 3, backgroundColor: 'rgba(245,158,11,0.15)', color: '#fbbf24', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 2 }}><Zap size={7} /> {actionRequiredCount}</span>}</div>{unreadCount > 0 && <button onClick={handleMarkAllRead} style={{ fontSize: 10, fontWeight: 600, color: '#475569', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Check size={10} /> Mark all read</button>}</div><div style={{ display: 'flex', padding: '0 16px', gap: 2 }}>{[{ k: 'ALL' as const, l: 'All', I: Bell }, { k: 'ACTION_REQUIRED' as const, l: 'Action', I: Zap }, { k: 'INFO' as const, l: 'Info', I: Info }].map(t => <button key={t.k} onClick={() => setNotifFilter(t.k)} style={{ padding: '5px 10px', fontSize: 10, fontWeight: 700, border: 'none', cursor: 'pointer', borderRadius: '4px 4px 0 0', display: 'flex', alignItems: 'center', gap: 3, backgroundColor: notifFilter === t.k ? (t.k === 'ACTION_REQUIRED' ? 'rgba(245,158,11,0.12)' : 'rgba(29,78,216,0.1)') : 'transparent', color: notifFilter === t.k ? (t.k === 'ACTION_REQUIRED' ? '#fbbf24' : '#93c5fd') : '#475569', borderBottom: notifFilter === t.k ? (t.k === 'ACTION_REQUIRED' ? '2px solid #f59e0b' : '2px solid #1d4ed8') : '2px solid transparent' }}><t.I size={9} /> {t.l}</button>)}</div></div>}
                {canManageAssignments && !canViewOnboarding && activeNotifTab === 'notifications' && unreadCount > 0 && <div style={{ padding: '6px 16px', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', justifyContent: 'flex-end' }}><button onClick={handleMarkAllRead} style={{ fontSize: 10, fontWeight: 600, color: '#475569', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 3 }}><Check size={10} /> Mark all read</button></div>}
                {activeNotifTab === 'notifications' && <div style={{ maxHeight: 360, overflowY: 'auto' }}>{isLoadingNotifs ? <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: '#475569' }}>Loading...</div> : filteredNotifs.length > 0 ? filteredNotifs.map(renderNotif) : <div style={{ padding: 36, textAlign: 'center' }}><Bell size={28} style={{ color: '#1e293b', margin: '0 auto 10px', opacity: 0.4 }} /><p style={{ margin: 0, fontSize: 12, color: '#475569' }}>No notifications</p></div>}</div>}
                {activeNotifTab === 'onboarding' && <div>{showOnboardingOverview && <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.04)', padding: '0 16px' }}><button onClick={() => setOnboardingSubTab('my-tasks')} style={{ padding: '8px 12px', fontSize: 10, fontWeight: 700, border: 'none', cursor: 'pointer', backgroundColor: 'transparent', color: onboardingSubTab === 'my-tasks' ? '#a78bfa' : '#475569', borderBottom: onboardingSubTab === 'my-tasks' ? '2px solid #8b5cf6' : '2px solid transparent', display: 'flex', alignItems: 'center', gap: 4 }}><Flag size={9} /> My Tasks {pendingTaskCount > 0 && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 8, backgroundColor: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}>{pendingTaskCount}</span>}</button><button onClick={() => setOnboardingSubTab('overview')} style={{ padding: '8px 12px', fontSize: 10, fontWeight: 700, border: 'none', cursor: 'pointer', backgroundColor: 'transparent', color: onboardingSubTab === 'overview' ? '#a78bfa' : '#475569', borderBottom: onboardingSubTab === 'overview' ? '2px solid #8b5cf6' : '2px solid transparent', display: 'flex', alignItems: 'center', gap: 4 }}><Building2 size={9} /> Overview {activeOnboardingCount > 0 && <span style={{ fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 8, backgroundColor: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}>{activeOnboardingCount}</span>}</button></div>}<div style={{ maxHeight: 340, overflowY: 'auto' }}>{(onboardingSubTab === 'my-tasks' || !showOnboardingOverview) && (isLoadingMyTasks ? <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: '#475569' }}>Loading...</div> : myTasks.length > 0 ? <>{myTasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').length > 0 && <div style={{ padding: '8px 16px 4px', fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Action Required ({myTasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').length})</div>}{myTasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'SKIPPED').map(renderTask)}{myTasks.filter(t => t.status === 'COMPLETED' || t.status === 'SKIPPED').length > 0 && <div style={{ padding: '8px 16px 4px', fontSize: 10, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Completed</div>}{myTasks.filter(t => t.status === 'COMPLETED' || t.status === 'SKIPPED').map(renderTask)}</> : <div style={{ padding: 36, textAlign: 'center' }}><ListChecks size={28} style={{ color: '#1e293b', margin: '0 auto 10px', opacity: 0.4 }} /><p style={{ margin: 0, fontSize: 12, color: '#475569' }}>No tasks assigned to you</p></div>)}{onboardingSubTab === 'overview' && showOnboardingOverview && (isLoadingOnboardings ? <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: '#475569' }}>Loading...</div> : onboardings.length > 0 ? <>{onboardings.map(ob => { const e = ob.employees_employee_onboarding_employee_idToemployees; const pr = ob.onboarding_programs; const p = ob.progress; const pct = p?.overall_percentage || 0; const ini = e?.full_name?.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase() || '?'; return <button key={ob.id} type="button" onClick={() => handleOnboardingClick(ob.id)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', backgroundColor: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', textAlign: 'left', transition: 'background-color 0.15s' }} onMouseEnter={ev => { ev.currentTarget.style.backgroundColor = 'rgba(139,92,246,0.06)'; }} onMouseLeave={ev => { ev.currentTarget.style.backgroundColor = 'transparent'; }}><div style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: 'rgba(139,92,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: '#a78bfa', flexShrink: 0 }}>{ini}</div><div style={{ flex: 1, minWidth: 0 }}><p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#f1f5f9', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e?.full_name || '—'}</p><span style={{ fontSize: 10, color: '#475569' }}>{pr?.name} · {p?.tasks?.completed}/{p?.tasks?.total}</span></div><div style={{ width: 44, flexShrink: 0 }}><div style={{ fontSize: 10, fontWeight: 700, color: pct >= 100 ? '#4ade80' : '#93c5fd', textAlign: 'right', marginBottom: 2 }}>{pct}%</div><div style={{ width: '100%', height: 3, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}><div style={{ width: `${pct}%`, height: '100%', borderRadius: 2, backgroundColor: pct >= 100 ? '#4ade80' : '#60a5fa' }} /></div></div></button>; })}<button type="button" onClick={() => { setNotifOpen(false); router.push('/dashboard/hr/onboarding'); }} style={{ width: '100%', padding: '10px 16px', fontSize: 11, fontWeight: 600, color: '#60a5fa', backgroundColor: 'transparent', border: 'none', borderTop: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}><PlayCircle size={11} /> View Dashboard</button></> : <div style={{ padding: 36, textAlign: 'center' }}><ListChecks size={28} style={{ color: '#1e293b', margin: '0 auto 10px', opacity: 0.4 }} /><p style={{ margin: 0, fontSize: 12, color: '#475569' }}>No active onboardings</p></div>)}</div></div>}
                {canManageAssignments && activeNotifTab === 'assignments' && <div style={{ maxHeight: 360, overflowY: 'auto' }}>{isLoadingRequests ? <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: '#475569' }}>Loading...</div> : pendingRequests.length > 0 ? pendingRequests.map(req => { const em = req.employees; const ru = req.users_role_assignment_requests_user_idTousers; return <button key={req.id} type="button" onClick={() => handleRequestClick(req)} style={{ width: '100%', display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 16px', backgroundColor: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', textAlign: 'left', transition: 'background-color 0.15s' }} onMouseEnter={ev => { ev.currentTarget.style.backgroundColor = 'rgba(29,78,216,0.06)'; }} onMouseLeave={ev => { ev.currentTarget.style.backgroundColor = 'transparent'; }}><div style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: 'rgba(29,78,216,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#93c5fd', flexShrink: 0 }}>{em?.first_name?.[0]}{em?.last_name?.[0]}</div><div style={{ flex: 1 }}><p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>{em?.full_name || `${em?.first_name} ${em?.last_name}`}</p><p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>@{ru?.username}</p><span style={{ fontSize: 10, color: '#334155', display: 'flex', alignItems: 'center', gap: 3, marginTop: 4 }}><Clock size={9} /> {fmtRel(req.created_at)}</span></div><span style={{ padding: '3px 6px', borderRadius: 4, backgroundColor: 'rgba(234,179,8,0.12)', color: '#fbbf24', fontSize: 9, fontWeight: 700, flexShrink: 0 }}>PENDING</span></button>; }) : <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: '#475569' }}>No pending</div>}</div>}
                <div style={{ padding: '8px 16px', borderTop: '1px solid rgba(255,255,255,0.06)', textAlign: 'center' }}><p style={{ margin: 0, fontSize: 10, color: '#334155' }}>{activeNotifTab === 'onboarding' && onboardingSubTab === 'my-tasks' ? 'Click "Update" to change task status' : activeNotifTab === 'onboarding' ? 'Click to view details' : activeNotifTab === 'assignments' ? 'Click to assign' : 'Notifications'}</p></div>
              </div>
            )}
          </div>

          <div style={{ width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.06)' }} />

          {/* User menu */}
          <div ref={menuRef} style={{ position: 'relative' }}>
            <button type="button" onClick={() => setOpen(p => !p)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; }} onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: switched ? 'rgba(245,158,11,0.12)' : isITUser && !isAdminUser ? 'rgba(59,130,246,0.12)' : 'rgba(29,78,216,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: switched ? '#fbbf24' : isITUser && !isAdminUser ? '#60a5fa' : '#93c5fd' }}>{getInitials()}</div>
              <div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>{username || 'User'}</p>
                {switched && <p style={{ margin: 0, fontSize: 9, color: '#fbbf24' }}>{user?.roleName}</p>}
                {!switched && isITUser && !isAdminUser && <p style={{ margin: 0, fontSize: 9, color: '#60a5fa' }}>IT Department</p>}
              </div>
              <ChevronDown size={14} color="#475569" style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }} />
            </button>
            {open && <div style={{ position: 'absolute', right: 0, marginTop: 8, width: 200, backgroundColor: '#0d1424', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, boxShadow: '0 16px 32px rgba(0,0,0,0.4)', overflow: 'hidden', zIndex: 50 }}><div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}><p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>{username}</p>{switched && <p style={{ margin: '2px 0 0', fontSize: 10, color: '#fbbf24' }}>Viewing as {user?.roleName}</p>}{!switched && isITUser && !isAdminUser && <p style={{ margin: '2px 0 0', fontSize: 10, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: 3 }}><Building2 size={9} /> IT Department</p>}</div><div style={{ padding: '4px 0' }}><button type="button" onClick={() => { setOpen(false); router.push('/dashboard/user/'); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', fontSize: 12, fontWeight: 500, color: '#94a3b8', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.color = '#93c5fd'; e.currentTarget.style.backgroundColor = 'rgba(29,78,216,0.06)'; }} onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.backgroundColor = 'transparent'; }}><User size={14} /> My Profile</button><button type="button" onClick={() => { setOpen(false); setShowChangePassword(true); }} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', fontSize: 12, fontWeight: 500, color: '#94a3b8', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.color = '#93c5fd'; e.currentTarget.style.backgroundColor = 'rgba(29,78,216,0.06)'; }} onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.backgroundColor = 'transparent'; }}><KeyRound size={14} /> Change Password</button><div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.06)', margin: '2px 14px' }} /><button type="button" onClick={() => void logout()} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', fontSize: 12, fontWeight: 500, color: '#ef4444', backgroundColor: 'transparent', border: 'none', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.color = '#fca5a5'; e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.06)'; }} onMouseLeave={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.backgroundColor = 'transparent'; }}><LogOut size={14} /> Logout</button></div></div>}
          </div>
        </div>
      </header>

      {/* Admin Password Verification Modal */}
      {showAdminPasswordModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(4px)' }}>
          <div style={{ backgroundColor: '#0d1424', borderRadius: 16, padding: 0, width: 400, maxWidth: '90vw', boxShadow: '0 24px 48px rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(99,102,241,0.05))' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(99,102,241,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Shield size={20} style={{ color: '#a78bfa' }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>Admin Verification Required</h3>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>Enter an admin password to continue</p>
                </div>
              </div>
            </div>
            <div style={{ padding: '24px' }}>
              <p style={{ margin: '0 0 16px', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                To switch to administrator view, please enter the password of any active administrator account.
              </p>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Admin Password</label>
                <div style={{ position: 'relative' }}>
                  <input ref={adminPasswordInputRef} type={showAdminPasswordField ? 'text' : 'password'} value={adminPassword} onChange={(e) => { setAdminPassword(e.target.value); setAdminPasswordError(''); }} onKeyDown={handlePasswordKeyPress} placeholder="Enter admin password" disabled={isVerifyingPassword} style={{ width: '100%', padding: '12px 44px 12px 14px', fontSize: 14, backgroundColor: 'rgba(255,255,255,0.03)', border: adminPasswordError ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#f1f5f9', outline: 'none', transition: 'all 0.15s', boxSizing: 'border-box', opacity: isVerifyingPassword ? 0.6 : 1 }} onFocus={(e) => { e.currentTarget.style.borderColor = adminPasswordError ? 'rgba(239,68,68,0.5)' : 'rgba(139,92,246,0.5)'; e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)'; }} onBlur={(e) => { e.currentTarget.style.borderColor = adminPasswordError ? 'rgba(239,68,68,0.5)' : 'rgba(255,255,255,0.1)'; e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.03)'; }} />
                  <button type="button" onClick={() => setShowAdminPasswordField(p => !p)} disabled={isVerifyingPassword} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: isVerifyingPassword ? 'not-allowed' : 'pointer', padding: 4, color: '#64748b', opacity: isVerifyingPassword ? 0.5 : 1 }}>{showAdminPasswordField ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                </div>
                {adminPasswordError && <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, padding: '8px 12px', backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 6, border: '1px solid rgba(239,68,68,0.2)' }}><AlertCircle size={14} style={{ color: '#f87171', flexShrink: 0 }} /><p style={{ margin: 0, fontSize: 12, color: '#f87171' }}>{adminPasswordError}</p></div>}
              </div>
              <div style={{ padding: '10px 12px', backgroundColor: 'rgba(245,158,11,0.06)', borderRadius: 8, border: '1px solid rgba(245,158,11,0.15)', marginBottom: 20 }}><p style={{ margin: 0, fontSize: 11, color: '#fbbf24', display: 'flex', alignItems: 'flex-start', gap: 6, lineHeight: 1.4 }}><Lock size={12} style={{ flexShrink: 0, marginTop: 1 }} />This action will be logged for security purposes.</p></div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => { setShowAdminPasswordModal(false); setAdminPassword(''); setAdminPasswordError(''); setShowAdminPasswordField(false); }} disabled={isVerifyingPassword} style={{ flex: 1, padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#94a3b8', backgroundColor: 'transparent', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, cursor: isVerifyingPassword ? 'not-allowed' : 'pointer', transition: 'all 0.15s', opacity: isVerifyingPassword ? 0.5 : 1 }} onMouseEnter={(e) => { if (!isVerifyingPassword) { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#e2e8f0'; } }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#94a3b8'; }}>Cancel</button>
                <button type="button" onClick={handleAdminPasswordVerification} disabled={isVerifyingPassword || !adminPassword.trim()} style={{ flex: 1, padding: '12px 16px', fontSize: 13, fontWeight: 600, color: '#fff', background: isVerifyingPassword || !adminPassword.trim() ? 'rgba(139,92,246,0.3)' : 'linear-gradient(135deg, #8b5cf6, #7c3aed)', border: 'none', borderRadius: 8, cursor: isVerifyingPassword || !adminPassword.trim() ? 'not-allowed' : 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onMouseEnter={(e) => { if (!isVerifyingPassword && adminPassword.trim()) e.currentTarget.style.transform = 'translateY(-1px)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}>{isVerifyingPassword ? <><div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />Verifying...</> : <><Shield size={14} />Verify & Switch</>}</button>
              </div>
            </div>
          </div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      <RoleAssignmentModal open={showAssignModal} request={selectedRequest} onClose={() => { setShowAssignModal(false); setSelectedRequest(null); }} onSuccess={handleAssignSuccess} />
      <ReviewRequestModal open={showReviewModal} request={reviewRequest} onClose={handleReviewModalClose} onSubmit={handleReviewSubmit} onRevocationReviewed={handleRevocationReviewed} />
      <ChangePasswordModal open={showChangePassword} onClose={() => setShowChangePassword(false)} forced={false} />
      <OnboardingDetailModal open={onboardingDetailOpen} onboardingId={onboardingDetailId} onClose={() => { setOnboardingDetailOpen(false); setOnboardingDetailId(null); }} />
      <TaskStatusUpdateModal open={taskUpdateOpen} task={taskToUpdate} onClose={() => { setTaskUpdateOpen(false); setTaskToUpdate(null); }} onSuccess={handleTaskUpdateSuccess} />
      <UsernameConfigModal open={showUsernameConfig} onClose={() => setShowUsernameConfig(false)} />
      {isLoadingReviewRequest && <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}><div style={{ backgroundColor: '#fff', borderRadius: 10, padding: '28px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, boxShadow: '0 16px 32px rgba(0,0,0,0.2)' }}><div style={{ width: 32, height: 32, border: '2px solid #e2e8f0', borderTopColor: '#1d4ed8', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /><p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: '#1f2937' }}>Loading...</p></div><style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style></div>}
    </>
  );
} 