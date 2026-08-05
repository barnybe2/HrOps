'use client';

import { useState } from 'react';
import {
  X,
  Eye,
  User,
  FileText,
  Calendar,
  Clock,
  Hash,
  Mail,
  Briefcase,
  Info,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  Send,
  RotateCcw,
  Download,
  AlertCircle,
  Building2,
  ShieldCheck,
  History,
  Edit3,
} from 'lucide-react';
import type { ServiceRequest } from '@/services/service-requests.service';

interface ViewServiceRequestModalProps {
  open: boolean;
  request: ServiceRequest | null;
  onClose: () => void;
  onDownload?: (request: ServiceRequest) => void;
}

type StatusKey =
  | 'PENDING'
  | 'PENDING_HR_HEAD'
  | 'APPROVED'
  | 'COMPLETED'
  | 'REJECTED'
  | 'REVOKED'
  | 'PENDING_REVOCATION';

const STATUS_STYLES: Record<
  StatusKey,
  { bg: string; color: string; border: string; icon: any; label: string }
> = {
  PENDING: {
    bg: '#fef3c7',
    color: '#92400e',
    border: '#fcd34d',
    icon: Clock,
    label: 'Pending',
  },
  PENDING_HR_HEAD: {
    bg: '#e0e7ff',
    color: '#4338ca',
    border: '#a5b4fc',
    icon: Send,
    label: 'Pending HR Head',
  },
  PENDING_REVOCATION: {
    bg: '#fce7f3',
    color: '#9d174d',
    border: '#f9a8d4',
    icon: RotateCcw,
    label: 'Pending Revocation',
  },
  APPROVED: {
    bg: '#dcfce7',
    color: '#166534',
    border: '#86efac',
    icon: CheckCircle,
    label: 'Approved',
  },
  COMPLETED: {
    bg: '#dcfce7',
    color: '#166534',
    border: '#86efac',
    icon: CheckCircle,
    label: 'Completed',
  },
  REJECTED: {
    bg: '#fee2e2',
    color: '#991b1b',
    border: '#fca5a5',
    icon: XCircle,
    label: 'Rejected',
  },
  REVOKED: {
    bg: '#fce7f3',
    color: '#9d174d',
    border: '#f9a8d4',
    icon: RotateCcw,
    label: 'Revoked',
  },
};

