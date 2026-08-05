'use client';

import { useState } from 'react';
import { assignRole } from '@/services/user.service';
import type { RoleOption } from '@/types/user';
import { Shield, X, Loader2, AlertTriangle } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  currentRoleName?: string;
  currentRoleId?: string;
  roles: RoleOption[];
  onSuccess: () => void;
}

export default function AssignRoleModal({ open, onClose, userId, currentRoleName, currentRoleId, roles, onSuccess }: Props) {
  const [roleId, setRoleId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!roleId) return;
    if (roleId === currentRoleId) {
      setError('User already has this role assigned');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await assignRole(userId, roleId);
      setRoleId('');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to assign role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setRoleId('');
    setError(null);
    onClose();
  };

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }} onClick={handleClose}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '450px', boxShadow: '0 20px 40px rgba(0,0,0,0.15)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={20} color="#2563eb" />
            Assign Role
          </h3>
          <button onClick={handleClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px' }}>
          {/* Current Role */}
          {currentRoleName && (
            <div style={{ padding: '12px', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd', marginBottom: '16px' }}>
              <p style={{ fontSize: '11px', fontWeight: '700', color: '#0284c7', textTransform: 'uppercase', margin: '0 0 4px 0' }}>Current Role</p>
              <p style={{ fontSize: '14px', fontWeight: '700', color: '#0369a1', margin: 0 }}>{currentRoleName}</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', marginBottom: '16px' }}>
              <AlertTriangle size={14} color="#dc2626" />
              <span style={{ fontSize: '12px', fontWeight: '600', color: '#991b1b' }}>{error}</span>
            </div>
          )}

          {/* Select */}
          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '8px' }}>
            New Role
          </label>
          <select
            value={roleId}
            onChange={(e) => { setRoleId(e.target.value); setError(null); }}
            style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }}
          >
            <option value="">Select Role</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name} {role.id === currentRoleId ? '(Current)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
          <button onClick={handleClose} style={{ padding: '10px 20px', border: '1px solid #d1d5db', borderRadius: '8px', backgroundColor: '#ffffff', fontSize: '13px', fontWeight: '600', color: '#374151', cursor: 'pointer' }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={isLoading || !roleId} style={{ padding: '10px 20px', borderRadius: '8px', backgroundColor: isLoading || !roleId ? '#94a3b8' : '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isLoading || !roleId ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
            {isLoading ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />Assigning...</> : 'Assign Role'}
          </button>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}