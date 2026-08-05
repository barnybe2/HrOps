'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Shield,
  Check,
  Loader2,
  Building2,
  Briefcase,
} from 'lucide-react';
import {
  assignRoleToRequest,
  getAvailableRoles,
} from '@/services/role-assignment.service';

interface RoleAssignmentModalProps {
  open: boolean;
  request: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RoleAssignmentModal({
  open,
  request,
  onClose,
  onSuccess,
}: RoleAssignmentModalProps) {
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRoles, setIsLoadingRoles] = useState(false);

  useEffect(() => {
    if (open) {
      loadRoles();
      setSelectedRoleId('');
    }
  }, [open]);

  const loadRoles = async () => {
    setIsLoadingRoles(true);
    try {
      const data = await getAvailableRoles();
      setRoles(data || []);
    } catch (error) {
      console.error('Failed to load roles:', error);
    } finally {
      setIsLoadingRoles(false);
    }
  };

  const handleAssign = async () => {
    if (!request || !selectedRoleId) return;

    setIsSubmitting(true);
    try {
      await assignRoleToRequest(request.id, selectedRoleId);
      onSuccess();
    } catch (error) {
      console.error('Failed to assign role:', error);
      alert('Failed to assign role. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open || !request) return null;

  const employee = request.employees;
  const user = request.users_role_assignment_requests_user_idTousers;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        width: '500px',
        maxWidth: '90%',
        maxHeight: '90vh',
        overflow: 'hidden',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '20px',
          borderBottom: '1px solid #e2e8f0',
        }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '800',
            color: '#0a0f1a',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <Shield size={20} color="#2563eb" />
            Assign System Role
          </h3>
          <button
            onClick={onClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px' }}>
          {/* Employee Info Card */}
          <div style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                fontWeight: '700',
                color: '#2563eb',
              }}>
                {employee?.first_name?.[0]}{employee?.last_name?.[0]}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
                  {employee?.full_name || `${employee?.first_name} ${employee?.last_name}`}
                </p>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                  {employee?.email || 'No email'}
                </p>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              paddingTop: '16px',
              borderTop: '1px solid #e2e8f0',
            }}>
              <div>
                <p style={{
                  fontSize: '10px',
                  fontWeight: '700',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  margin: '0 0 4px 0',
                }}>
                  Employee Code
                </p>
                <p style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#1f2937',
                  margin: 0,
                  fontFamily: 'monospace',
                }}>
                  {employee?.employee_code || '-'}
                </p>
              </div>
              <div>
                <p style={{
                  fontSize: '10px',
                  fontWeight: '700',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  margin: '0 0 4px 0',
                }}>
                  Username
                </p>
                <p style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#1f2937',
                  margin: 0,
                }}>
                  {user?.username || '-'}
                </p>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <Building2 size={10} color="#64748b" />
                  <p style={{
                    fontSize: '10px',
                    fontWeight: '700',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    margin: 0,
                  }}>
                    Function
                  </p>
                </div>
                <p style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#1f2937',
                  margin: 0,
                }}>
                  {employee?.organization_nodes?.name || '-'}
                </p>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <Briefcase size={10} color="#64748b" />
                  <p style={{
                    fontSize: '10px',
                    fontWeight: '700',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    margin: 0,
                  }}>
                    Position
                  </p>
                </div>
                <p style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#1f2937',
                  margin: 0,
                }}>
                  {employee?.positions?.title || '-'}
                </p>
              </div>
            </div>
          </div>

          {/* Role Selection */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: '700',
              color: '#1e293b',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
              marginBottom: '8px',
            }}>
              Select Role *
            </label>
            {isLoadingRoles ? (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                color: '#64748b',
              }}>
                <Loader2 size={20} className="animate-spin" />
              </div>
            ) : (
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                style={{
                  width: '100%',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  padding: '12px',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#000000',
                  outline: 'none',
                  backgroundColor: '#ffffff',
                }}
              >
                <option value="">Select a role to assign</option>
                {roles.map((r: any) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Request Info */}
          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '8px',
          }}>
            <p style={{ fontSize: '11px', color: '#92400e', margin: 0 }}>
              <strong>Request Date:</strong> {new Date(request.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '12px',
          padding: '20px',
          borderTop: '1px solid #e2e8f0',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              color: '#1e293b',
              fontSize: '13px',
              fontWeight: '700',
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>

          <button
            onClick={handleAssign}
            disabled={isSubmitting || !selectedRoleId}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: isSubmitting || !selectedRoleId ? '#94a3b8' : '#0a0f1a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isSubmitting || !selectedRoleId ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSubmitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}
            Assign Role
          </button>
        </div>
      </div>
    </div>
  );
}