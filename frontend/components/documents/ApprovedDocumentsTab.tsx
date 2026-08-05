// components/documents/ApprovedDocumentsTab.tsx

'use client';

import { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  FileText,
  Download,
  Eye,
  Loader2,
  User,
  Calendar,
  Tag,
  File,
  CheckCircle,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  getApprovedDocuments,
  getDocumentTypes,
  downloadDocument,
  getDocumentPreviewData,
} from '@/services/document.service';

// =========================
// DOCUMENT PREVIEW MODAL
// =========================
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
            backgroundColor: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Eye size={20} style={{ color: '#1d4ed8' }} />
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
                Document Preview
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
                  backgroundColor: downloading ? '#6b7280' : '#0a0f1a',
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
                  color: '#3b82f6',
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
                Loading document...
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
                  Failed to Load Document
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
              title="Document Preview"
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

          {/* Word Document - Cannot preview */}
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
                  backgroundColor: '#dbeafe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={40} style={{ color: '#1d4ed8' }} />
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

          {/* Other file types - Cannot preview */}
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

// =========================
// MAIN COMPONENT
// =========================
export default function ApprovedDocumentsTab() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  // Preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const [modalDownloading, setModalDownloading] = useState(false);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Load document types on mount
  useEffect(() => {
    loadDocumentTypes();
  }, []);

  // Reload documents when search or filter changes
  useEffect(() => {
    loadDocuments();
  }, [debouncedSearch, selectedTypeId]);

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const loadDocumentTypes = async () => {
    try {
      const data = await getDocumentTypes();
      setDocumentTypes((data || []).filter((dt: any) => dt.is_active));
    } catch (error) {
      console.error('Failed to load document types:', error);
    }
  };

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const data = await getApprovedDocuments({
        search: debouncedSearch || undefined,
        document_type_id: selectedTypeId || undefined,
      });
      setDocuments(data || []);
    } catch (error) {
      console.error('Failed to load approved documents:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async (doc: any) => {
    setIsDownloading(doc.id);
    try {
      await downloadDocument(doc.id, doc.file_name);
    } catch (error) {
      console.error('Failed to download document:', error);
      alert('Failed to download document. Please try again.');
    } finally {
      setIsDownloading(null);
    }
  };

  const handleModalDownload = async () => {
    if (!previewDocId) return;
    setModalDownloading(true);
    try {
      await downloadDocument(previewDocId, previewFileName || undefined);
    } catch (error) {
      console.error('Failed to download document:', error);
      alert('Failed to download document. Please try again.');
    } finally {
      setModalDownloading(false);
    }
  };

  const handleViewPreview = async (doc: any) => {
    // Clear previous state
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewMimeType(null);
    setPreviewFileName(doc.file_name || 'document');
    setPreviewDocId(doc.id);
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewOpen(true);

    try {
      const { url, mimeType, fileName } = await getDocumentPreviewData(doc.id);
      setPreviewUrl(url);
      setPreviewMimeType(mimeType);
      setPreviewFileName(fileName);
    } catch (err: any) {
      console.error('Failed to load document for preview:', err);
      setPreviewError(
        err?.message || 'Failed to load document. Please try again.',
      );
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
    setPreviewDocId(null);
    setPreviewError(null);
    setModalDownloading(false);
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedTypeId('');
  };

  const hasActiveFilters = search || selectedTypeId;

  const formatDate = (date: string | null) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const actionButtonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
      }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>
            Approved Documents
          </h2>
          <p style={{ fontSize: '14px', color: '#64748b', margin: '4px 0 0 0' }}>
            Search and view all approved employee documents
          </p>
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 16px',
          backgroundColor: '#dcfce7',
          borderRadius: '8px',
        }}>
          <CheckCircle size={16} color="#16a34a" />
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#16a34a' }}>
            {documents.length} Document{documents.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Filter Pane */}
      <div style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} style={{ color: '#0f172a' }} />
            <h3 style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
              Search & Filter
            </h3>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '6px',
                backgroundColor: '#fee2e2',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <X size={12} />
              Clear Filters
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '12px' }}>
          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              placeholder="Search by employee name, code, file name, or document number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                border: '1px solid #d1d5db',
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

          {/* Document Type Filter */}
          <div style={{ position: 'relative' }}>
            <Tag size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <select
              value={selectedTypeId}
              onChange={(e) => setSelectedTypeId(e.target.value)}
              style={{
                width: '100%',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 40px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#000000',
                outline: 'none',
                backgroundColor: '#ffffff',
                boxSizing: 'border-box',
                appearance: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="">All Document Types</option>
              {documentTypes.map((dt: any) => (
                <option key={dt.id} value={dt.id}>
                  {dt.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Employee', 'Document Type', 'File Name', 'Document No.', 'Uploaded', 'Size', 'Actions'].map((header) => (
                  <th
                    key={header}
                    style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff',
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>
                    <Loader2 size={24} style={{ margin: '0 auto 8px', animation: 'spin 1s linear infinite' }} />
                    Loading documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <FileText size={40} style={{ color: '#cbd5e1', margin: '0 auto 12px' }} />
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '0 0 4px 0' }}>
                      No approved documents found
                    </p>
                    <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                      {hasActiveFilters ? 'Try adjusting your search or filter criteria' : 'Approved documents will appear here'}
                    </p>
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const employee = doc.employees_employee_documents_employee_idToemployees;
                  const docType = doc.document_types;

                  return (
                    <tr
                      key={doc.id}
                      style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      {/* Employee */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            backgroundColor: '#e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#0f172a',
                            flexShrink: 0,
                          }}>
                            {employee?.first_name?.[0]}{employee?.last_name?.[0]}
                          </div>
                          <div>
                            <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                              {employee?.full_name || '—'}
                            </p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>
                              {employee?.employee_code || '—'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Document Type */}
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          backgroundColor: '#eff6ff',
                          color: '#2563eb',
                          fontSize: '11px',
                          fontWeight: '700',
                        }}>
                          {docType?.name || '—'}
                        </span>
                      </td>

                      {/* File Name */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <File size={14} color="#64748b" />
                          <span style={{
                            fontSize: '13px',
                            fontWeight: '500',
                            color: '#1f2937',
                            maxWidth: '200px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}>
                            {doc.file_name || '—'}
                          </span>
                        </div>
                      </td>

                      {/* Document Number */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {doc.document_number || '—'}
                      </td>

                      {/* Upload Date */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {formatDate(doc.created_at)}
                      </td>

                      {/* File Size */}
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {formatFileSize(doc.file_size)}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {/* View/Preview Button */}
                          <button
                            onClick={() => handleViewPreview(doc)}
                            style={{
                              ...actionButtonStyle,
                              backgroundColor: '#dbeafe',
                              borderColor: '#bfdbfe',
                            }}
                            title="Preview Document"
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#bfdbfe';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#dbeafe';
                            }}
                          >
                            <Eye size={16} color="#2563eb" />
                          </button>
                          {/* Download Button */}
                          <button
                            onClick={() => handleDownload(doc)}
                            disabled={isDownloading === doc.id}
                            style={{
                              ...actionButtonStyle,
                              backgroundColor: isDownloading === doc.id ? '#e2e8f0' : '#dcfce7',
                              borderColor: isDownloading === doc.id ? '#cbd5e1' : '#bbf7d0',
                              opacity: isDownloading === doc.id ? 0.7 : 1,
                              cursor: isDownloading === doc.id ? 'not-allowed' : 'pointer',
                            }}
                            title="Download"
                            onMouseEnter={(e) => {
                              if (isDownloading !== doc.id) {
                                e.currentTarget.style.backgroundColor = '#bbf7d0';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (isDownloading !== doc.id) {
                                e.currentTarget.style.backgroundColor = '#dcfce7';
                              }
                            }}
                          >
                            {isDownloading === doc.id ? (
                              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite', color: '#64748b' }} />
                            ) : (
                              <Download size={16} color="#16a34a" />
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