'use client';

import { useEffect, useState } from 'react';
import { X, History, Clock, FileText, Loader2, Tag } from 'lucide-react';
import { getEmployeeHistoryById } from '@/services/employee-management.service';

interface ViewEmployeeHistoryModalProps {
  open: boolean;
  employee: any;
  onClose: () => void;
}

export default function ViewEmployeeHistoryModal({
  open,
  employee,
  onClose,
}: ViewEmployeeHistoryModalProps) {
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
      const data = await getEmployeeHistoryById(employee.id);
      setHistory(data || []);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
              <History size={20} color="#f59e0b" />
              Employee History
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
            }}>
              <Loader2 size={24} className="animate-spin" color="#64748b" />
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px' }}>
              <FileText size={48} color="#cbd5e1" style={{ marginBottom: '12px' }} />
              <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>No history records found</p>
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              {/* Timeline line */}
              <div style={{
                position: 'absolute',
                left: '19px',
                top: '20px',
                bottom: '20px',
                width: '2px',
                backgroundColor: '#fde68a',
              }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {history.map((record) => (
                  <div
                    key={record.id}
                    style={{
                      display: 'flex',
                      gap: '16px',
                      position: 'relative',
                    }}
                  >
                    {/* Timeline dot */}
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#fef3c7',
                      border: '2px solid #fbbf24',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      zIndex: 1,
                    }}>
                      <Tag size={16} color="#d97706" />
                    </div>

                    {/* Content */}
                    <div style={{
                      flex: 1,
                      padding: '16px',
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: '10px',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div>
                          <span style={{
                            display: 'inline-flex',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            backgroundColor: '#fbbf24',
                            color: '#ffffff',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}>
                            {record.status_name || record.employee_statuses?.name || 'Unknown'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} color="#94a3b8" />
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                            {formatDate(record.archived_at)}
                          </span>
                        </div>
                      </div>

                      {record.archived_reason && (
                        <p style={{
                          margin: '8px 0 0 0',
                          fontSize: '13px',
                          color: '#92400e',
                        }}>
                          {record.archived_reason}
                        </p>
                      )}

                      <div style={{
                        display: 'flex',
                        gap: '16px',
                        marginTop: '12px',
                        paddingTop: '12px',
                        borderTop: '1px solid #fde68a',
                      }}>
                        <div>
                          <p style={{ fontSize: '10px', fontWeight: '700', color: '#92400e', textTransform: 'uppercase', margin: '0 0 2px 0' }}>
                            Employee Code
                          </p>
                          <p style={{ fontSize: '12px', fontWeight: '600', color: '#78350f', margin: 0, fontFamily: 'monospace' }}>
                            {record.employee_code || '-'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '10px', fontWeight: '700', color: '#92400e', textTransform: 'uppercase', margin: '0 0 2px 0' }}>
                            Email
                          </p>
                          <p style={{ fontSize: '12px', fontWeight: '600', color: '#78350f', margin: 0 }}>
                            {record.email || '-'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '10px', fontWeight: '700', color: '#92400e', textTransform: 'uppercase', margin: '0 0 2px 0' }}>
                            Status Code
                          </p>
                          <p style={{ fontSize: '12px', fontWeight: '600', color: '#78350f', margin: 0, fontFamily: 'monospace' }}>
                            {record.status_code || '-'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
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