'use client';

import { useEffect, useState, useCallback } from 'react';
import { getPermissions, getPermissionModules, createPermission, updatePermission, activatePermission, deactivatePermission } from '@/services/security.service';
import type { PermissionRecord, CreatePermissionPayload } from '@/types/security';
import { Key, KeyRound, FolderLock, Plus, X, Pencil, Lock, Unlock, Loader2, CheckCircle, XCircle, Search, Filter, RefreshCw, AlertTriangle } from 'lucide-react';
import ConfirmActionModal from '../users/ConfirmActionModal';

export default function PermissionsTab() {
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [modules, setModules] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingPermission, setEditingPermission] = useState<PermissionRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [moduleName, setModuleName] = useState('');
  const [description, setDescription] = useState('');

  // Confirm
  const [confirmAction, setConfirmAction] = useState<{ type: 'activate' | 'deactivate'; permission: PermissionRecord } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadPermissions = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getPermissions(search || undefined, moduleFilter || undefined, statusFilter || undefined);
      setPermissions(data);
    } catch (error) {
      console.error('Failed to load permissions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [search, moduleFilter, statusFilter]);

  const loadModules = useCallback(async () => {
    try {
      const data = await getPermissionModules();
      setModules(data);
    } catch (error) {
      console.error('Failed to load modules:', error);
    }
  }, []);

  useEffect(() => { loadModules(); }, [loadModules]);
  useEffect(() => { loadPermissions(); }, [loadPermissions]);

  const openCreateModal = () => { setEditingPermission(null); setName(''); setCode(''); setModuleName(''); setDescription(''); setFormError(null); setShowModal(true); };
  const openEditModal = (p: PermissionRecord) => { setEditingPermission(p); setName(p.name); setCode(p.code); setModuleName(p.module_name); setDescription(p.description || ''); setFormError(null); setShowModal(true); };
  const closeModal = () => { setShowModal(false); setEditingPermission(null); setFormError(null); };

  const handleSave = async () => {
    if (!name.trim() || !code.trim() || !moduleName.trim()) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      if (editingPermission) {
        await updatePermission(editingPermission.id, { name, code, module_name: moduleName, description });
      } else {
        await createPermission({ name, code, module_name: moduleName, description });
      }
      await loadPermissions();
      await loadModules();
      closeModal();
    } catch (error: any) {
      setFormError(error?.response?.data?.message || 'Failed to save permission');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, permission } = confirmAction;
    setActionLoading(permission.id);
    try {
      if (type === 'activate') await activatePermission(permission.id);
      else await deactivatePermission(permission.id);
      await loadPermissions();
    } catch (error: any) {
      console.error(`Failed to ${type} permission:`, error);
    } finally {
      setActionLoading(null);
      setConfirmAction(null);
    }
  };

  const activeCount = permissions.filter((p) => p.is_active).length;
  const inactiveCount = permissions.filter((p) => !p.is_active).length;
  const uniqueModules = [...new Set(permissions.map((p) => p.module_name))];

  const cardStyle = { display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const iconBoxStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 };
  const actionButtonStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer', transition: 'all 0.2s ease' };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Permissions Management</h1>
          <p style={{ fontSize: '14px', color: '#475569', margin: '4px 0 0 0' }}>View and manage system permissions across modules.</p>
        </div>
        <button onClick={openCreateModal} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}><Plus size={16} />New Permission</button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}><Key size={22} style={{ color: '#2563eb' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Total</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{permissions.length}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}><CheckCircle size={22} style={{ color: '#16a34a' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Active</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{activeCount}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}><XCircle size={22} style={{ color: '#dc2626' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Inactive</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{inactiveCount}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}><FolderLock size={22} style={{ color: '#d97706' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Modules</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{uniqueModules.length}</h2></div></div>
      </div>

      {/* Filters */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Filter size={16} style={{ color: '#0f172a' }} /><h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Search & Filter</h3></div>
          <button onClick={() => { setSearch(''); setModuleFilter(''); setStatusFilter(''); }} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: '12px', fontWeight: '600', color: '#64748b', cursor: 'pointer' }}><RefreshCw size={12} />Reset</button>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
            <input type="text" placeholder="Search permissions..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadPermissions()} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
          </div>
          <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '150px', cursor: 'pointer' }}>
            <option value="">All Modules</option>
            {modules.map((m) => (<option key={m} value={m}>{m}</option>))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '140px', cursor: 'pointer' }}>
            <option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
          <button onClick={() => loadPermissions()} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Search</button>
        </div>
      </div>

      {/* Table */}
      <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ backgroundColor: '#0f172a' }}>
              {['Module', 'Name', 'Code', 'Description', 'Status', 'Actions'].map((h) => (
                <th key={h} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ffffff' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>Loading...</td></tr>
              ) : permissions.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>No permissions found</td></tr>
              ) : (
                permissions.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                    <td style={{ padding: '14px 20px' }}><span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#0c4a6e', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{p.module_name}</span></td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{p.name}</td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>{p.code}</td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#64748b', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.description || '-'}</td>
                    <td style={{ padding: '14px 20px' }}><span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: p.is_active ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{p.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button onClick={() => openEditModal(p)} title="Edit" style={actionButtonStyle}><Pencil size={15} color="#2563eb" /></button>
                        <button onClick={() => setConfirmAction({ type: p.is_active ? 'deactivate' : 'activate', permission: p })} disabled={actionLoading === p.id} title={p.is_active ? 'Deactivate' : 'Activate'} style={{ ...actionButtonStyle, opacity: actionLoading === p.id ? 0.6 : 1 }}>
                          {actionLoading === p.id ? <Loader2 size={15} color="#6b7280" style={{ animation: 'spin 1s linear infinite' }} /> : p.is_active ? <Lock size={15} color="#dc2626" /> : <Unlock size={15} color="#16a34a" />}
                        </button>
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
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}><KeyRound size={20} color="#2563eb" />{editingPermission ? 'Edit Permission' : 'Create New Permission'}</h3>
              <button onClick={closeModal} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}><X size={16} style={{ color: '#64748b' }} /></button>
            </div>

            <div style={{ padding: '20px' }}>
              {formError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '16px' }}>
                  <AlertTriangle size={14} color="#dc2626" /><span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>{formError}</span>
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Name</label>
                <input type="text" placeholder="Enter permission name" value={name} onChange={(e) => { setName(e.target.value); setFormError(null); }} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Code</label>
                <input type="text" placeholder="Enter permission code (e.g., VIEW_USERS)" value={code} onChange={(e) => { setCode(e.target.value); setFormError(null); }} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Module</label>
                <input type="text" placeholder="Enter module name (e.g., USERS)" value={moduleName} onChange={(e) => { setModuleName(e.target.value); setFormError(null); }} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>Description</label>
                <textarea placeholder="Enter description" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={closeModal} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleSave} disabled={isSubmitting || !name.trim() || !code.trim() || !moduleName.trim()} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: isSubmitting || !name.trim() || !code.trim() || !moduleName.trim() ? '#94a3b8' : '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isSubmitting || !name.trim() || !code.trim() || !moduleName.trim() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isSubmitting ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Saving...</> : editingPermission ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <ConfirmActionModal open={true} onClose={() => setConfirmAction(null)} onConfirm={handleConfirmAction}
          title={confirmAction.type === 'activate' ? 'Activate Permission' : 'Deactivate Permission'}
          message={confirmAction.type === 'activate' ? `Activate "${confirmAction.permission.name}"?` : `Deactivate "${confirmAction.permission.name}"? Roles with this permission will lose access.`}
          confirmLabel={confirmAction.type === 'activate' ? 'Activate' : 'Deactivate'}
          confirmColor={confirmAction.type === 'activate' ? '#059669' : '#dc2626'}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}