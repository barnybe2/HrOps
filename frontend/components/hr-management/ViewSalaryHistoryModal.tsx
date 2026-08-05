'use client';

import { useEffect, useState } from 'react';
import { X, History, DollarSign, Loader2 } from 'lucide-react';
import { getCompensationsByEmployee } from '@/services/compensation.service';

interface ViewSalaryHistoryModalProps {
  open: boolean;
  employee: any;
  onClose: () => void;
}

export default function ViewSalaryHistoryModal({
  open,
  employee,
  onClose,
}: ViewSalaryHistoryModalProps) {
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && employee?.id) {
      loadHistory();
    }
  }, [open, employee]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const data = await getCompensationsByEmployee(employee.id);
      setHistory(data || []);
    } catch (error) {
      console.error('Failed to load salary history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'ETB',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (!open || !employee) return null;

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
        width: '700px',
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
          <div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '800',
              color: '#0a0f1a',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <History size={20} color="#2563eb" />
              Salary History
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              {employee.full_name || `${employee.first_name} ${employee.last_name}`} ({employee.employee_code})
            </p>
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
        <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
          {isLoading ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px',
              color: '#64748b',
            }}>
              <Loader2 size={24} className="animate-spin" />
            </div>
          ) : history.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '48px',
              color: '#64748b',
            }}>
              <DollarSign size={48} color="#cbd5e1" style={{ marginBottom: '12px' }} />
              <p style={{ margin: 0, fontSize: '14px' }}>No salary history found</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {history.map((record, index) => (
                <div
                  key={record.id}
                  style={{
                    padding: '16px',
                    backgroundColor: record.is_active ? '#f0fdf4' : '#f8fafc',
                    border: `1px solid ${record.is_active ? '#bbf7d0' : '#e2e8f0'}`,
                    borderRadius: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p style={{
                        margin: 0,
                        fontSize: '20px',
                        fontWeight: '800',
                        color: record.is_active ? '#16a34a' : '#1f2937',
                      }}>
                        {formatCurrency(Number(record.basic_salary), record.currency)}
                      </p>
                      <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                        {formatDate(record.effective_from)} → {record.effective_to ? formatDate(record.effective_to) : 'Present'}
                      </p>
                    </div>
                    {record.is_active && (
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        fontSize: '10px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}>
                        Current
                      </span>
                    )}
                  </div>

                  {record.change_reason && (
                    <div style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTop: '1px solid #e2e8f0',
                    }}>
                      <span style={{
                        display: 'inline-flex',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        backgroundColor: '#dbeafe',
                        color: '#1e40af',
                        fontSize: '11px',
                        fontWeight: '600',
                      }}>
                        {record.change_reason}
                      </span>
                    </div>
                  )}

                  {record.employees_employee_compensation_approved_by_employee_idToemployees && (
                    <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                      Approved by: {record.employees_employee_compensation_approved_by_employee_idToemployees.full_name}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '20px',
          borderTop: '1px solid #e2e8f0',
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}