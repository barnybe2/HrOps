'use client';

import { useEffect, useState } from 'react';
import RoleGuard from '@/components/auth/RoleGuard';
import PermissionGuard from '@/components/auth/PermissionGuard';
import {
  getPendingAssignments,
  assignRoleToRequest,
} from '@/services/role-assignment.service';
import { getRoles } from '@/services/security.service';
import {
  UserCog,
  CheckCircle,
  Clock,
  X,
  Loader2,
  Shield,
} from 'lucide-react';

export default function RoleAssignmentsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [reqData, roleData] = await Promise.all([
        getPendingAssignments(),
        getRoles(),
      ]);
      setRequests(reqData);
      setRoles(roleData.filter((r: any) => r.is_active));
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignRole = async () => {
    if (!selectedRequest || !selectedRoleId) return;

    setIsSubmitting(true);
    try {
      await assignRoleToRequest(selectedRequest.id, selectedRoleId);
      await loadData();
      setShowModal(false);
      setSelectedRequest(null);
      setSelectedRoleId('');
    } catch (error: any) {
      console.error('Failed to assign role:', error);
      alert(error?.response?.data?.message || 'Failed to assign role.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const iconBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    flexShrink: 0,
  };

  const actionButtonStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '8px 16px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: '700',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  return (
    <RoleGuard allowedRoles={['SUPER_ADMIN']}>
      <PermissionGuard permission="ASSIGN_ROLE">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Header */}
          <div>
            <h1 style={{
              fontSize: '32px',
              fontWeight: '900',
              color: '#0a0f1a',
              margin: 0,
              marginBottom: '8px',
            }}>
              Role Assignments
            </h1>
            <p style={{
              fontSize: '15px',
              color: '#334155',
              fontWeight: '500',
              margin: 0,
            }}>
              Assign roles to newly created employee accounts
            </p>
          </div>

          {/* Summary Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
          }}>
            <div style={cardStyle}>
              <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
                <Clock size={22} style={{ color: '#d97706' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b', textTransform: 'uppercase', margin: 0 }}>
                  Pending Assignments
                </p>
                <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0a0f1a', margin: '6px 0 0 0' }}>
                  {requests.length}
                </h2>
              </div>
            </div>

            <div style={cardStyle}>
              <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
                <CheckCircle size={22} style={{ color: '#16a34a' }} />
              </div>
              <div>
                <p style={{ fontSize: '12px', fontWeight: '700', color: '#1e293b', textTransform: 'uppercase', margin: 0 }}>
                  Available Roles
                </p>
                <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0a0f1a', margin: '6px 0 0 0' }}>
                  {roles.length}
                </h2>
              </div>
            </div>
          </div>

          {/* Table */}
          <div style={{
            position: 'relative',
            overflow: 'hidden',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0f172a' }}>
                    {['Employee', 'Department', 'Position', 'Username', 'Requested', 'Actions'].map((h) => (
                      <th key={h} style={{
                        padding: '14px 20px',
                        textAlign: 'left',
                        fontSize: '11px',
                        fontWeight: '700',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                        color: '#ffffff',
                      }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{
                        padding: '48px 20px',
                        textAlign: 'center',
                        fontSize: '14px',
                        fontWeight: '500',
                        color: '#64748b',
                      }}>
                        No pending role assignments
                      </td>
                    </tr>
                  ) : (
                    requests.map((req) => (
                      <tr
                        key={req.id}
                        style={{
                          borderBottom: '1px solid #e2e8f0',
                          transition: 'background-color 0.2s ease',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#dbeafe'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              backgroundColor: '#fef3c7',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '13px',
                              fontWeight: '700',
                              color: '#d97706',
                            }}>
                              {req.employees?.first_name?.[0]}{req.employees?.last_name?.[0]}
                            </div>
                            <div>
                              <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                                {req.employees?.first_name} {req.employees?.last_name}
                              </p>
                              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                                {req.employees?.employee_code}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                          {req.employees?.organization_nodes?.name || '-'}
                        </td>

                        <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                          {req.employees?.positions?.title || '-'}
                        </td>

                        <td style={{ padding: '14px 20px' }}>
                          <span style={{
                            display: 'inline-flex',
                            borderRadius: '6px',
                            backgroundColor: '#f1f5f9',
                            padding: '4px 8px',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#475569',
                            fontFamily: 'monospace',
                          }}>
                            {req.users_role_assignment_requests_user_idTousers?.username || '-'}
                          </span>
                        </td>

                        <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                          {new Date(req.created_at).toLocaleDateString()}
                        </td>

                        <td style={{ padding: '14px 20px' }}>
                          <button
                            onClick={() => {
                              setSelectedRequest(req);
                              setSelectedRoleId('');
                              setShowModal(true);
                            }}
                            style={{
                              ...actionButtonStyle,
                              backgroundColor: '#0f172a',
                              color: '#ffffff',
                            }}
                          >
                            <Shield size={14} />
                            Assign Role
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assign Role Modal */}
          {showModal && selectedRequest && (
            <div style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.4)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 1000,
            }}>
              <div style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                width: '450px',
                maxWidth: '90%',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              }}>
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
                    Assign Role
                  </h3>
                  <button
                    onClick={() => setShowModal(false)}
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

                <div style={{ padding: '20px' }}>
                  {/* Employee Info */}
                  <div style={{
                    padding: '16px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '20px',
                  }}>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                      {selectedRequest.employees?.first_name} {selectedRequest.employees?.last_name}
                    </p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                      {selectedRequest.employees?.positions?.title || 'No position'} • {selectedRequest.employees?.organization_nodes?.name || 'No department'}
                    </p>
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
                    <select
                      value={selectedRoleId}
                      onChange={(e) => setSelectedRoleId(e.target.value)}
                      style={{
                        width: '100%',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '13px',
                        fontWeight: '500',
                        color: '#000000',
                        outline: 'none',
                        backgroundColor: '#ffffff',
                        boxSizing: 'border-box',
                      }}
                    >
                      <option value="">Choose a role</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  padding: '20px',
                  borderTop: '1px solid #e2e8f0',
                }}>
                  <button
                    onClick={() => setShowModal(false)}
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
                    onClick={handleAssignRole}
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
                    {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                    Assign Role
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </PermissionGuard>
    </RoleGuard>
  );
}