// DocumentArchiveTable.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  FileText,
  User,
  Download,
  Eye,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Hash,
  Calendar,
  ShieldCheck,
  X,
  AlertCircle,
  Paperclip,
  RotateCcw,
} from 'lucide-react';
import {
  getDocumentArchive,
  downloadArchivedDocument,
  getDocumentBlobUrl,
  downloadRevocationLetter,
  getRevocationLetterBlobUrl,
  type ServiceRequest,
  type ArchiveResponse,
} from '@/services/service-requests.service';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REVOKED', label: 'Revoked' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'PENDING_REVOCATION', label: 'Pending Revocation' },
];

// Document Preview Modal Component
interface PreviewModalProps {
  open: boolean;
  onClose: () => void;
  onDownload: () => void;
  downloading: boolean;
  documentUrl: string | null;
  mimeType: string | null;
  fileName: string | null;
  loading: boolean;
  error: string | null;
  title?: string;
  isRevocationLetter?: boolean;
}

function DocumentPreviewModal({
  open,
  onClose,
  onDownload,
  downloading,
  documentUrl,
  mimeType,
  fileName,
  loading,
  error,
  title = 'Document Preview',
  isRevocationLetter = false,
}: PreviewModalProps) {
  if (!open) return null;

  const isPdf = mimeType?.includes('pdf');
  const isImage = mimeType?.startsWith('image/');
  const isWord =
    mimeType?.includes('msword') ||
    mimeType?.includes('wordprocessingml.document');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          position: 'relative',
          width: '90%',
          maxWidth: '1200px',
          height: '90vh',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 24px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: isRevocationLetter ? '#fdf2f8' : '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: isRevocationLetter ? '#fce7f3' : '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isRevocationLetter ? (
                <Paperclip size={20} style={{ color: '#9d174d' }} />
              ) : (
                <Eye size={20} style={{ color: '#1d4ed8' }} />
              )}
            </div>
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0f172a',
                }}
              >
                {title}
              </h3>
              <p
                style={{
                  margin: '2px 0 0 0',
                  fontSize: '13px',
                  color: '#64748b',
                  fontFamily: 'monospace',
                  maxWidth: '400px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {fileName || 'Loading...'}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Download Button in Header */}
            {!loading && !error && documentUrl && (
              <button
                onClick={onDownload}
                disabled={downloading}
                type="button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 20px',
                  borderRadius: '8px',
                  backgroundColor: downloading ? '#6b7280' : isRevocationLetter ? '#9d174d' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: downloading ? 'not-allowed' : 'pointer',
                  opacity: downloading ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                }}
              >
                {downloading ? (
                  <Loader2
                    size={15}
                    style={{ animation: 'spin 1s linear infinite' }}
                  />
                ) : (
                  <Download size={15} />
                )}
                {downloading ? 'Downloading...' : 'Download'}
              </button>
            )}
            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#f1f5f9',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#e2e8f0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f1f5f9';
              }}
            >
              <X size={18} style={{ color: '#64748b' }} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div
          style={{
            flex: 1,
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#f1f5f9',
          }}
        >
          {loading && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <Loader2
                size={40}
                style={{
                  color: isRevocationLetter ? '#ec4899' : '#3b82f6',
                  animation: 'spin 1s linear infinite',
                }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#64748b',
                }}
              >
                Loading {isRevocationLetter ? 'revocation letter' : 'document'}...
              </p>
            </div>
          )}

          {error && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '16px',
                padding: '40px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AlertCircle size={32} style={{ color: '#dc2626' }} />
              </div>
              <div>
                <h4
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '16px',
                    fontWeight: '700',
                    color: '#991b1b',
                  }}
                >
                  Failed to Load {isRevocationLetter ? 'Revocation Letter' : 'Document'}
                </h4>
                <p
                  style={{
                    margin: 0,
                    fontSize: '14px',
                    color: '#64748b',
                    maxWidth: '400px',
                  }}
                >
                  {error}
                </p>
              </div>
            </div>
          )}

          {/* PDF Preview */}
          {!loading && !error && documentUrl && isPdf && (
            <iframe
              src={documentUrl}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
              }}
              title={isRevocationLetter ? 'Revocation Letter Preview' : 'Document Preview'}
            />
          )}

          {/* Image Preview */}
          {!loading && !error && documentUrl && isImage && (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                overflow: 'auto',
              }}
            >
              <img
                src={documentUrl}
                alt={fileName || 'Document'}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
              />
            </div>
          )}

          {/* Word Document */}
          {!loading && !error && documentUrl && isWord && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '20px',
                padding: '40px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '16px',
                  backgroundColor: isRevocationLetter ? '#fce7f3' : '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={40} style={{ color: isRevocationLetter ? '#9d174d' : '#1d4ed8' }} />
              </div>
              <div>
                <h4
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#0f172a',
                  }}
                >
                  Word Document
                </h4>
                <p
                  style={{
                    margin: '0 0 20px 0',
                    fontSize: '14px',
                    color: '#64748b',
                    maxWidth: '400px',
                  }}
                >
                  Word documents cannot be previewed directly in the browser.
                  Please use the Download button above to save and view it.
                </p>
              </div>
            </div>
          )}

          {/* Other file types */}
          {!loading && !error && documentUrl && !isPdf && !isImage && !isWord && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '20px',
                padding: '40px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '16px',
                  backgroundColor: '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={40} style={{ color: '#64748b' }} />
              </div>
              <div>
                <h4
                  style={{
                    margin: '0 0 8px 0',
                    fontSize: '18px',
                    fontWeight: '700',
                    color: '#0f172a',
                  }}
                >
                  Preview Not Available
                </h4>
                <p
                  style={{
                    margin: '0 0 20px 0',
                    fontSize: '14px',
                    color: '#64748b',
                    maxWidth: '400px',
                  }}
                >
                  This file type cannot be previewed in the browser. Please use
                  the Download button above to save and view it.
                </p>
              </div>
            </div>
          )}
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

