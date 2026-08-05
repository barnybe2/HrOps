// RevokeDocumentModal.tsx
'use client';

import { useState, useRef } from 'react';
import {
  X,
  RotateCcw,
  Loader2,
  AlertTriangle,
  Clock,
  Upload,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import type {
  ServiceRequest,
  RevokeServiceRequestDto,
} from '@/services/service-requests.service';

interface RevokeDocumentModalProps {
  open: boolean;
  document: ServiceRequest | null;
  onClose: () => void;
  onSubmit: (data: RevokeServiceRequestDto, file: File) => Promise<void>;
}

const ACCEPTED_MIMETYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const ACCEPTED_EXTENSIONS = '.pdf,.doc,.docx';
const MAX_BYTES = 10 * 1024 * 1024;

export default function RevokeDocumentModal({
  open,
  document,
  onClose,
  onSubmit,
}: RevokeDocumentModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetAndClose = () => {
    setFile(null);
    setError(null);
    setDragOver(false);
    onClose();
  };

  if (!open || !document) return null;

  const validateFile = (f: File): string | null => {
    if (!ACCEPTED_MIMETYPES.includes(f.type)) {
      return 'Please upload a PDF, DOC, or DOCX file.';
    }
    if (f.size > MAX_BYTES) {
      return `File exceeds the ${MAX_BYTES / (1024 * 1024)} MB size limit.`;
    }
    return null;
  };

  const handleFileChosen = (f: File) => {
    const validationError = validateFile(f);
    if (validationError) {
      setError(validationError);
      setFile(null);
      return;
    }
    setError(null);
    setFile(f);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFileChosen(f);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFileChosen(f);
  };

  const handleSubmit = async () => {
    if (!file) {
      setError('Please upload a revocation letter before submitting.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await onSubmit({ service_request_id: document.id }, file);
      resetAndClose();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to submit revocation request. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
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

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
        padding: '20px',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) resetAndClose();
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          width: '520px',
          maxWidth: '100%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
        }}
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
            Request Document Revocation
          </h3>
          <button
            onClick={resetAndClose}
            disabled={isSubmitting}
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
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.5 : 1,
            }}
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px' }}>
          {/* HR-review notice */}
          <div
            style={{
              backgroundColor: '#eff6ff',
              borderRadius: '10px',
              padding: '16px',
              marginBottom: '16px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#bfdbfe',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
            }}
          >
            <Clock
              size={20}
              style={{ color: '#2563eb', flexShrink: 0, marginTop: '2px' }}
            />
            <div>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1e40af' }}>
                Revocation Requires HR Approval
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#1d4ed8' }}>
                Your revocation request for &quot;{document.service_types?.name}&quot;
                will be sent to the HR admin for review. The document will remain
                active until HR approves the revocation.
              </p>
            </div>
          </div>

          {/* Document info */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              padding: '14px 16px',
              marginBottom: '16px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#e2e8f0',
            }}
          >
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
              <strong>Document:</strong> {document.service_types?.name}
            </p>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
              <strong>Reference:</strong> {document.request_reference}
            </p>
            {document.document_number && (
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                <strong>Document #:</strong> {document.document_number}
              </p>
            )}
          </div>

          {/* Warning */}
          <div
            style={{
              backgroundColor: '#fffbeb',
              borderRadius: '10px',
              padding: '14px 16px',
              marginBottom: '20px',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#fde68a',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
            }}
          >
            <AlertTriangle
              size={20}
              style={{ color: '#d97706', flexShrink: 0, marginTop: '2px' }}
            />
            <p style={{ margin: 0, fontSize: '12px', color: '#a16207' }}>
              Once approved by HR, your document will be permanently revoked.
              You will need to submit a new request to get a replacement.
            </p>
          </div>

          {/* File upload */}
          <label style={labelStyle}>
            Revocation Letter <span style={{ color: '#dc2626' }}>*</span>
          </label>

          <input
            type="file"
            ref={fileInputRef}
            accept={ACCEPTED_EXTENSIONS}
            onChange={handleInputChange}
            style={{ display: 'none' }}
          />

          {!file ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              style={{
                borderWidth: '2px',
                borderStyle: 'dashed',
                borderColor: dragOver ? '#3b82f6' : '#d1d5db',
                borderRadius: '10px',
                padding: '28px 20px',
                textAlign: 'center',
                cursor: 'pointer',
                backgroundColor: dragOver ? '#eff6ff' : '#f8fafc',
                transition: 'all 0.2s ease',
              }}
            >
              <Upload
                size={28}
                style={{
                  color: dragOver ? '#3b82f6' : '#94a3b8',
                  margin: '0 auto 8px',
                }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  fontWeight: '600',
                  color: '#475569',
                }}
              >
                Click to upload or drag &amp; drop
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>
                PDF, DOC, or DOCX • Max 10 MB
              </p>
              <p style={{ margin: '8px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                <strong>Please upload a revocation letter</strong>
              </p>
            </div>
          ) : (
            <div
              style={{
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#86efac',
                borderRadius: '10px',
                padding: '14px 16px',
                backgroundColor: '#f0fdf4',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <FileText size={22} style={{ color: '#16a34a', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: '13px',
                    fontWeight: '700',
                    color: '#166534',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {file.name}
                </p>
                <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#16a34a' }}>
                  {formatBytes(file.size)} •{' '}
                  {file.type.split('/').pop()?.toUpperCase() || 'FILE'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                disabled={isSubmitting}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: '#fca5a5',
                  backgroundColor: '#ffffff',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                }}
                aria-label="Remove file"
              >
                <X size={14} style={{ color: '#dc2626' }} />
              </button>
            </div>
          )}

          {error && (
            <div
              style={{
                marginTop: '12px',
                backgroundColor: '#fef2f2',
                borderRadius: '8px',
                padding: '10px 12px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#fecaca',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={14} style={{ color: '#dc2626' }} />
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  fontWeight: '600',
                  color: '#991b1b',
                }}
              >
                {error}
              </p>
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
            borderTopWidth: '1px',
            borderTopStyle: 'solid',
            borderTopColor: '#e2e8f0',
          }}
        >
          <button
            onClick={resetAndClose}
            disabled={isSubmitting}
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
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              opacity: isSubmitting ? 0.5 : 1,
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !file}
            type="button"
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: isSubmitting || !file ? '#94a3b8' : '#2563eb',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              borderWidth: '0',
              cursor: isSubmitting || !file ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {isSubmitting && (
              <Loader2
                size={14}
                style={{ animation: 'spin 1s linear infinite' }}
              />
            )}
            <CheckCircle2 size={14} />
            Submit Revocation Request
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