'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  getUsers,
  getRoles,
  getUserPermissions,
  activateUser,
  deactivateUser,
  unlockUser,
  exportUsers,
} from '@/services/user.service';
import type { UserRecord, UserSummary, RoleOption, UserPermissionsResponse, UserStatus, UserDateRange } from '@/types/user';
import {
  Search, Filter, Users, UserCheck, Lock, Shield, KeyRound, Eye, Loader2, Wifi, Unlock,
  Download, Calendar, RefreshCw, ChevronLeft, ChevronRight, User,
} from 'lucide-react';
import AssignRoleModal from './AssignRoleModal';
import ViewPermissionsModal from './ViewPermissionsModal';
import ResetPasswordModal from './ResetPasswordModal';
import SessionManagementModal from './SessionManagementModal';
import UserDetailModal from './UserDetailModal';
import ConfirmActionModal from './ConfirmActionModal';

const STATUS_OPTIONS: { value: UserStatus | ''; label: string }[] = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'locked', label: 'Locked' },
];

const DATE_RANGE_OPTIONS: { value: UserDateRange | ''; label: string }[] = [
  { value: '', label: 'All Time' },
  { value: '1d', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
];

export default function UserTable() {
  // Data
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [summary, setSummary] = useState<UserSummary>({ totalUsers: 0, activeUsers: 0, inactiveUsers: 0, lockedUsers: 0 });
  const [permissionData, setPermissionData] = useState<UserPermissionsResponse | null>(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  // Filters
  const [search, setSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [rangeFilter, setRangeFilter] = useState<UserDateRange | ''>('');

  // Selected user
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedUsername, setSelectedUsername] = useState('');
  const [selectedUserRoleName, setSelectedUserRoleName] = useState('');
  const [selectedUserRoleId, setSelectedUserRoleId] = useState('');

  // Modals
  const [showAssignRoleModal, setShowAssignRoleModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ type: 'activate' | 'deactivate' | 'unlock'; user: UserRecord } | null>(null);

  // Loading
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Load users
  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getUsers(page, limit, {
        search: search || undefined,
        roleId: selectedRole || undefined,
        status: statusFilter || undefined,
        range: rangeFilter || undefined,
      });
      setUsers(response.data);
      setSummary(response.summary);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, selectedRole, statusFilter, rangeFilter]);

  const loadRoles = useCallback(async () => {
    try {
      const data = await getRoles();
      setRoles(data);
    } catch (error) {
      console.error('Failed to load roles:', error);
    }
  }, []);

  useEffect(() => { loadRoles(); }, [loadRoles]);
  useEffect(() => { loadUsers(); }, [loadUsers]);

  const handleSearch = () => { setPage(1); loadUsers(); };
  const handleResetFilters = () => { setSearch(''); setSelectedRole(''); setStatusFilter(''); setRangeFilter(''); setPage(1); };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportUsers({
        search: search || undefined,
        roleId: selectedRole || undefined,
        status: statusFilter || undefined,
        range: rangeFilter || undefined,
      });
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleViewPermissions = async (userId: string) => {
    try {
      const data = await getUserPermissions(userId);
      setPermissionData(data);
      setShowPermissionModal(true);
    } catch (error) {
      console.error(error);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, user } = confirmAction;
    setActionLoadingId(user.id);
    try {
      if (type === 'activate') await activateUser(user.id);
      else if (type === 'deactivate') await deactivateUser(user.id);
      else if (type === 'unlock') await unlockUser(user.id);
      await loadUsers();
    } catch (error: any) {
      console.error(`Failed to ${type} user:`, error);
    } finally {
      setActionLoadingId(null);
      setConfirmAction(null);
    }
  };

  const cardStyle = { display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const iconBoxStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 };
  const actionButtonStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer', transition: 'all 0.2s ease' };

  return (
    <>
      <div>
        {/* Header */}
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: 0 }}>User Management</h1>
          <p style={{ fontSize: '14px', color: '#475569', margin: '4px 0 0 0' }}>Manage system users, roles, sessions and account status.</p>
        </div>

        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}><Users size={22} style={{ color: '#1d4ed8' }} /></div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Total Users</p>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{summary.totalUsers.toLocaleString()}</h2>
            </div>
          </div>
          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}><UserCheck size={22} style={{ color: '#16a34a' }} /></div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Active</p>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{summary.activeUsers.toLocaleString()}</h2>
            </div>
          </div>
          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}><Lock size={22} style={{ color: '#dc2626' }} /></div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Inactive</p>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{summary.inactiveUsers.toLocaleString()}</h2>
            </div>
          </div>
          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}><Lock size={22} style={{ color: '#d97706' }} /></div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Locked</p>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{summary.lockedUsers.toLocaleString()}</h2>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={16} style={{ color: '#0f172a' }} />
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Search & Filter</h3>
            </div>
            <button onClick={handleResetFilters} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: '12px', fontWeight: '600', color: '#64748b', cursor: 'pointer' }}>
              <RefreshCw size={12} />Reset
            </button>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
              <input type="text" placeholder="Search by username, name, email, code..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
            </div>
            <select value={selectedRole} onChange={(e) => { setSelectedRole(e.target.value); setPage(1); }} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '160px', cursor: 'pointer' }}>
              <option value="">All Roles</option>
              {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
            </select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as UserStatus | ''); setPage(1); }} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '140px', cursor: 'pointer' }}>
              {STATUS_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
            </select>
            <div style={{ position: 'relative' }}>
              <Calendar style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={14} />
              <select value={rangeFilter} onChange={(e) => { setRangeFilter(e.target.value as UserDateRange | ''); setPage(1); }} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 36px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '150px', cursor: 'pointer' }}>
                {DATE_RANGE_OPTIONS.map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={handleSearch} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
              <Search size={14} />Search
            </button>
            <button onClick={handleExport} disabled={isExporting} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#059669', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isExporting ? 'not-allowed' : 'pointer', opacity: isExporting ? 0.7 : 1 }}>
              <Download size={14} />{isExporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {['Employee Code', 'Full Name', 'Username', 'Email', 'Role', 'Status', 'Last Login', 'Actions'].map((h) => (
                    <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ffffff' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>Loading...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>No users found</td></tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{user.employee?.employee_code || '-'}</td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{user.employee?.full_name || '-'}</td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{user.username}</td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#64748b' }}>{user.employee?.email || '-'}</td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#0c4a6e', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{user.role?.name || '-'}</span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: user.is_active ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                          {user.is_locked && <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#d97706', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>Locked</span>}
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#64748b', whiteSpace: 'nowrap' }}>
                        {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : '-'}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {/* View Detail */}
                          <button onClick={() => { setSelectedUserId(user.id); setShowDetailModal(true); }} title="View Details" style={actionButtonStyle}><User size={15} style={{ color: '#0f172a' }} /></button>
                          {/* Assign Role */}
                          <button onClick={() => { setSelectedUserId(user.id); setSelectedUserRoleName(user.role?.name || ''); setSelectedUserRoleId(user.role?.id || ''); setShowAssignRoleModal(true); }} title="Assign Role" style={actionButtonStyle}><Shield size={15} style={{ color: '#2563eb' }} /></button>
                          {/* View Permissions */}
                          <button onClick={() => handleViewPermissions(user.id)} title="View Permissions" style={actionButtonStyle}><Eye size={15} style={{ color: '#16a34a' }} /></button>
                          {/* Sessions */}
                          <button onClick={() => { setSelectedUserId(user.id); setSelectedUsername(user.username); setShowSessionModal(true); }} title="View Sessions" style={actionButtonStyle}><Wifi size={15} style={{ color: '#8b5cf6' }} /></button>
                          {/* Reset Password */}
                          <button onClick={() => { setSelectedUserId(user.id); setSelectedUsername(user.username); setShowResetPasswordModal(true); }} title="Reset Password" style={actionButtonStyle}><KeyRound size={15} style={{ color: '#d97706' }} /></button>
                          {/* Unlock */}
                          {user.is_locked && (
                            <button onClick={() => setConfirmAction({ type: 'unlock', user })} disabled={actionLoadingId === user.id} title="Unlock Account" style={{ ...actionButtonStyle, borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' }}>
                              {actionLoadingId === user.id ? <Loader2 size={15} color="#16a34a" style={{ animation: 'spin 1s linear infinite' }} /> : <Unlock size={15} style={{ color: '#16a34a' }} />}
                            </button>
                          )}
                          {/* Activate/Deactivate */}
                          <button onClick={() => setConfirmAction({ type: user.is_active ? 'deactivate' : 'activate', user })} disabled={actionLoadingId === user.id} title={user.is_active ? 'Deactivate User' : 'Activate User'} style={{ ...actionButtonStyle, opacity: actionLoadingId === user.id ? 0.6 : 1 }}>
                            {actionLoadingId === user.id ? <Loader2 size={15} color="#6b7280" style={{ animation: 'spin 1s linear infinite' }} /> : user.is_active ? <Lock size={15} color="#dc2626" /> : <UserCheck size={15} color="#16a34a" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', margin: 0 }}>Page {page} of {totalPages} ({summary.totalUsers.toLocaleString()} total users)</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 16px', borderRadius: '8px', backgroundColor: page === 1 ? '#e2e8f0' : '#0f172a', color: page === 1 ? '#94a3b8' : '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>
                  <ChevronLeft size={16} />Previous
                </button>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 16px', borderRadius: '8px', backgroundColor: page === totalPages ? '#e2e8f0' : '#0f172a', color: page === totalPages ? '#94a3b8' : '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>
                  Next<ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AssignRoleModal open={showAssignRoleModal} userId={selectedUserId} currentRoleName={selectedUserRoleName} currentRoleId={selectedUserRoleId} roles={roles} onClose={() => setShowAssignRoleModal(false)} onSuccess={() => loadUsers()} />
      <ViewPermissionsModal open={showPermissionModal} onClose={() => setShowPermissionModal(false)} role={permissionData?.role ?? ''} permissions={permissionData?.permissions ?? []} />
      <ResetPasswordModal open={showResetPasswordModal} userId={selectedUserId} username={selectedUsername} onClose={() => setShowResetPasswordModal(false)} />
      <SessionManagementModal open={showSessionModal} onClose={() => setShowSessionModal(false)} userId={selectedUserId} username={selectedUsername} />
      <UserDetailModal open={showDetailModal} onClose={() => setShowDetailModal(false)} userId={selectedUserId} />

      {/* Confirm Action Modal */}
      {confirmAction && (
        <ConfirmActionModal
          open={true}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmAction.type === 'activate' ? 'Activate User' :
            confirmAction.type === 'deactivate' ? 'Deactivate User' :
            'Unlock Account'
          }
          message={
            confirmAction.type === 'activate'
              ? `Are you sure you want to activate @${confirmAction.user.username}?`
              : confirmAction.type === 'deactivate'
                ? `Are you sure you want to deactivate @${confirmAction.user.username}? This will revoke all active sessions.`
                : `Are you sure you want to unlock @${confirmAction.user.username}'s account?`
          }
          confirmLabel={
            confirmAction.type === 'activate' ? 'Activate' :
            confirmAction.type === 'deactivate' ? 'Deactivate' :
            'Unlock'
          }
          confirmColor={
            confirmAction.type === 'activate' ? '#059669' :
            confirmAction.type === 'deactivate' ? '#dc2626' :
            '#16a34a'
          }
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}