'use client';

import { useEffect, useState } from 'react';
import {
  X,
  DollarSign,
  Loader2,
} from 'lucide-react';
import {
  createCompensation,
  updateCompensation,
  getEmployeesForCompensation,
} from '@/services/compensation.service';

interface CreateCompensationModalProps {
  open: boolean;
  compensation?: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateCompensationModal({
  open,
  compensation,
  onClose,
  onSuccess,
}: CreateCompensationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);

  // Form states
  const [employeeId, setEmployeeId] = useState('');
  const [basicSalary, setBasicSalary] = useState('');
  const [currency, setCurrency] = useState('ETB');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [changeReason, setChangeReason] = useState('');

  const isEditing = !!compensation;

  useEffect(() => {
    if (open) {
      loadEmployees();

      if (compensation) {
        setEmployeeId(compensation.employee_id || '');
        setBasicSalary(compensation.basic_salary?.toString() || '');
        setCurrency(compensation.currency || 'ETB');
        setEffectiveFrom(compensation.effective_from ? compensation.effective_from.split('T')[0] : '');
        setEffectiveTo(compensation.effective_to ? compensation.effective_to.split('T')[0] : '');
        setChangeReason(compensation.change_reason || '');
      } else {
        resetForm();
      }
    }
  }, [open, compensation]);

  const loadEmployees = async () => {
    setIsLoadingEmployees(true);
    try {
      const data = await getEmployeesForCompensation();
      setEmployees(data || []);
    } catch (error) {
      console.error('Failed to load employees:', error);
    } finally {
      setIsLoadingEmployees(false);
    }
  };

  const resetForm = () => {
    setEmployeeId('');
    setBasicSalary('');
    setCurrency('ETB');
    setEffectiveFrom('');
    setEffectiveTo('');
    setChangeReason('');
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      if (isEditing) {
        await updateCompensation(compensation.id, {
          basic_salary: parseFloat(basicSalary),
          currency,
          effective_from: effectiveFrom,
          effective_to: effectiveTo || undefined,
          change_reason: changeReason || undefined,
        });
      } else {
        await createCompensation({
          employee_id: employeeId,
          basic_salary: parseFloat(basicSalary),
          currency,
          effective_from: effectiveFrom,
          effective_to: effectiveTo || undefined,
          change_reason: changeReason || undefined,
        });
      }
      onSuccess();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save compensation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  const isValid = (isEditing || employeeId) && basicSalary && effectiveFrom;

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
            <DollarSign size={20} color="#16a34a" />
            {isEditing ? 'Edit Compensation' : 'Assign Salary'}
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
          {/* Employee Selection (only for create) */}
          {!isEditing && (
            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Employee *</label>
              {isLoadingEmployees ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', color: '#64748b' }}>
                  <Loader2 size={16} className="animate-spin" />
                  Loading employees...
                </div>
              ) : (
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select employee</option>
                  {employees.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name || `${emp.first_name} ${emp.last_name}`} ({emp.employee_code}) - {emp.positions?.title || 'No position'}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Salary Amount */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div>
              <label style={labelStyle}>Basic Salary *</label>
              <input
                type="number"
                placeholder="0.00"
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                style={inputStyle}
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label style={labelStyle}>Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} style={inputStyle}>
                <option value="ETB">ETB</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
          </div>

          {/* Effective Dates */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div>
              <label style={labelStyle}>Effective From *</label>
              <input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label style={labelStyle}>Effective To</label>
              <input
                type="date"
                value={effectiveTo}
                onChange={(e) => setEffectiveTo(e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>

          {/* Change Reason */}
          <div style={{ marginBottom: '20px' }}>
            <label style={labelStyle}>Change Reason</label>
            <select value={changeReason} onChange={(e) => setChangeReason(e.target.value)} style={inputStyle}>
              <option value="">Select reason</option>
              <option value="New Hire">New Hire</option>
              <option value="Promotion">Promotion</option>
              <option value="Annual Increment">Annual Increment</option>
              <option value="Performance Bonus">Performance Bonus</option>
              <option value="Market Adjustment">Market Adjustment</option>
              <option value="Role Change">Role Change</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Info Banner */}
          {!isEditing && (
            <div style={{
              padding: '12px 16px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
            }}>
              <p style={{ margin: 0, fontSize: '12px', color: '#1e40af' }}>
                <strong>Note:</strong> Assigning a new salary will automatically deactivate any existing active salary for this employee.
              </p>
            </div>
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
              backgroundColor: isSubmitting || !isValid ? '#94a3b8' : '#16a34a',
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
            {isEditing ? 'Update Salary' : 'Assign Salary'}
          </button>
        </div>
      </div>
    </div>
  );
}