'use client';

import { useEffect, useState, useCallback } from 'react';
import { getRoles, getPermissions, getRolePermissions, updateRolePermissions } from '@/services/security.service';
import type { RoleRecord, PermissionRecord } from '@/types/security';
import { Shield, Key, CheckSquare, Save, Search, Loader2, CheckCircle, AlertTriangle, RotateCcw } from 'lucide-react';

export default function AssignPermissionsTab() {
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [roleId, setRoleId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [originalPermissions, setOriginalPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permissionSearch, setPermissionSearch] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesData, permissionsData] = await Promise.all([getRoles(), getPermissions()]);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleRoleChange = async (id: string) => {
    setRoleId(id);
    setSuccessMessage(null);
    setErrorMessage(null);
    if (!id) { setSelectedPermissions([]); setOriginalPermissions([]); return; }
    try {
      const data = await getRolePermissions(id);
      const permIds = data.permissions.map((p: any) => p.id);
      setSelectedPermissions(permIds);
      setOriginalPermissions(permIds);
    } catch (error) {
      console.error('Failed to load role permissions:', error);
    }
  };

  const togglePermission = (permissionId: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permissionId) ? prev.filter((id) => id !== permissionId) : [...prev, permissionId]
    );
    setSuccessMessage(null);
  };

  const handleSelectAll = (modulePermissions: PermissionRecord[]) => {
    const moduleIds = modulePermissions.map((p) => p.id);
    const allSelected = moduleIds.every((id) => selectedPermissions.includes(id));
    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((id) => !moduleIds.includes(id)));
    } else {
      setSelectedPermissions((prev) => [...new Set([...prev, ...moduleIds])]);
    }
    setSuccessMessage(null);
  };

  const handleSelectAllGlobal = () => {
    if (selectedPermissions.length === permissions.length) {
      setSelectedPermissions([]);
    } else {
      setSelectedPermissions(permissions.map((p) => p.id));
    }
    setSuccessMessage(null);
  };

  const handleReset = () => {
    setSelectedPermissions([...originalPermissions]);
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  const handleSave = async () => {
    if (!roleId) return;
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const result = await updateRolePermissions(roleId, selectedPermissions);
      setOriginalPermissions([...selectedPermissions]);
      setSuccessMessage(result.message || 'Permissions updated successfully');
    } catch (error: any) {
      setErrorMessage(error?.response?.data?.message || 'Failed to update permissions');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = JSON.stringify([...selectedPermissions].sort()) !== JSON.stringify([...originalPermissions].sort());

  // Filter and group permissions
  const filteredPermissions = permissions.filter((p) => {
    if (!permissionSearch) return true;
    const q = permissionSearch.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.module_name.toLowerCase().includes(q);
  });

  const groupedPermissions = filteredPermissions.reduce((acc: Record<string, PermissionRecord[]>, p) => {
    const module = p.module_name || 'Other';
    if (!acc[module]) acc[module] = [];
    acc[module].push(p);
    return acc;
  }, {});

  const selectedRoleName = roles.find((r) => r.id === roleId)?.name || 'None';

  const cardStyle = { display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const iconBoxStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', margin: 0 }}>Assign Permissions</h1>
        <p style={{ fontSize: '14px', color: '#475569', margin: '4px 0 0 0' }}>Assign permissions to roles and manage access control.</p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}><Shield size={22} style={{ color: '#2563eb' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Selected Role</p><h2 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: '6px 0 0 0' }}>{selectedRoleName}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}><CheckSquare size={22} style={{ color: '#16a34a' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Assigned</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{selectedPermissions.length}</h2></div></div>
        <div style={cardStyle}><div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}><Key size={22} style={{ color: '#d97706' }} /></div><div><p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>Total Available</p><h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>{permissions.length}</h2></div></div>
      </div>

      {/* Role Selection + Actions */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Shield size={16} style={{ color: '#0f172a' }} />
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Select Role</h3>
        </div>

        {/* Messages */}
        {successMessage && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', marginBottom: '16px' }}>
            <CheckCircle size={14} color="#16a34a" /><span style={{ fontSize: '12px', fontWeight: '600', color: '#166534' }}>{successMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '16px' }}>
            <AlertTriangle size={14} color="#dc2626" /><span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>{errorMessage}</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <select value={roleId} onChange={(e) => handleRoleChange(e.target.value)} style={{ flex: 1, border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <option value="">Select a role...</option>
            {roles.map((role) => (<option key={role.id} value={role.id}>{role.name} ({role.user_count} users)</option>))}
          </select>

          {roleId && hasChanges && (
            <button onClick={handleReset} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: '13px', fontWeight: '700', color: '#64748b', cursor: 'pointer' }}>
              <RotateCcw size={14} />Reset
            </button>
          )}

          <button onClick={handleSave} disabled={!roleId || saving || !hasChanges} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: !roleId || saving || !hasChanges ? '#94a3b8' : '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: !roleId || saving || !hasChanges ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}>
            {saving ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Saving...</> : <><Save size={14} />Save Changes</>}
          </button>
        </div>
      </div>

      {/* Permissions Assignment */}
      {roleId && (
        <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '20px' }}>
            {/* Search + Select All */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
                <input type="text" placeholder="Search permissions..." value={permissionSearch} onChange={(e) => setPermissionSearch(e.target.value)} style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }} />
              </div>
              <button onClick={handleSelectAllGlobal} style={{ padding: '10px 16px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: selectedPermissions.length === permissions.length ? '#dbeafe' : '#ffffff', fontSize: '12px', fontWeight: '700', color: '#0f172a', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {selectedPermissions.length === permissions.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            {/* Unsaved Changes Banner */}
            {hasChanges && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#fffbeb', borderRadius: '8px', border: '1px solid #fde68a', marginBottom: '16px' }}>
                <AlertTriangle size={14} color="#d97706" />
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#92400e' }}>You have unsaved changes. Click "Save Changes" to apply.</span>
              </div>
            )}

            {/* Grouped Permissions */}
            {Object.keys(groupedPermissions).length === 0 ? (
              <p style={{ textAlign: 'center', padding: '48px 20px', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>No permissions found</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {Object.entries(groupedPermissions).map(([module, perms]) => {
                  const moduleIds = perms.map((p) => p.id);
                  const allSelected = moduleIds.every((id) => selectedPermissions.includes(id));
                  const someSelected = moduleIds.some((id) => selectedPermissions.includes(id));

                  return (
                    <div key={module}>
                      {/* Module Header */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#0c4a6e', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>
                          {module} ({perms.length})
                        </span>
                        <button onClick={() => handleSelectAll(perms)} style={{ padding: '4px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: allSelected ? '#dbeafe' : '#ffffff', fontSize: '11px', fontWeight: '600', color: '#475569', cursor: 'pointer' }}>
                          {allSelected ? 'Deselect All' : someSelected ? 'Select Remaining' : 'Select All'}
                        </button>
                      </div>

                      {/* Permission Cards */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '10px' }}>
                        {perms.map((permission) => {
                          const isSelected = selectedPermissions.includes(permission.id);
                          return (
                            <div key={permission.id} onClick={() => togglePermission(permission.id)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '8px', border: `2px solid ${isSelected ? '#2563eb' : '#e2e8f0'}`, backgroundColor: isSelected ? '#eff6ff' : '#ffffff', cursor: 'pointer', transition: 'all 0.2s ease', opacity: permission.is_active ? 1 : 0.5 }}
                              onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.borderColor = '#94a3b8'; }}
                              onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.borderColor = '#e2e8f0'; }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '4px', border: `2px solid ${isSelected ? '#2563eb' : '#d1d5db'}`, backgroundColor: isSelected ? '#2563eb' : '#ffffff', flexShrink: 0 }}>
                                {isSelected && (<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>)}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', marginBottom: '2px' }}>{permission.name}</div>
                                <div style={{ fontSize: '11px', fontWeight: '500', color: '#64748b' }}>{permission.code}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!roleId && (
        <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', padding: '48px 20px', textAlign: 'center' }}>
          <Shield size={48} style={{ color: '#94a3b8', margin: '0 auto 16px', display: 'block' }} />
          <p style={{ fontSize: '14px', fontWeight: '500', color: '#64748b', margin: 0 }}>Select a role to assign permissions</p>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}