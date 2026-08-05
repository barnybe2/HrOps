'use client';

import { useEffect, useState } from 'react';
import { X, UserCog, Loader2, ArrowRight } from 'lucide-react';
import {
  assignStatusToEmployee,
  getEmployeesForDropdown,
  getAllStatuses,
} from '@/services/employee-management.service';

interface AssignStatusModalProps {
  open: boolean;
  selectedEmployee?: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AssignStatusModal({
  open,
  selectedEmployee,
  onClose,
  onSuccess,
}: AssignStatusModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [statuses, setStatuses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [employeeId, setEmployeeId] = useState('');
  const [statusId, setStatusId] = useState('');
  const [archivedReason, setArchivedReason] = useState('');

  const [currentEmployee, setCurrentEmployee] = useState<any>(null);

  useEffect(() => {
    if (open) {
      loadDropdowns();

      if (selectedEmployee) {
        setEmployeeId(selectedEmployee.id);
        setCurrentEmployee(selectedEmployee);
      } else {
        setEmployeeId('');
        setCurrentEmployee(null);
      }
      setStatusId('');
      setArchivedReason('');
    }
  }, [open, selectedEmployee]);

  useEffect(() => {
    if (employeeId && employees.length > 0) {
      const emp = employees.find((e: any) => e.id === employeeId);
      setCurrentEmployee(emp || null);
    }
  }, [employeeId, employees]);

  const loadDropdowns = async () => {
    setIsLoading(true);
    try {
      const [empData, statusData] = await Promise.all([
        getEmployeesForDropdown(),
        getAllStatuses(),
      ]);
      setEmployees(empData || []);
      setStatuses((statusData || []).filter((s: any) => s.is_active));
    } catch (error) {
      console.error('Failed to load dropdowns:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      await assignStatusToEmployee({
        employee_id: employeeId,
        status_id: statusId,
        archived_reason: archivedReason || undefined,
      });
      onSuccess();
    } catch (error: any) {
      console.error('Failed to assign status:', error);
      alert(error?.response?.data?.message || 'Failed to assign status. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  const isValid = employeeId && statusId;

  const inputStyle = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000000',
    outline: 'none',
    backgroundColor: '#ffffff',
    boxSizing: 'border-box' as const,
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  const selectedStatusName = statuses.find((s: any) => s.id === statusId)?.name;

  return (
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
            <UserCog size={20} color="#f59e0b" />
            Assign Status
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
        <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 160px)' }}>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px' }}>
              <Loader2 size={24} className="animate-spin" color="#64748b" />
            </div>
          ) : (
            <>
              {/* Employee Selection */}
              {!selectedEmployee && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>Select Employee *</label>
                  <select
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">Select employee</option>
                    {employees.map((emp: any) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name || `${emp.first_name} ${emp.last_name}`} ({emp.employee_code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Current Status Info */}
              {currentEmployee && (
                <div style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '16px',
                  marginBottom: '20px',
                }}>
                  <p style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#64748b',
                    textTransform: 'uppercase',
                    margin: '0 0 12px 0',
                  }}>
                    Current Status
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#fef3c7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '14px',
                      fontWeight: '700',
                      color: '#d97706',
                    }}>
                      {currentEmployee.first_name?.[0]}{currentEmployee.last_name?.[0]}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>
                        {currentEmployee.full_name || `${currentEmployee.first_name} ${currentEmployee.last_name}`}
                      </p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                        Current: <span style={{
                          padding: '2px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#e2e8f0',
                          fontSize: '11px',
                          fontWeight: '600',
                          color: '#475569',
                        }}>
                          {currentEmployee.employee_statuses?.name || 'Unknown'}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Arrow */}
              {currentEmployee && statusId && (
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    backgroundColor: '#fef3c7',
                    borderRadius: '20px',
                  }}>
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#92400e' }}>
                      {currentEmployee.employee_statuses?.name || 'Unknown'}
                    </span>
                    <ArrowRight size={14} color="#d97706" />
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#92400e' }}>
                      {selectedStatusName}
                    </span>
                  </div>
                </div>
              )}

              {/* New Status */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>New Status *</label>
                <select
                  value={statusId}
                  onChange={(e) => setStatusId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select status</option>
                  {statuses.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reason */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Reason for Change</label>
                <textarea
                  placeholder="Describe why the status is being changed..."
                  value={archivedReason}
                  onChange={(e) => setArchivedReason(e.target.value)}
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              {/* Info Banner */}
              <div style={{
                padding: '12px 16px',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '8px',
              }}>
                <p style={{ margin: 0, fontSize: '12px', color: '#1e40af' }}>
                  <strong>Note:</strong> Changing the status will create a snapshot in the employee history for audit purposes.
                </p>
              </div>
            </>
          )}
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
            onClick={handleSave}
            disabled={isSubmitting || !isValid}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: isSubmitting || !isValid ? '#94a3b8' : '#f59e0b',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isSubmitting || !isValid ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            Assign Status
          </button>
        </div>
      </div>
    </div>
  );
}