export default function ViewServiceRequestModal({
  open,
  request,
  onClose,
  onDownload,
}: ViewServiceRequestModalProps) {
  const [showFullDetails, setShowFullDetails] = useState(true);
  const [showTimeline, setShowTimeline] = useState(true);

  if (!open || !request) return null;

  const employee =
    request.employees_service_requests_employee_idToemployees;
  const approver =
    request.employees_service_requests_approved_by_employee_idToemployees;

  const statusKey = (request.status as StatusKey) || 'PENDING';
  const statusStyle = STATUS_STYLES[statusKey] || STATUS_STYLES.PENDING;
  const StatusIcon = statusStyle.icon;

  const userProvidedEntries: [string, any][] = (() => {
    const data = request.user_provided_data;
    if (!data || typeof data !== 'object') return [];
    return Object.entries(data as Record<string, any>);
  })();

  // Only show HR Head badge for non-revocation statuses
  // Revocation workflow does NOT require HR Head approval
  const showHrHeadBadge =
    !!request.service_types?.requires_hr_function_head_approval &&
    request.status !== 'REVOKED' &&
    request.status !== 'PENDING_REVOCATION' &&
    request.status !== 'COMPLETED' &&
    request.status !== 'REJECTED';

  const formatDate = (date: string | Date | null | undefined) => {
    if (!date) return '-';
    try {
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '-';
    }
  };

  const formatDateTime = (date: string | Date | null | undefined) => {
    if (!date) return '-';
    try {
      return new Date(date).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '-';
    }
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload(request);
    } else if (request.generated_file_path) {
      window.open(`/api/service-requests/${request.id}/download`, '_blank');
    }
  };

  const cardStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  };

  const sectionHeaderStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 16px',
    backgroundColor: '#f8fafc',
    borderWidth: '0',
    borderBottomWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    cursor: 'pointer',
  };

  const infoRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: '#f1f5f9',
    gap: '12px',
  };

  const infoLabelStyle: React.CSSProperties = {
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748b',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
  };

  const infoValueStyle: React.CSSProperties = {
    fontSize: '13px',
    fontWeight: '600',
    color: '#0f172a',
    textAlign: 'right',
    wordBreak: 'break-word',
  };

  const timelineItemStyle: React.CSSProperties = {
    display: 'flex',
    gap: '12px',
    padding: '10px 0',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: '#f1f5f9',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '720px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.18)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '20px',
            borderBottomWidth: '1px',
            borderBottomStyle: 'solid',
            borderBottomColor: '#e2e8f0',
            backgroundColor: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '10px',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Eye size={22} style={{ color: '#1d4ed8' }} />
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
                Service Request Details
              </h3>
              <p
                style={{
                  margin: '2px 0 0 0',
                  fontSize: '12px',
                  color: '#64748b',
                  fontFamily: 'monospace',
                }}
              >
                {request.request_reference || request.id}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#e2e8f0',
              backgroundColor: '#ffffff',
              cursor: 'pointer',
            }}
            aria-label="Close"
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
          {/* Status Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px 16px',
              borderRadius: '10px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: statusStyle.border,
              backgroundColor: statusStyle.bg,
              marginBottom: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
            >
              <StatusIcon size={18} style={{ color: statusStyle.color }} />
              <div>
                <p
                  style={{
                    margin: 0,
                    fontSize: '11px',
                    fontWeight: '700',
                    color: statusStyle.color,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Current Status
                </p>
                <p
                  style={{
                    margin: '2px 0 0 0',
                    fontSize: '15px',
                    fontWeight: '800',
                    color: statusStyle.color,
                  }}
                >
                  {statusStyle.label}
                </p>
              </div>
            </div>

            {showHrHeadBadge && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  backgroundColor: '#ffffff',
                  color: '#4338ca',
                  fontSize: '10px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: '#a5b4fc',
                }}
              >
                <ShieldCheck size={11} /> HR Head Approval Required
              </span>
            )}
          </div>

          {/* Employee Card */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '16px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#e2e8f0',
            }}
          >
            <p
              style={{
                margin: '0 0 10px 0',
                fontSize: '11px',
                fontWeight: '700',
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <User size={12} /> Requesting Employee
            </p>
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
                  flexShrink: 0,
                }}
              >
                <User size={22} style={{ color: '#1d4ed8' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: '15px',
                    fontWeight: '700',
                    color: '#0f172a',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {employee?.full_name || 'Unknown Employee'}
                </p>
                <p
                  style={{
                    margin: '4px 0 0 0',
                    fontSize: '12px',
                    color: '#64748b',
                  }}
                >
                  {employee?.employee_code || '-'}
                </p>
                {employee?.email && (
                  <p
                    style={{
                      margin: '2px 0 0 0',
                      fontSize: '12px',
                      color: '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Mail size={11} /> {employee.email}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Request Details (collapsible) */}
          <div style={cardStyle}>
            <button
              onClick={() => setShowFullDetails(!showFullDetails)}
              style={sectionHeaderStyle}
              type="button"
            >
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Info size={16} color="#3b82f6" />
                Request Details
              </span>
              {showFullDetails ? (
                <ChevronUp size={18} color="#64748b" />
              ) : (
                <ChevronDown size={18} color="#64748b" />
              )}
            </button>

            {showFullDetails && (
              <div style={{ padding: '16px' }}>
                <div style={infoRowStyle}>
                  <span style={infoLabelStyle}>
                    <Hash size={14} /> Request Reference
                  </span>
                  <span style={{ ...infoValueStyle, fontFamily: 'monospace' }}>
                    {request.request_reference || '-'}
                  </span>
                </div>

                {request.document_number && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <Hash size={14} /> Document Number
                    </span>
                    <span
                      style={{ ...infoValueStyle, fontFamily: 'monospace' }}
                    >
                      {request.document_number}
                    </span>
                  </div>
                )}

                <div style={infoRowStyle}>
                  <span style={infoLabelStyle}>
                    <Briefcase size={14} /> Service Type
                  </span>
                  <span style={infoValueStyle}>
                    {request.service_types?.name || '-'}
                  </span>
                </div>

                {request.service_types?.code && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <Building2 size={14} /> Service Code
                    </span>
                    <span
                      style={{
                        ...infoValueStyle,
                        fontFamily: 'monospace',
                        fontSize: '12px',
                      }}
                    >
                      {request.service_types.code}
                    </span>
                  </div>
                )}

                <div style={infoRowStyle}>
                  <span style={infoLabelStyle}>
                    <FileText size={14} /> Template Used
                  </span>
                  <span style={infoValueStyle}>
                    {request.document_templates?.template_name ||
                      'Default Template'}
                  </span>
                </div>

                <div style={infoRowStyle}>
                  <span style={infoLabelStyle}>
                    <Calendar size={14} /> Requested At
                  </span>
                  <span style={infoValueStyle}>
                    {formatDateTime(request.requested_at)}
                  </span>
                </div>

                {(request.valid_from || request.valid_to) && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <Calendar size={14} /> Valid Period
                    </span>
                    <span style={infoValueStyle}>
                      {formatDate(request.valid_from)} →{' '}
                      {formatDate(request.valid_to)}
                    </span>
                  </div>
                )}

                <div
                  style={{
                    ...infoRowStyle,
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '8px',
                    borderBottomWidth: '0',
                  }}
                >
                  <span style={infoLabelStyle}>
                    <FileText size={14} /> Purpose
                  </span>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      color: '#374151',
                      lineHeight: 1.6,
                      backgroundColor: '#f8fafc',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      width: '100%',
                      boxSizing: 'border-box',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: '#e2e8f0',
                    }}
                  >
                    {request.purpose || (
                      <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                        No purpose specified
                      </span>
                    )}
                  </p>
                </div>

                {userProvidedEntries.length > 0 && (
                  <div
                    style={{
                      marginTop: '12px',
                      paddingTop: '12px',
                      borderTopWidth: '1px',
                      borderTopStyle: 'solid',
                      borderTopColor: '#e2e8f0',
                    }}
                  >
                    <p
                      style={{
                        margin: '0 0 10px 0',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#1e40af',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <Edit3 size={11} /> Additional Information Provided
                    </p>
                    {userProvidedEntries.map(([key, value]) => (
                      <div
                        key={key}
                        style={{ ...infoRowStyle, padding: '8px 0' }}
                      >
                        <span
                          style={{
                            ...infoLabelStyle,
                            textTransform: 'capitalize',
                          }}
                        >
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span style={infoValueStyle}>{String(value)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Approval / Status Outcome */}
          {(request.rejection_reason ||
            request.approved_at ||
            request.revoked_at ||
            request.completed_at ||
            request.generated_file_name) && (
            <div style={{ ...cardStyle, marginTop: '16px' }}>
              <div
                style={{
                  padding: '14px 16px',
                  borderBottomWidth: '1px',
                  borderBottomStyle: 'solid',
                  borderBottomColor: '#e2e8f0',
                  backgroundColor: '#f8fafc',
                }}
              >
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: '700',
                    color: '#0f172a',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <CheckCircle size={16} color="#16a34a" />
                  Approval & Generation
                </span>
              </div>

              <div style={{ padding: '16px' }}>
                {approver?.full_name && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <User size={14} /> Approved By
                    </span>
                    <span style={infoValueStyle}>{approver.full_name}</span>
                  </div>
                )}

                {request.approved_at && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <Calendar size={14} /> Approved At
                    </span>
                    <span style={infoValueStyle}>
                      {formatDateTime(request.approved_at)}
                    </span>
                  </div>
                )}

                {request.rejection_reason && (
                  <div
                    style={{
                      ...infoRowStyle,
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '6px',
                      borderBottomWidth: '0',
                    }}
                  >
                    <span style={{ ...infoLabelStyle, color: '#dc2626' }}>
                      <AlertCircle size={14} /> Rejection Reason
                    </span>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: '#7f1d1d',
                        backgroundColor: '#fef2f2',
                        padding: '10px 12px',
                        borderRadius: '6px',
                        width: '100%',
                        boxSizing: 'border-box',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: '#fecaca',
                        lineHeight: 1.5,
                      }}
                    >
                      {request.rejection_reason}
                    </p>
                  </div>
                )}

                {request.completed_at && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <CheckCircle size={14} /> Completed At
                    </span>
                    <span style={infoValueStyle}>
                      {formatDateTime(request.completed_at)}
                    </span>
                  </div>
                )}

                {request.generated_file_name && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <FileText size={14} /> Generated File
                    </span>
                    <span
                      style={{
                        ...infoValueStyle,
                        fontFamily: 'monospace',
                        fontSize: '12px',
                        wordBreak: 'break-all',
                      }}
                    >
                      {request.generated_file_name}
                    </span>
                  </div>
                )}

                {request.generated_at && (
                  <div style={infoRowStyle}>
                    <span style={infoLabelStyle}>
                      <Calendar size={14} /> Generated At
                    </span>
                    <span style={infoValueStyle}>
                      {formatDateTime(request.generated_at)}
                    </span>
                  </div>
                )}

                {request.revocation_reason && (
                  <div
                    style={{
                      ...infoRowStyle,
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '6px',
                      borderBottomWidth: '0',
                    }}
                  >
                    <span style={{ ...infoLabelStyle, color: '#9d174d' }}>
                      <RotateCcw size={14} /> Revocation Reason
                    </span>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        color: '#831843',
                        backgroundColor: '#fdf2f8',
                        padding: '10px 12px',
                        borderRadius: '6px',
                        width: '100%',
                        boxSizing: 'border-box',
                        borderWidth: '1px',
                        borderStyle: 'solid',
                        borderColor: '#fbcfe8',
                        lineHeight: 1.5,
                      }}
                    >
                      {request.revocation_reason}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Activity Timeline (collapsible) */}
          <div style={{ ...cardStyle, marginTop: '16px' }}>
            <button
              onClick={() => setShowTimeline(!showTimeline)}
              style={sectionHeaderStyle}
              type="button"
            >
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: '700',
                  color: '#0f172a',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <History size={16} color="#3b82f6" />
                Activity Timeline
              </span>
              {showTimeline ? (
                <ChevronUp size={18} color="#64748b" />
              ) : (
                <ChevronDown size={18} color="#64748b" />
              )}
            </button>

            {showTimeline && (
              <div style={{ padding: '16px' }}>
                <div style={timelineItemStyle}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: '#dbeafe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Send size={14} style={{ color: '#1d4ed8' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        fontWeight: '700',
                        color: '#0f172a',
                      }}
                    >
                      Request Submitted
                    </p>
                    <p
                      style={{
                        margin: '2px 0 0 0',
                        fontSize: '12px',
                        color: '#64748b',
                      }}
                    >
                      {formatDateTime(request.requested_at)}
                    </p>
                  </div>
                </div>

                {request.approved_at && (
                  <div style={timelineItemStyle}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#dcfce7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <CheckCircle size={14} style={{ color: '#16a34a' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        Approved by {approver?.full_name || 'HR'}
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        {formatDateTime(request.approved_at)}
                      </p>
                    </div>
                  </div>
                )}

                {request.generated_at && (
                  <div style={timelineItemStyle}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#ede9fe',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <FileText size={14} style={{ color: '#7c3aed' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        Document Generated
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        {formatDateTime(request.generated_at)}
                      </p>
                    </div>
                  </div>
                )}

                {request.completed_at && (
                  <div style={{ ...timelineItemStyle, borderBottomWidth: '0' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#dcfce7',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <CheckCircle size={14} style={{ color: '#16a34a' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        Request Completed
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        {formatDateTime(request.completed_at)}
                      </p>
                    </div>
                  </div>
                )}

                {request.revoked_at && (
                  <div style={{ ...timelineItemStyle, borderBottomWidth: '0' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: '#fce7f3',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <RotateCcw size={14} style={{ color: '#9d174d' }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        Document Revoked
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0 0',
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        {formatDateTime(request.revoked_at)}
                      </p>
                    </div>
                  </div>
                )}

                {!request.approved_at &&
                  !request.generated_at &&
                  !request.completed_at &&
                  !request.revoked_at && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '12px',
                        color: '#94a3b8',
                        fontStyle: 'italic',
                        textAlign: 'center',
                        padding: '12px 0',
                      }}
                    >
                      No further activity yet
                    </p>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 20px',
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: '#e2e8f0',
            backgroundColor: '#ffffff',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
            Request ID:{' '}
            <span style={{ fontFamily: 'monospace' }}>{request.id}</span>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {request.generated_file_name && (
              <button
                onClick={handleDownload}
                type="button"
                style={{
                  padding: '10px 20px',
                  borderRadius: '8px',
                  backgroundColor: '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  borderWidth: '0',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Download size={14} /> Download Document
              </button>
            )}
            <button
              onClick={onClose}
              type="button"
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '13px',
                fontWeight: '700',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cbd5e1',
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}