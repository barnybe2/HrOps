'use client';

import { useEffect, useState, useCallback } from 'react';
import { getRoles, createRole, updateRole, deleteRole, activateRole, deactivateRole } from '@/services/security.service';
import type { RoleRecord, CreateRolePayload } from '@/types/security';
import { Shield, ShieldCheck, ShieldX, Plus, X, Lock, Unlock, Loader2, Pencil, Trash2, Search, Filter, RefreshCw, Users, AlertTriangle } from 'lucide-react';
import ConfirmActionModal from '../users/ConfirmActionModal';

export default function RolesTab() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');

  // Confirm modals
  const [confirmAction, setConfirmAction] = useState<{ type: 'delete' | 'activate' | 'deactivate'; role: RoleRecord } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getRoles(search || undefined, statusFilter || undefined);
      setRoles(data);
    } catch (error) {
      console.error('Failed to load roles:', error);
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  const openCreateModal = () => { setEditingRole(null); setName(''); setCode(''); setDescription(''); setFormError(null); setShowModal(true); };
  const openEditModal = (role: RoleRecord) => { setEditingRole(role); setName(role.name); setCode(role.code); setDescription(role.description || ''); setFormError(null); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditingRole(null); setFormError(null); };

  const handleSaveRole = async () => {
    if (!name.trim() || !code.trim()) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      if (editingRole) {
        await updateRole(editingRole.id, { name, code, description });
      } else {
        await createRole({ name, code, description });
      }
      await loadRoles();
      closeModal();
    } catch (error: any) {
      setFormError(error?.response?.data?.message || 'Failed to save role');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, role } = confirmAction;
    setActionLoading(role.id);
    try {
      if (type === 'delete') await deleteRole(role.id);
      else if (type === 'activate') await activateRole(role.id);
      else if (type === 'deactivate') await deactivateRole(role.id);
      await loadRoles();
    } catch (error: any) {
      console.error(`Failed to ${type} role:`, error);
      alert(error?.response?.data?.message || `Failed to ${type} role`);
    } finally {
      setActionLoading(null);
      setConfirmAction(null);
    }
  };

  const activeCount = roles.filter((r) => r.is_active).length;
  const inactiveCount = roles.filter((r) => !r.is_active).length;

  const cardStyle = { display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const iconBoxStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 };
  const actionButtonStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer', transition: 'all 0.2s ease' };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: 0 }}>Roles Management</h1>
          <p style={{ fontSize: '14px', color: '#475569', fontWeight: '500', margin: '4px 0 0 0' }}>Manage system roles, their status and user assignments.</p>
        </div>
        <button onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}>
          <Plus size={16} />New Role
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}><Shield size={22} style={{ color: '#2563eb' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Total Roles</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{roles.length}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}><ShieldCheck size={22} style={{ color: '#16a34a' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Active</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{activeCount}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}><ShieldX size={22} style={{ color: '#dc2626' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Inactive</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{inactiveCount}</h2></div></div>
      </div>

      {/* Filters */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Filter size={16} style={{ color: '#0f172a' }} /><h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Search & Filter</h3></div>
          <button onClick={() => { setSearch(''); setStatusFilter(''); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: '12px', fontWeight: '600', color: '#64748b', cursor: 'pointer' }}><RefreshCw size={12} />Reset</button>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
            <input type="text" placeholder="Search roles..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadRoles()} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '140px', cursor: 'pointer' }}>
            <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
          <button onClick={() => loadRoles()} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Search</button>
        </div>
      </div>

      {/* Table */}
      <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Role', 'Code', 'Description', 'Users', 'Type', 'Status', 'Actions'].map((h) => (
                  <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ffffff' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>Loading...</td></tr>
              ) : roles.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>No roles found</td></tr>
              ) : (
                roles.map((role) => (
                  <tr key={role.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{role.name}</td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{role.code}</td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#64748b', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{role.description || '-'}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Users size={14} color="#64748b" />
                        <span style={{ fontSize: '13px', fontWeight: '700', color: role.user_count > 0 ? '#0f172a' : '#94a3b8' }}>{role.user_count}</span>
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      {role.is_system_role ? (
                        <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#0c4a6e', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>System</span>
                      ) : (
                        <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#f1f5f9', fontSize: '11px', fontWeight: '700', color: '#475569' }}>Custom</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: role.is_active ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>
                        {role.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {!role.is_system_role && (
                          <>
                            <button onClick={() => openEditModal(role)} title="Edit Role" style={actionButtonStyle}><Pencil size={15} color="#2563eb" /></button>
                            <button onClick={() => setConfirmAction({ type: role.is_active ? 'deactivate' : 'activate', role })} disabled={actionLoading === role.id} title={role.is_active ? 'Deactivate' : 'Activate'} style={{ ...actionButtonStyle, opacity: actionLoading === role.id ? 0.6 : 1 }}>
                              {actionLoading === role.id ? <Loader2 size={15} color="#6b7280" style={{ animation: 'spin 1s linear infinite' }} /> : role.is_active ? <Lock size={15} color="#dc2626" /> : <Unlock size={15} color="#16a34a" />}
                            </button>
                            <button onClick={() => setConfirmAction({ type: 'delete', role })} title="Delete Role" style={actionButtonStyle}><Trash2 size={15} color="#dc2626" /></button>
                          </>
                        )}
                        {role.is_system_role && (
                          <span style={{ fontSize: '11px', fontWeight: '500', color: '#94a3b8' }}>Protected</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={closeModal}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '500px', boxShadow: '0 20px 40px rgba(0,0,0,0.15)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><Shield size={20} color="#2563eb" />{editingRole ? 'Edit Role' : 'Create New Role'}</h3>
              <button onClick={closeModal} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
            </div>

            <div style={{ padding: '20px' }}>
              {formError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '16px' }}>
                  <AlertTriangle size={14} color="#dc2626" /><span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>{formError}</span>
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Role Name</label>
                <input type="text" placeholder="Enter role name" value={name} onChange={(e) => { setName(e.target.value); setFormError(null); }} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Role Code</label>
                <input type="text" placeholder="Enter role code (e.g., HR_MANAGER)" value={code} onChange={(e) => { setCode(e.target.value); setFormError(null); }} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Description</label>
                <textarea placeholder="Enter role description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={closeModal} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleSaveRole} disabled={isSubmitting || !name.trim() || !code.trim()} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: isSubmitting || !name.trim() || !code.trim() ? '#94a3b8' : '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isSubmitting || !name.trim() || !code.trim() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isSubmitting ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Saving...</> : editingRole ? 'Update Role' : 'Create Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Action Modal */}
      {confirmAction && (
        <ConfirmActionModal
          open={true}
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={confirmAction.type === 'delete' ? 'Delete Role' : confirmAction.type === 'activate' ? 'Activate Role' : 'Deactivate Role'}
          message={
            confirmAction.type === 'delete'
              ? `Are you sure you want to delete "${confirmAction.role.name}"? This action cannot be undone.${confirmAction.role.user_count > 0 ? ` Warning: ${confirmAction.role.user_count} user(s) are assigned to this role.` : ''}`
              : confirmAction.type === 'deactivate'
                ? `Are you sure you want to deactivate "${confirmAction.role.name}"?${confirmAction.role.user_count > 0 ? ` ${confirmAction.role.user_count} user(s) are assigned to this role.` : ''}`
                : `Are you sure you want to activate "${confirmAction.role.name}"?`
          }
          confirmLabel={confirmAction.type === 'delete' ? 'Delete' : confirmAction.type === 'activate' ? 'Activate' : 'Deactivate'}
          confirmColor={confirmAction.type === 'activate' ? '#059669' : '#dc2626'}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}