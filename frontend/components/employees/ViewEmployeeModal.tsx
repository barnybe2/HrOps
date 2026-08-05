'use client';

import { useEffect, useState } from 'react';
import { getEmployee } from '@/services/employee.service';
import {
  X,
  User,
  Mail,
  Calendar,
  Shield,
  AlertCircle,
  Pencil,
  Network,
  Briefcase,
  ChevronRight,
  Loader2,
} from 'lucide-react';

interface ViewEmployeeModalProps {
  open: boolean;
  employee: any;
  onClose: () => void;
  onEdit: (employee: any) => void;
}

export default function ViewEmployeeModal({
  open,
  employee,
  onClose,
  onEdit,
}: ViewEmployeeModalProps) {
  const [fullEmployee, setFullEmployee] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && employee?.id) {
      loadFullEmployee(employee.id);
    } else {
      setFullEmployee(null);
    }
  }, [open, employee?.id]);

  const loadFullEmployee = async (id: string) => {
    setIsLoading(true);
    try {
      const data = await getEmployee(id);
      setFullEmployee(data);
    } catch (error) {
      console.error('Failed to load employee details:', error);
      setFullEmployee(employee);
    } finally {
      setIsLoading(false);
    }
  };

  if (!open || !employee) return null;

  const emp = fullEmployee || employee;

  const formatDate = (date: string | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const primaryOrgRole = emp.organization_node_roles?.find(
    (r: any) => r.is_primary && r.is_active,
  );

  const organizationPath = emp.organization_path || [];
  const supervisorInfo = emp.supervisor_info || null;

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: '700',
    color: '#0f172a',
    margin: '0 0 12px 0',
    paddingBottom: '8px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  };

  const fieldLabelStyle: React.CSSProperties = {
    fontSize: '11px',
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    margin: '0 0 4px 0',
  };

  const fieldValueStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: '600',
    color: '#1f2937',
    margin: 0,
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '750px',
          maxWidth: '90%',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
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
              }}
            >
              {emp.first_name?.[0]}
              {emp.last_name?.[0]}
            </div>
            <div>
              <h3
                style={{
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#0a0f1a',
                  margin: 0,
                }}
              >
                {emp.full_name || `${emp.first_name} ${emp.last_name}`}
              </h3>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '4px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    borderRadius: '6px',
                    backgroundColor: '#f1f5f9',
                    padding: '2px 8px',
                    fontSize: '11px',
                    fontWeight: '600',
                    color: '#475569',
                    fontFamily: 'monospace',
                  }}
                >
                  {emp.employee_code}
                </span>
                {emp.is_active ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: '9999px',
                      backgroundColor: '#059669',
                      padding: '2px 8px',
                      fontSize: '10px',
                      fontWeight: '700',
                      color: '#ffffff',
                    }}
                  >
                    Active
                  </span>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: '9999px',
                      backgroundColor: '#dc2626',
                      padding: '2px 8px',
                      fontSize: '10px',
                      fontWeight: '700',
                      color: '#ffffff',
                    }}
                  >
                    Inactive
                  </span>
                )}
              </div>
            </div>
          </div>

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
        <div
          style={{
            padding: '20px',
            overflowY: 'auto',
            maxHeight: 'calc(90vh - 180px)',
          }}
        >
          {isLoading && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '20px',
                color: '#64748b',
                fontSize: '13px',
              }}
            >
              <Loader2 size={16} className="animate-spin" />
              Loading full details...
            </div>
          )}

          {/* Personal Information */}
          <div style={sectionTitleStyle}>
            <User size={16} color="#2563eb" />
            Personal Information
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div>
              <p style={fieldLabelStyle}>First Name</p>
              <p style={fieldValueStyle}>{emp.first_name || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Middle Name</p>
              <p style={fieldValueStyle}>{emp.middle_name || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Last Name</p>
              <p style={fieldValueStyle}>{emp.last_name || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Gender</p>
              <p style={fieldValueStyle}>{emp.gender || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Birth Date</p>
              <p style={fieldValueStyle}>{formatDate(emp.birth_date)}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>National ID</p>
              <p style={fieldValueStyle}>{emp.national_id || '-'}</p>
            </div>
          </div>

          {/* Contact Information */}
          <div style={sectionTitleStyle}>
            <Mail size={16} color="#2563eb" />
            Contact Information
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div>
              <p style={fieldLabelStyle}>Email</p>
              <p style={fieldValueStyle}>{emp.email || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Phone Number</p>
              <p style={fieldValueStyle}>{emp.phone_number || '-'}</p>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <p style={fieldLabelStyle}>Address</p>
              <p style={fieldValueStyle}>{emp.address || '-'}</p>
            </div>
          </div>

          {/* Emergency Contact */}
          <div style={sectionTitleStyle}>
            <AlertCircle size={16} color="#dc2626" />
            Emergency Contact
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div>
              <p style={fieldLabelStyle}>Contact Name</p>
              <p style={fieldValueStyle}>
                {emp.emergency_contact_name || '-'}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Contact Phone</p>
              <p style={fieldValueStyle}>
                {emp.emergency_contact_phone || '-'}
              </p>
            </div>
          </div>

          {/* Employment Details */}
          <div style={sectionTitleStyle}>
            <Calendar size={16} color="#2563eb" />
            Employment Details
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div>
              <p style={fieldLabelStyle}>Employee Code</p>
              <p style={fieldValueStyle}>{emp.employee_code || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Manual Code</p>
              <p style={fieldValueStyle}>
                {emp.manual_employee_code || '-'}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Hire Type</p>
              <p style={fieldValueStyle}>{emp.hire_type || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Hire Date</p>
              <p style={fieldValueStyle}>{formatDate(emp.hire_date)}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Probation End</p>
              <p style={fieldValueStyle}>
                {formatDate(emp.probation_end_date)}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Status</p>
              <p style={fieldValueStyle}>
                {emp.employee_statuses?.name || '-'}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>TIN Number</p>
              <p style={fieldValueStyle}>{emp.tin_number || '-'}</p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Pension Number</p>
              <p style={fieldValueStyle}>{emp.pension_number || '-'}</p>
            </div>
          </div>

          {/* Organization Structure */}
          <div style={sectionTitleStyle}>
            <Network size={16} color="#7c3aed" />
            Organization Structure
          </div>

          {/* Hierarchy Path */}
          {organizationPath.length > 0 && (
            <div
              style={{
                padding: '16px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                marginBottom: '16px',
              }}
            >
              <p
                style={{
                  ...fieldLabelStyle,
                  marginBottom: '10px',
                }}
              >
                Organization Hierarchy
              </p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '4px',
                }}
              >
                {organizationPath.map((node: any, index: number) => (
                  <div
                    key={node.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        backgroundColor:
                          index === organizationPath.length - 1
                            ? '#7c3aed'
                            : '#e2e8f0',
                        color:
                          index === organizationPath.length - 1
                            ? '#ffffff'
                            : '#374151',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    >
                      <span>{node.name}</span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '500',
                          opacity: 0.8,
                        }}
                      >
                        ({node.node_type})
                      </span>
                    </div>
                    {index < organizationPath.length - 1 && (
                      <ChevronRight
                        size={14}
                        color="#94a3b8"
                        style={{ flexShrink: 0 }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Organization Details Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            <div>
              <p style={fieldLabelStyle}>Assigned Node</p>
              <p style={fieldValueStyle}>
                {primaryOrgRole?.organization_nodes?.name || '-'}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Organization Role</p>
              <p style={fieldValueStyle}>
                {primaryOrgRole?.organization_role_types ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: '9999px',
                      backgroundColor: '#f3e8ff',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#7c3aed',
                    }}
                  >
                    {primaryOrgRole.organization_role_types.name}
                  </span>
                ) : (
                  '-'
                )}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>Position</p>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Briefcase size={14} color="#64748b" />
                <p style={{ ...fieldValueStyle, margin: 0 }}>
                  {emp.positions?.title || '-'}
                </p>
              </div>
            </div>
            <div>
              <p style={fieldLabelStyle}>Supervisor</p>
              {supervisorInfo ? (
                <div>
                  <p style={fieldValueStyle}>
                    {supervisorInfo.full_name || '-'}
                  </p>
                  <p
                    style={{
                      margin: '2px 0 0 0',
                      fontSize: '11px',
                      color: '#64748b',
                      fontWeight: '500',
                    }}
                  >
                    {supervisorInfo.role_type} • {supervisorInfo.node_name} (
                    {supervisorInfo.employee_code})
                  </p>
                </div>
              ) : (
                <p style={fieldValueStyle}>
                  {emp.employees?.full_name || '-'}
                </p>
              )}
            </div>
            <div>
              <p style={fieldLabelStyle}>Assignment Start Date</p>
              <p style={fieldValueStyle}>
                {formatDate(primaryOrgRole?.start_date)}
              </p>
            </div>
            <div>
              <p style={fieldLabelStyle}>System Role</p>
              <p style={fieldValueStyle}>
                {emp.users?.roles?.name ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      borderRadius: '9999px',
                      backgroundColor: '#0c4a6e',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#ffffff',
                    }}
                  >
                    {emp.users.roles.name}
                  </span>
                ) : (
                  '-'
                )}
              </p>
            </div>
          </div>

          {/* Account Details */}
          {emp.users && (
            <>
              <div style={sectionTitleStyle}>
                <Shield size={16} color="#2563eb" />
                Account Details
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                <div>
                  <p style={fieldLabelStyle}>Username</p>
                  <p style={fieldValueStyle}>
                    {emp.users.username || '-'}
                  </p>
                </div>
                <div>
                  <p style={fieldLabelStyle}>Last Login</p>
                  <p style={fieldValueStyle}>
                    {emp.users.last_login_at
                      ? new Date(emp.users.last_login_at).toLocaleString()
                      : 'Never'}
                  </p>
                </div>
                <div>
                  <p style={fieldLabelStyle}>Account Status</p>
                  <p style={fieldValueStyle}>
                    {emp.users.is_active ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: '#059669',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}
                      >
                        Active
                      </span>
                    ) : (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: '#dc2626',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}
                      >
                        Inactive
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Timestamps */}
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <p style={{ ...fieldLabelStyle, fontSize: '10px' }}>Created At</p>
              <p
                style={{
                  ...fieldValueStyle,
                  fontSize: '12px',
                  color: '#64748b',
                }}
              >
                {emp.created_at
                  ? new Date(emp.created_at).toLocaleString()
                  : '-'}
              </p>
            </div>
            <div>
              <p style={{ ...fieldLabelStyle, fontSize: '10px' }}>
                Last Updated
              </p>
              <p
                style={{
                  ...fieldValueStyle,
                  fontSize: '12px',
                  color: '#64748b',
                }}
              >
                {emp.updated_at
                  ? new Date(emp.updated_at).toLocaleString()
                  : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '12px',
            padding: '20px',
            borderTop: '1px solid #e2e8f0',
          }}
        >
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
            Close
          </button>

          <button
            onClick={() => onEdit(emp)}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#0a0f1a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Pencil size={14} />
            Edit Employee
          </button>
        </div>
      </div>
    </div>
  );
}