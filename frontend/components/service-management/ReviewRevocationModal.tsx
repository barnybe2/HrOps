'use client';

import { useState } from 'react';
import {
  X,
  RotateCcw,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  FileText,
  Hash,
} from 'lucide-react';
import type { ServiceRequest } from '@/services/service-requests.service';

interface ReviewRevocationModalProps {
  open: boolean;
  request: ServiceRequest | null;
  onClose: () => void;
  onSubmit: (id: string, action: 'APPROVE' | 'REJECT', rejectionReason?: string) => Promise<void>;
}

export default function ReviewRevocationModal({
  open,
  request,
  onClose,
  onSubmit,
}: ReviewRevocationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [action, setAction] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');

  if (!open || !request) return null;

  const employee = request.employees_service_requests_employee_idToemployees;

  const handleSubmit = async () => {
    if (!action) {
      setError('Please select an action');
      return;
    }
    if (action === 'REJECT' && !rejectionReason.trim()) {
      setError('Rejection reason is required');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onSubmit(request.id, action, action === 'REJECT' ? rejectionReason.trim() : undefined);
      setAction(null);
      setRejectionReason('');
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to process revocation review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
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
    resize: 'vertical' as const,
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  const actionButtonStyle = (selected: boolean, color: string): React.CSSProperties => ({
    flex: 1,
    padding: '14px',
    borderRadius: '10px',
    border: selected ? `2px solid ${color}` : '2px solid #e2e8f0',
    backgroundColor: selected ? `${color}15` : '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    textAlign: 'center',
  });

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
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '560px',
          maxWidth: '100%',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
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
          <h3
            style={{
              fontSize: '18px',
              fontWeight: '800',
              color: '#0a0f1a',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <RotateCcw size={20} color="#d97706" />
            Review Revocation Request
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
        <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>

          {/* Employee Card */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '16px',
              border: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <User size={20} style={{ color: '#1d4ed8' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#0f172a' }}>
                {employee?.full_name || 'Unknown Employee'}
              </p>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                {employee?.employee_code || '-'} • {employee?.email || '-'}
              </p>
            </div>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: '#fef3c7',
                color: '#92400e',
                fontSize: '11px',
                fontWeight: '700',
              }}
            >
              PENDING REVOCATION
            </span>
          </div>

          {/* Request Info */}
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '16px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <FileText size={16} color="#3b82f6" />
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>Document Details</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <FileText size={12} /> Service Type
                </span>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>
                  {request.service_types?.name || '-'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Hash size={12} /> Reference
                </span>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', fontFamily: 'monospace' }}>
                  {request.request_reference || '-'}
                </span>
              </div>
              {request.document_number && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Document #</span>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>
                    {request.document_number}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Employee's Revocation Reason */}
          {request.revocation_reason && (
            <div
              style={{
                backgroundColor: '#fffbeb',
                borderRadius: '10px',
                padding: '16px',
                marginBottom: '16px',
                border: '1px solid #fde68a',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <AlertTriangle size={16} style={{ color: '#d97706' }} />
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#92400e' }}>
                  Employee's Reason for Revocation
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#a16207', lineHeight: 1.5 }}>
                {request.revocation_reason}
              </p>
            </div>
          )}

          {/* Action Selection */}
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Select Action *</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => { setAction('APPROVE'); setError(''); }}
                style={actionButtonStyle(action === 'APPROVE', '#16a34a')}
              >
                <CheckCircle
                  size={20}
                  style={{ color: action === 'APPROVE' ? '#16a34a' : '#64748b', margin: '0 auto 8px' }}
                />
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: action === 'APPROVE' ? '#16a34a' : '#1f2937' }}>
                  Approve Revocation
                </p>
                <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: action === 'APPROVE' ? '#16a34a' : '#94a3b8' }}>
                  Document will be revoked
                </p>
              </button>

              <button
                type="button"
                onClick={() => { setAction('REJECT'); setError(''); }}
                style={actionButtonStyle(action === 'REJECT', '#dc2626')}
              >
                <XCircle
                  size={20}
                  style={{ color: action === 'REJECT' ? '#dc2626' : '#64748b', margin: '0 auto 8px' }}
                />
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: action === 'REJECT' ? '#dc2626' : '#1f2937' }}>
                  Reject Revocation
                </p>
                <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: action === 'REJECT' ? '#dc2626' : '#94a3b8' }}>
                  Document stays active
                </p>
              </button>
            </div>
          </div>

          {/* Approve Confirmation */}
          {action === 'APPROVE' && (
            <div
              style={{
                backgroundColor: '#f0fdf4',
                borderRadius: '10px',
                padding: '14px',
                marginBottom: '16px',
                border: '1px solid #bbf7d0',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}
            >
              <CheckCircle size={18} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
              <p style={{ margin: 0, fontSize: '13px', color: '#166534', lineHeight: 1.5 }}>
                Approving this request will <strong>permanently revoke</strong> the employee's "{request.service_types?.name}" document.
                The employee will be notified and can submit a new request afterwards.
              </p>
            </div>
          )}

          {/* Rejection Reason */}
          {action === 'REJECT' && (
            <div
              style={{
                backgroundColor: '#fef2f2',
                borderRadius: '10px',
                padding: '16px',
                marginBottom: '16px',
                border: '1px solid #fecaca',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <XCircle size={18} style={{ color: '#dc2626' }} />
                <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#991b1b' }}>
                  Rejection Details
                </p>
              </div>
              <label style={labelStyle}>
                Rejection Reason <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => { setRejectionReason(e.target.value); if (error) setError(''); }}
                placeholder="Explain why you are rejecting the revocation request..."
                rows={3}
                style={inputStyle}
              />
              <p style={{ margin: '6px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                This reason will be shared with the employee. The document will remain active.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                backgroundColor: '#fef2f2',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                border: '1px solid #fecaca',
              }}
            >
              <AlertTriangle size={16} style={{ color: '#dc2626', flexShrink: 0 }} />
              <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#991b1b' }}>{error}</p>
            </div>
          )}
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
            disabled={isSubmitting}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              color: '#1e293b',
              fontSize: '13px',
              fontWeight: '700',
              border: '1px solid #cbd5e1',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.6 : 1,
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !action}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor:
                isSubmitting || !action
                  ? '#94a3b8'
                  : action === 'APPROVE'
                  ? '#16a34a'
                  : '#dc2626',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isSubmitting || !action ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              minWidth: '140px',
              justifyContent: 'center',
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                Processing...
              </>
            ) : action === 'APPROVE' ? (
              <>
                <CheckCircle size={14} />
                Approve Revocation
              </>
            ) : action === 'REJECT' ? (
              <>
                <XCircle size={14} />
                Reject Revocation
              </>
            ) : (
              'Submit'
            )}
          </button>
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