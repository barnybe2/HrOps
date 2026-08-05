'use client';

import { useEffect, useState } from 'react';
import { X, History, Briefcase, Loader2, Building2, Calendar, Clock } from 'lucide-react';
import { getPositionHistoryByEmployee } from '@/services/position-history.service';

interface ViewPositionHistoryModalProps {
  open: boolean;
  employee: any;
  onClose: () => void;
}

export default function ViewPositionHistoryModal({
  open,
  employee,
  onClose,
}: ViewPositionHistoryModalProps) {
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
      const data = await getPositionHistoryByEmployee(employee.id);
      setHistory(data || []);
    } catch (error) {
      console.error('Failed to load position history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return 'Present';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getChangeTypeColor = (changeType: string) => {
    const type = (changeType || '').toUpperCase();
    switch (type) {
      case 'PROMOTION':
        return { bg: '#dcfce7', color: '#16a34a' };
      case 'TRANSFER':
        return { bg: '#dbeafe', color: '#2563eb' };
      case 'DEMOTION':
        return { bg: '#fee2e2', color: '#dc2626' };
      case 'INITIAL':
      case 'NEW HIRE':
        return { bg: '#f3e8ff', color: '#7c3aed' };
      case 'REASSIGNMENT':
        return { bg: '#fef3c7', color: '#d97706' };
      default:
        return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  const getChangeTypeLabel = (changeType: string) => {
    const type = (changeType || '').toUpperCase();
    switch (type) {
      case 'INITIAL':
        return 'Initial Appointment';
      case 'PROMOTION':
        return 'Promotion';
      case 'TRANSFER':
        return 'Transfer';
      case 'DEMOTION':
        return 'Demotion';
      case 'REASSIGNMENT':
        return 'Reassignment';
      default:
        return changeType;
    }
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
              <History size={20} color="#7c3aed" />
              Position History
            </h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              {employee.full_name || `${employee.first_name} ${employee.last_name}`} ({employee.employee_code})
            </p>
            {history.length > 0 && (
              <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                {history.length} position{history.length > 1 ? 's' : ''} held
              </p>
            )}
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
              <Briefcase size={48} color="#cbd5e1" style={{ marginBottom: '12px' }} />
              <p style={{ margin: 0, fontSize: '14px' }}>No position history found</p>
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
                backgroundColor: '#e2e8f0',
              }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {history.map((record, index) => {
                  const isCurrent = record.is_current || !record.end_date;
                  const changeColor = getChangeTypeColor(record.change_type);

                  return (
                    <div
                      key={record.id}
                      style={{
                        display: 'flex',
                        gap: '16px',
                        position: 'relative',
                      }}
                    >
                      {/* Timeline dot with sequence number */}
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: isCurrent ? '#7c3aed' : '#e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        zIndex: 1,
                        fontSize: '13px',
                        fontWeight: '800',
                        color: isCurrent ? '#ffffff' : '#64748b',
                      }}>
                        {isCurrent ? (
                          <Briefcase size={18} color="#ffffff" />
                        ) : (
                          record.sequence || index + 1
                        )}
                      </div>

                      {/* Content */}
                      <div style={{
                        flex: 1,
                        padding: '16px',
                        backgroundColor: isCurrent ? '#faf5ff' : '#f8fafc',
                        border: `1px solid ${isCurrent ? '#e9d5ff' : '#e2e8f0'}`,
                        borderRadius: '10px',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                          <div>
                            <p style={{
                              margin: 0,
                              fontSize: '15px',
                              fontWeight: '700',
                              color: '#0f172a',
                            }}>
                              {record.positions?.title || 'Unknown Position'}
                            </p>
                            {record.positions?.grade_level && (
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                borderRadius: '4px',
                                backgroundColor: '#8b5cf6',
                                padding: '2px 6px',
                                fontSize: '9px',
                                fontWeight: '700',
                                color: '#ffffff',
                                marginTop: '4px',
                              }}>
                                Grade: {record.positions.grade_level}
                              </span>
                            )}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                              <Building2 size={12} color="#64748b" />
                              <span style={{ fontSize: '12px', color: '#64748b' }}>
                                {record.organization_nodes?.name || 'Unknown'}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                            <span style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              backgroundColor: changeColor.bg,
                              color: changeColor.color,
                              fontSize: '10px',
                              fontWeight: '700',
                              textTransform: 'uppercase',
                            }}>
                              {getChangeTypeLabel(record.change_type)}
                            </span>
                            {isCurrent && (
                              <span style={{
                                padding: '4px 10px',
                                borderRadius: '9999px',
                                backgroundColor: '#7c3aed',
                                color: '#ffffff',
                                fontSize: '10px',
                                fontWeight: '700',
                                textTransform: 'uppercase',
                              }}>
                                Current
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Date range */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Calendar size={12} color="#64748b" />
                            <span style={{ fontSize: '12px', color: '#64748b' }}>
                              {formatDate(record.start_date)} → {formatDate(record.end_date)}
                            </span>
                          </div>

                          {/* Duration */}
                          {record.duration && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Clock size={12} color="#64748b" />
                              <span style={{
                                fontSize: '11px',
                                color: '#475569',
                                fontWeight: '600',
                                backgroundColor: '#f1f5f9',
                                padding: '2px 8px',
                                borderRadius: '4px',
                              }}>
                                {record.duration}
                              </span>
                            </div>
                          )}
                        </div>

                        {record.remarks && (
                          <p style={{
                            margin: '8px 0 0 0',
                            fontSize: '12px',
                            color: '#475569',
                            fontStyle: 'italic',
                          }}>
                            "{record.remarks}"
                          </p>
                        )}

                        {record.employees_employee_position_history_approved_by_employee_idToemployees && (
                          <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                            Approved by: {record.employees_employee_position_history_approved_by_employee_idToemployees.full_name}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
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