export default function DocumentArchiveTable() {
  const [data, setData] = useState<ArchiveResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  // Preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [previewRequestId, setPreviewRequestId] = useState<string | null>(null);
  const [previewIsRevocationLetter, setPreviewIsRevocationLetter] = useState(false);

  // Download loading state
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingRevocationId, setDownloadingRevocationId] = useState<string | null>(null);
  const [modalDownloading, setModalDownloading] = useState(false);

  const loadArchive = async () => {
    setLoading(true);
    try {
      const result = await getDocumentArchive({
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        pageSize: 25,
      });
      setData(result);
    } catch (err) {
      console.error('Failed to load document archive:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArchive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      loadArchive();
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Cleanup preview URL on unmount or when modal closes
  useEffect(() => {
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const items = data?.items || [];
  const pagination = data?.pagination;

  // Count items with revocation letters
  const revocationLetterCount = items.filter((i) => i.revocation_letter_name).length;

  const handleDownload = async (req: ServiceRequest) => {
    setDownloadingId(req.id);
    try {
      await downloadArchivedDocument(req.id, req.generated_file_name || undefined);
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download document. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadRevocationLetter = async (req: ServiceRequest) => {
    setDownloadingRevocationId(req.id);
    try {
      await downloadRevocationLetter(req.id, req.revocation_letter_name || undefined);
    } catch (err) {
      console.error('Download revocation letter failed:', err);
      alert('Failed to download revocation letter. Please try again.');
    } finally {
      setDownloadingRevocationId(null);
    }
  };

  const handleModalDownload = async () => {
    if (!previewRequestId) return;
    setModalDownloading(true);
    try {
      if (previewIsRevocationLetter) {
        await downloadRevocationLetter(previewRequestId, previewFileName || undefined);
      } else {
        await downloadArchivedDocument(previewRequestId, previewFileName || undefined);
      }
    } catch (err) {
      console.error('Download failed:', err);
      alert('Failed to download. Please try again.');
    } finally {
      setModalDownloading(false);
    }
  };

  const handleView = async (req: ServiceRequest) => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewMimeType(null);
    setPreviewFileName(req.generated_file_name || 'document');
    setPreviewRequestId(req.id);
    setPreviewIsRevocationLetter(false);
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewOpen(true);

    try {
      const { url, mimeType, fileName } = await getDocumentBlobUrl(req.id);
      setPreviewUrl(url);
      setPreviewMimeType(mimeType);
      setPreviewFileName(fileName);
    } catch (err: any) {
      console.error('Failed to load document for preview:', err);
      setPreviewError(err?.message || 'Failed to load document. Please try again.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleViewRevocationLetter = async (req: ServiceRequest) => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewMimeType(null);
    setPreviewFileName(req.revocation_letter_name || 'revocation-letter');
    setPreviewRequestId(req.id);
    setPreviewIsRevocationLetter(true);
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewOpen(true);

    try {
      const { url, mimeType, fileName } = await getRevocationLetterBlobUrl(req.id);
      setPreviewUrl(url);
      setPreviewMimeType(mimeType);
      setPreviewFileName(fileName);
    } catch (err: any) {
      console.error('Failed to load revocation letter for preview:', err);
      setPreviewError(err?.message || 'Failed to load revocation letter. Please try again.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setPreviewMimeType(null);
    setPreviewFileName(null);
    setPreviewRequestId(null);
    setPreviewIsRevocationLetter(false);
    setPreviewError(null);
    setModalDownloading(false);
  };

  const cardStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const iconBoxStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    flexShrink: 0,
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string }> = {
      APPROVED: { bg: '#dcfce7', color: '#166534' },
      COMPLETED: { bg: '#dcfce7', color: '#166534' },
      REJECTED: { bg: '#fee2e2', color: '#991b1b' },
      REVOKED: { bg: '#fce7f3', color: '#9d174d' },
      PENDING: { bg: '#fef3c7', color: '#92400e' },
      PENDING_HR_HEAD: { bg: '#e0e7ff', color: '#4338ca' },
      PENDING_REVOCATION: { bg: '#fce7f3', color: '#9d174d' },
    };
    const style = styles[status] || styles.APPROVED;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '5px 12px',
          borderRadius: '9999px',
          backgroundColor: style.bg,
          fontSize: '11px',
          fontWeight: '700',
          color: style.color,
        }}
      >
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const formatDateTime = (d?: string) => {
    if (!d) return '-';
    try {
      return new Date(d).toLocaleString('en-US', {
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

  return (
    <div>
      {/* Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr 1fr',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <FileText size={22} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Total Archived
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {pagination?.total ?? 0}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <ShieldCheck size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Active Documents
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {items.filter((i) => i.status === 'COMPLETED' || i.status === 'APPROVED').length}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fce7f3' }}>
            <RotateCcw size={22} style={{ color: '#9d174d' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Revoked
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {items.filter((i) => i.status === 'REVOKED').length}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fdf2f8' }}>
            <Paperclip size={22} style={{ color: '#ec4899' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              With Letters
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {revocationLetterCount}
            </h2>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#e2e8f0',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          <Filter size={16} style={{ color: '#000000' }} />
          <h3
            style={{
              fontSize: '16px',
              fontWeight: '700',
              color: '#000000',
              margin: 0,
            }}
          >
            Search &amp; Filter Archive
          </h3>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, position: 'relative', minWidth: '240px' }}>
            <Search
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
              size={16}
            />
            <input
              type="text"
              placeholder="Search by employee, reference, document number, or file name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 40px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#000000',
                outline: 'none',
                backgroundColor: '#ffffff',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            style={{
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
              fontWeight: '500',
              color: '#000000',
              outline: 'none',
              backgroundColor: '#ffffff',
              minWidth: '200px',
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '12px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {[
                  'Reference',
                  'Employee',
                  'Service',
                  'Document #',
                  'Status',
                  'Generated',
                  'Revocation Letter',
                  'Actions',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '14px 16px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <Loader2
                      size={24}
                      style={{
                        color: '#6b7280',
                        animation: 'spin 1s linear infinite',
                      }}
                    />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      padding: '48px 20px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#64748b',
                    }}
                  >
                    No archived documents found
                  </td>
                </tr>
              ) : (
                items.map((req) => {
                  const employee = req.employees_service_requests_employee_idToemployees;
                  const isDownloading = downloadingId === req.id;
                  const isDownloadingRevocation = downloadingRevocationId === req.id;
                  const hasRevocationLetter = !!req.revocation_letter_name;

                  return (
                    <tr
                      key={req.id}
                      style={{
                        borderBottomWidth: '1px',
                        borderBottomStyle: 'solid',
                        borderBottomColor: '#e2e8f0',
                        transition: 'background-color 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#1f2937',
                          }}
                        >
                          {req.request_reference || '-'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                            <User size={14} style={{ color: '#1d4ed8' }} />
                          </div>
                          <div>
                            <p
                              style={{
                                margin: 0,
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#1f2937',
                              }}
                            >
                              {employee?.full_name || '-'}
                            </p>
                            <p
                              style={{
                                margin: '2px 0 0 0',
                                fontSize: '11px',
                                color: '#64748b',
                              }}
                            >
                              {employee?.employee_code || '-'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '6px',
                            backgroundColor: '#eff6ff',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#2563eb',
                          }}
                        >
                          {req.service_types?.name || '-'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#1f2937',
                          }}
                        >
                          {req.document_number || '-'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 16px' }}>{getStatusBadge(req.status)}</td>

                      <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={12} />
                          {formatDateTime(req.generated_at)}
                        </div>
                      </td>

                      {/* Revocation Letter Column */}
                      <td style={{ padding: '14px 16px' }}>
                        {hasRevocationLetter ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 10px',
                                borderRadius: '6px',
                                backgroundColor: '#fdf2f8',
                                border: '1px solid #fbcfe8',
                              }}
                            >
                              <Paperclip size={12} style={{ color: '#9d174d' }} />
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: '600',
                                  color: '#9d174d',
                                  maxWidth: '100px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={req.revocation_letter_name || ''}
                              >
                                {req.revocation_letter_name}
                              </span>
                            </div>
                            {/* View Revocation Letter */}
                            <button
                              onClick={() => handleViewRevocationLetter(req)}
                              type="button"
                              title="View Revocation Letter"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '28px',
                                height: '28px',
                                borderRadius: '6px',
                                backgroundColor: '#fce7f3',
                                color: '#9d174d',
                                borderWidth: '0',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#fbcfe8';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#fce7f3';
                              }}
                            >
                              <Eye size={14} />
                            </button>
                            {/* Download Revocation Letter */}
                            <button
                              onClick={() => handleDownloadRevocationLetter(req)}
                              type="button"
                              title="Download Revocation Letter"
                              disabled={isDownloadingRevocation}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '28px',
                                height: '28px',
                                borderRadius: '6px',
                                backgroundColor: isDownloadingRevocation ? '#e2e8f0' : '#fdf2f8',
                                color: isDownloadingRevocation ? '#94a3b8' : '#ec4899',
                                borderWidth: '0',
                                cursor: isDownloadingRevocation ? 'not-allowed' : 'pointer',
                                transition: 'all 0.2s ease',
                              }}
                              onMouseEnter={(e) => {
                                if (!isDownloadingRevocation) {
                                  e.currentTarget.style.backgroundColor = '#fce7f3';
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isDownloadingRevocation) {
                                  e.currentTarget.style.backgroundColor = '#fdf2f8';
                                }
                              }}
                            >
                              {isDownloadingRevocation ? (
                                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                              ) : (
                                <Download size={14} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                            —
                          </span>
                        )}
                      </td>

                      {/* Actions Column - Generated Document */}
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {/* View Document */}
                          <button
                            onClick={() => handleView(req)}
                            type="button"
                            title="Preview Document"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              backgroundColor: '#dbeafe',
                              color: '#1d4ed8',
                              borderWidth: '0',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#bfdbfe';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#dbeafe';
                            }}
                          >
                            <Eye size={16} />
                          </button>

                          {/* Download Document */}
                          <button
                            onClick={() => handleDownload(req)}
                            type="button"
                            title="Download Document"
                            disabled={isDownloading}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              backgroundColor: isDownloading ? '#e2e8f0' : '#dcfce7',
                              color: isDownloading ? '#94a3b8' : '#16a34a',
                              borderWidth: '0',
                              cursor: isDownloading ? 'not-allowed' : 'pointer',
                              transition: 'all 0.2s ease',
                            }}
                            onMouseEnter={(e) => {
                              if (!isDownloading) {
                                e.currentTarget.style.backgroundColor = '#bbf7d0';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isDownloading) {
                                e.currentTarget.style.backgroundColor = '#dcfce7';
                              }
                            }}
                          >
                            {isDownloading ? (
                              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                            ) : (
                              <Download size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '16px',
            padding: '0 4px',
          }}
        >
          <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
            Showing page {pagination.page} of {pagination.totalPages} • {pagination.total} total
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              type="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 14px',
                borderRadius: '8px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cbd5e1',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '12px',
                fontWeight: '700',
                cursor: page === 1 ? 'not-allowed' : 'pointer',
                opacity: page === 1 ? 0.5 : 1,
              }}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              type="button"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 14px',
                borderRadius: '8px',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#cbd5e1',
                backgroundColor: '#ffffff',
                color: '#1e293b',
                fontSize: '12px',
                fontWeight: '700',
                cursor: page === pagination.totalPages ? 'not-allowed' : 'pointer',
                opacity: page === pagination.totalPages ? 0.5 : 1,
              }}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      <DocumentPreviewModal
        open={previewOpen}
        onClose={handleClosePreview}
        onDownload={handleModalDownload}
        downloading={modalDownloading}
        documentUrl={previewUrl}
        mimeType={previewMimeType}
        fileName={previewFileName}
        loading={previewLoading}
        error={previewError}
        title={previewIsRevocationLetter ? 'Revocation Letter Preview' : 'Document Preview'}
        isRevocationLetter={previewIsRevocationLetter}
      />

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}