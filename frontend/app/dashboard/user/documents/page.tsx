'use client';

import { useEffect, useState, useRef } from 'react';
import {
  getMyDocuments,
  getActiveDocumentTypes,
  uploadMyDocument,
  getPreviewToken,
  getPreviewUrl,
  getDownloadUrl,
} from '@/services/document.service';
import PermissionGuard from '@/components/auth/PermissionGuard';
import {
  FileText,
  Upload,
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
  Loader2,
  Eye,
  Download,
  Plus,
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  AlertTriangle,
  File,
  Image,
  Filter,
} from 'lucide-react';

export default function MyDocumentsPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDocTypeId, setSelectedDocTypeId] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview modal state
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string>('');
  const [previewFileName, setPreviewFileName] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [imageZoom, setImageZoom] = useState(100);
  const [imageRotation, setImageRotation] = useState(0);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [docsData, docTypesData] = await Promise.all([
        getMyDocuments(),
        getActiveDocumentTypes(),
      ]);
      setDocuments(docsData);
      setDocumentTypes(docTypesData);
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpload = async () => {
    if (!selectedDocTypeId || !selectedFile) return;

    setIsSubmitting(true);
    try {
      await uploadMyDocument({
        document_type_id: selectedDocTypeId,
        file: selectedFile,
        document_number: documentNumber || undefined,
        issue_date: issueDate || undefined,
        expiry_date: expiryDate || undefined,
        remarks: remarks || undefined,
      });

      // Reset form and close modal
      setShowUploadModal(false);
      setSelectedDocTypeId('');
      setDocumentNumber('');
      setIssueDate('');
      setExpiryDate('');
      setRemarks('');
      setSelectedFile(null);

      // Reload documents
      loadData();
    } catch (error: any) {
      console.error('Failed to upload:', error);
      alert(error?.response?.data?.message || 'Failed to upload document');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenPreview = async (doc: any) => {
    setPreviewDoc(doc);
    setPreviewUrl(null);
    setDownloadUrl(null);
    setPreviewError(null);
    setImageZoom(100);
    setImageRotation(0);
    setIsLoadingPreview(true);

    try {
      const tokenData = await getPreviewToken(doc.id);
      setPreviewUrl(getPreviewUrl(tokenData.token));
      setDownloadUrl(getDownloadUrl(tokenData.token));
      setPreviewMimeType(tokenData.mimeType);
      setPreviewFileName(tokenData.fileName);
    } catch (error: any) {
      console.error('Failed to load preview:', error);
      setPreviewError(
        error?.response?.data?.message || 'Failed to load document preview',
      );
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleClosePreview = () => {
    setPreviewDoc(null);
    setPreviewUrl(null);
    setDownloadUrl(null);
    setPreviewError(null);
    setPreviewMimeType('');
    setPreviewFileName('');
    setImageZoom(100);
    setImageRotation(0);
  };

  const filteredDocuments = documents.filter((doc) => {
    if (statusFilter === 'all') return true;
    return doc.status === statusFilter.toUpperCase();
  });

  const stats = {
    total: documents.length,
    pending: documents.filter((d) => d.status === 'PENDING').length,
    approved: documents.filter((d) => d.status === 'APPROVED').length,
    rejected: documents.filter((d) => d.status === 'REJECTED').length,
  };

  const isPdf = (mimeType: string) => mimeType === 'application/pdf';
  const isImage = (mimeType: string) => mimeType?.startsWith('image/');
  const isPreviewable = (mimeType: string) => isPdf(mimeType) || isImage(mimeType);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string; icon: any }> = {
      PENDING: { bg: '#fef3c7', color: '#92400e', icon: Clock },
      APPROVED: { bg: '#dcfce7', color: '#166534', icon: CheckCircle },
      REJECTED: { bg: '#fee2e2', color: '#991b1b', icon: XCircle },
    };
    const style = styles[status] || styles.PENDING;
    const Icon = style.icon;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          borderRadius: '9999px',
          backgroundColor: style.bg,
          padding: '5px 12px',
          fontSize: '11px',
          fontWeight: '700',
          color: style.color,
        }}
      >
        <Icon size={12} />
        {status}
      </span>
    );
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.startsWith('image/')) return Image;
    if (mimeType === 'application/pdf') return FileText;
    return File;
  };

  const cardStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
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
  };

  return (
    <PermissionGuard permission="VIEW_OWN_DOCUMENTS">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Page Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div>
            <h1
              style={{
                fontSize: '32px',
                fontWeight: '900',
                color: '#0a0f1a',
                margin: 0,
                marginBottom: '8px',
              }}
            >
              My Documents
            </h1>
            <p
              style={{
                fontSize: '15px',
                color: '#334155',
                fontWeight: '500',
                margin: 0,
              }}
            >
              View, upload, and manage your personal documents
            </p>
          </div>

          <button
            onClick={() => setShowUploadModal(true)}
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              backgroundColor: '#0a0f1a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Plus size={16} />
            Upload Document
          </button>
        </div>

        {/* Stats Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: '16px',
          }}
        >
          <div
            style={{
              ...cardStyle,
              backgroundColor: statusFilter === 'all' ? '#dbeafe' : '#f0f7ff',
            }}
            onClick={() => setStatusFilter('all')}
          >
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
                Total
              </p>
              <h2
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  color: '#000000',
                  margin: '6px 0 0 0',
                }}
              >
                {stats.total}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              backgroundColor: statusFilter === 'pending' ? '#fef3c7' : '#f0f7ff',
            }}
            onClick={() => setStatusFilter('pending')}
          >
            <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
              <Clock size={22} style={{ color: '#d97706' }} />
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
                Pending
              </p>
              <h2
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  color: '#000000',
                  margin: '6px 0 0 0',
                }}
              >
                {stats.pending}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              backgroundColor: statusFilter === 'approved' ? '#dcfce7' : '#f0f7ff',
            }}
            onClick={() => setStatusFilter('approved')}
          >
            <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
              <CheckCircle size={22} style={{ color: '#16a34a' }} />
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
                Approved
              </p>
              <h2
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  color: '#000000',
                  margin: '6px 0 0 0',
                }}
              >
                {stats.approved}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              backgroundColor: statusFilter === 'rejected' ? '#fee2e2' : '#f0f7ff',
            }}
            onClick={() => setStatusFilter('rejected')}
          >
            <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}>
              <XCircle size={22} style={{ color: '#dc2626' }} />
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
                Rejected
              </p>
              <h2
                style={{
                  fontSize: '28px',
                  fontWeight: '800',
                  color: '#000000',
                  margin: '6px 0 0 0',
                }}
              >
                {stats.rejected}
              </h2>
            </div>
          </div>
        </div>

        {/* Documents List */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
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
              {statusFilter === 'all'
                ? 'All Documents'
                : `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Documents`}
            </h3>
            <span
              style={{
                marginLeft: 'auto',
                fontSize: '13px',
                color: '#64748b',
                fontWeight: '500',
              }}
            >
              {filteredDocuments.length}{' '}
              {filteredDocuments.length === 1 ? 'document' : 'documents'}
            </span>
          </div>

          {/* Documents */}
          <div style={{ padding: '16px' }}>
            {isLoading ? (
              <div
                style={{
                  padding: '48px',
                  textAlign: 'center',
                  color: '#64748b',
                }}
              >
                <Loader2
                  size={24}
                  className="animate-spin"
                  style={{ margin: '0 auto 8px' }}
                />
                Loading your documents...
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div
                style={{
                  padding: '48px',
                  textAlign: 'center',
                  color: '#64748b',
                }}
              >
                <FileText
                  size={48}
                  style={{ margin: '0 auto 16px', opacity: 0.3 }}
                />
                <p
                  style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    margin: '0 0 8px 0',
                  }}
                >
                  No documents found
                </p>
                <p
                  style={{
                    fontSize: '13px',
                    margin: '0 0 20px 0',
                  }}
                >
                  {statusFilter === 'all'
                    ? 'Upload your first document to get started'
                    : `You have no ${statusFilter} documents`}
                </p>
                {statusFilter === 'all' && (
                  <button
                    onClick={() => setShowUploadModal(true)}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '8px',
                      backgroundColor: '#0a0f1a',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: '700',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Upload size={14} />
                    Upload Document
                  </button>
                )}
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                  gap: '16px',
                }}
              >
                {filteredDocuments.map((doc) => {
                  const FileIcon = getFileIcon(doc.mime_type);
                  return (
                    <div
                      key={doc.id}
                      style={{
                        padding: '16px',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        backgroundColor: '#f8fafc',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#3b82f6';
                        e.currentTarget.style.boxShadow =
                          '0 4px 12px rgba(59, 130, 246, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          marginBottom: '12px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '8px',
                              backgroundColor: '#e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <FileIcon size={20} style={{ color: '#475569' }} />
                          </div>
                          <div>
                            <p
                              style={{
                                fontSize: '14px',
                                fontWeight: '700',
                                color: '#0f172a',
                                margin: 0,
                              }}
                            >
                              {doc.document_types?.name}
                            </p>
                            <p
                              style={{
                                fontSize: '11px',
                                color: '#64748b',
                                margin: '2px 0 0 0',
                                maxWidth: '180px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {doc.file_name}
                            </p>
                          </div>
                        </div>
                        {getStatusBadge(doc.status)}
                      </div>

                      {/* Document Details */}
                      <div
                        style={{
                          fontSize: '12px',
                          color: '#64748b',
                          marginBottom: '12px',
                        }}
                      >
                        {doc.document_number && (
                          <p style={{ margin: '0 0 4px 0' }}>
                            <span style={{ fontWeight: '600' }}>Number:</span>{' '}
                            {doc.document_number}
                          </p>
                        )}
                        {doc.expiry_date && (
                          <p
                            style={{
                              margin: 0,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Calendar size={12} />
                            Expires:{' '}
                            {new Date(doc.expiry_date).toLocaleDateString()}
                          </p>
                        )}
                        <p style={{ margin: '4px 0 0 0' }}>
                          Uploaded:{' '}
                          {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      {/* Remarks if rejected */}
                      {doc.status === 'REJECTED' && doc.remarks && (
                        <div
                          style={{
                            padding: '8px 10px',
                            backgroundColor: '#fee2e2',
                            borderRadius: '6px',
                            marginBottom: '12px',
                          }}
                        >
                          <p
                            style={{
                              fontSize: '11px',
                              fontWeight: '600',
                              color: '#991b1b',
                              margin: 0,
                            }}
                          >
                            Rejection Reason:
                          </p>
                          <p
                            style={{
                              fontSize: '12px',
                              color: '#991b1b',
                              margin: '4px 0 0 0',
                            }}
                          >
                            {doc.remarks}
                          </p>
                        </div>
                      )}

                      {/* Actions */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          borderTop: '1px solid #e2e8f0',
                          paddingTop: '12px',
                        }}
                      >
                        <button
                          onClick={() => handleOpenPreview(doc)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            borderRadius: '6px',
                            backgroundColor: '#0a0f1a',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: '700',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                          }}
                        >
                          <Eye size={14} />
                          View
                        </button>

                        {doc.status === 'REJECTED' && (
                          <button
                            onClick={() => {
                              setSelectedDocTypeId(doc.document_type_id);
                              setShowUploadModal(true);
                            }}
                            style={{
                              flex: 1,
                              padding: '8px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#3b82f6',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: '700',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                            }}
                          >
                            <Upload size={14} />
                            Re-upload
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================= */}
      {/* UPLOAD MODAL */}
      {/* ========================= */}
      {showUploadModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              width: '500px',
              maxWidth: '90%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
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
                <Upload size={20} color="#3b82f6" />
                Upload Document
              </h3>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedDocTypeId('');
                  setSelectedFile(null);
                  setDocumentNumber('');
                  setIssueDate('');
                  setExpiryDate('');
                  setRemarks('');
                }}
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

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Document Type *</label>
                <select
                  value={selectedDocTypeId}
                  onChange={(e) => setSelectedDocTypeId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Select document type</option>
                  {documentTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} {type.is_mandatory ? '(Required)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>File *</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed #d1d5db',
                    borderRadius: '8px',
                    padding: '24px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    backgroundColor: '#f8fafc',
                    transition: 'all 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#3b82f6';
                    e.currentTarget.style.backgroundColor = '#eff6ff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#d1d5db';
                    e.currentTarget.style.backgroundColor = '#f8fafc';
                  }}
                >
                  {selectedFile ? (
                    <div>
                      <FileText
                        size={32}
                        style={{ color: '#3b82f6', margin: '0 auto 8px' }}
                      />
                      <p
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#0f172a',
                          margin: 0,
                        }}
                      >
                        {selectedFile.name}
                      </p>
                      <p
                        style={{
                          fontSize: '11px',
                          color: '#64748b',
                          margin: '4px 0 0 0',
                        }}
                      >
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB — Click
                        to change
                      </p>
                    </div>
                  ) : (
                    <>
                      <Upload
                        size={32}
                        style={{ color: '#94a3b8', margin: '0 auto 8px' }}
                      />
                      <p
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#475569',
                          margin: 0,
                        }}
                      >
                        Click to select a file
                      </p>
                      <p
                        style={{
                          fontSize: '11px',
                          color: '#94a3b8',
                          margin: '4px 0 0 0',
                        }}
                      >
                        PDF, DOC, DOCX, JPG, PNG (Max 10MB)
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '16px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <label style={labelStyle}>Document Number</label>
                  <input
                    type="text"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder="e.g., ID123456"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Issue Date</label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Expiry Date</label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Remarks</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional notes about this document..."
                  rows={2}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>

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
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedDocTypeId('');
                  setSelectedFile(null);
                  setDocumentNumber('');
                  setIssueDate('');
                  setExpiryDate('');
                  setRemarks('');
                }}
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
                onClick={handleUpload}
                disabled={isSubmitting || !selectedDocTypeId || !selectedFile}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor:
                    isSubmitting || !selectedDocTypeId || !selectedFile
                      ? '#94a3b8'
                      : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor:
                    isSubmitting || !selectedDocTypeId || !selectedFile
                      ? 'not-allowed'
                      : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                Upload
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================= */}
      {/* PREVIEW MODAL */}
      {/* ========================= */}
      {previewDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              width: '900px',
              maxWidth: '95vw',
              height: '85vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 24px',
                borderBottom: '1px solid #e2e8f0',
                backgroundColor: '#0f172a',
              }}
            >
              <div
                style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
              >
                <Eye size={20} color="#3b82f6" />
                <div>
                  <h3
                    style={{
                      fontSize: '16px',
                      fontWeight: '800',
                      color: '#ffffff',
                      margin: 0,
                    }}
                  >
                    {previewDoc.document_types?.name}
                  </h3>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#94a3b8',
                      margin: '2px 0 0 0',
                    }}
                  >
                    {previewFileName || previewDoc.file_name}
                  </p>
                </div>
              </div>

              <div
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                {getStatusBadge(previewDoc.status)}
                <button
                  onClick={handleClosePreview}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} style={{ color: '#94a3b8' }} />
                </button>
              </div>
            </div>

            {/* Viewer Toolbar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                padding: '8px 16px',
                backgroundColor: '#1e293b',
                borderBottom: '1px solid #334155',
                gap: '4px',
              }}
            >
              {isImage(previewMimeType) && (
                <>
                  <button
                    onClick={() => setImageZoom(Math.max(25, imageZoom - 25))}
                    title="Zoom Out"
                    style={{
                      ...actionButtonStyle,
                      border: '1px solid #334155',
                      backgroundColor: 'transparent',
                    }}
                  >
                    <ZoomOut size={14} style={{ color: '#94a3b8' }} />
                  </button>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#94a3b8',
                      minWidth: '40px',
                      textAlign: 'center',
                    }}
                  >
                    {imageZoom}%
                  </span>
                  <button
                    onClick={() => setImageZoom(Math.min(300, imageZoom + 25))}
                    title="Zoom In"
                    style={{
                      ...actionButtonStyle,
                      border: '1px solid #334155',
                      backgroundColor: 'transparent',
                    }}
                  >
                    <ZoomIn size={14} style={{ color: '#94a3b8' }} />
                  </button>
                  <button
                    onClick={() => setImageRotation((imageRotation + 90) % 360)}
                    title="Rotate"
                    style={{
                      ...actionButtonStyle,
                      border: '1px solid #334155',
                      backgroundColor: 'transparent',
                    }}
                  >
                    <RotateCw size={14} style={{ color: '#94a3b8' }} />
                  </button>
                </>
              )}

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download"
                  style={{
                    ...actionButtonStyle,
                    border: '1px solid #334155',
                    backgroundColor: 'transparent',
                    textDecoration: 'none',
                  }}
                >
                  <Download size={14} style={{ color: '#94a3b8' }} />
                </a>
              )}
            </div>

            {/* Document Content */}
            <div
              style={{
                flex: 1,
                backgroundColor: '#1e293b',
                overflow: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
              }}
            >
              {isLoadingPreview ? (
                <div style={{ textAlign: 'center' }}>
                  <Loader2
                    size={32}
                    className="animate-spin"
                    style={{ color: '#64748b', margin: '0 auto 12px' }}
                  />
                  <p
                    style={{
                      fontSize: '13px',
                      color: '#64748b',
                      fontWeight: '500',
                    }}
                  >
                    Loading preview...
                  </p>
                </div>
              ) : previewError ? (
                <div style={{ textAlign: 'center' }}>
                  <AlertTriangle
                    size={48}
                    style={{
                      color: '#f59e0b',
                      margin: '0 auto 12px',
                      opacity: 0.6,
                    }}
                  />
                  <p
                    style={{
                      fontSize: '14px',
                      color: '#f59e0b',
                      fontWeight: '600',
                      margin: '0 0 8px 0',
                    }}
                  >
                    Preview Unavailable
                  </p>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#94a3b8',
                      margin: '0 0 16px 0',
                    }}
                  >
                    {previewError}
                  </p>
                  {downloadUrl && (
                    <a
                      href={downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '10px 24px',
                        borderRadius: '8px',
                        backgroundColor: '#3b82f6',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '700',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <Download size={14} />
                      Download to View
                    </a>
                  )}
                </div>
              ) : previewUrl && isPdf(previewMimeType) ? (
                <iframe
                  src={previewUrl}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                    borderRadius: '4px',
                  }}
                  title="Document Preview"
                />
              ) : previewUrl && isImage(previewMimeType) ? (
                <div
                  style={{
                    overflow: 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                  }}
                >
                  <img
                    src={previewUrl}
                    alt="Document Preview"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '100%',
                      objectFit: 'contain',
                      transform: `scale(${imageZoom / 100}) rotate(${imageRotation}deg)`,
                      transition: 'transform 0.3s ease',
                      borderRadius: '4px',
                    }}
                  />
                </div>
              ) : previewUrl && !isPreviewable(previewMimeType) ? (
                <div style={{ textAlign: 'center' }}>
                  <File
                    size={64}
                    style={{
                      color: '#475569',
                      margin: '0 auto 16px',
                      opacity: 0.4,
                    }}
                  />
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#cbd5e1',
                      margin: '0 0 4px 0',
                    }}
                  >
                    {previewFileName}
                  </p>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#64748b',
                      margin: '0 0 20px 0',
                    }}
                  >
                    This file type cannot be previewed.
                    <br />
                    Please download to view.
                  </p>
                  <a
                    href={downloadUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '10px 24px',
                      borderRadius: '8px',
                      backgroundColor: '#3b82f6',
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: '700',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Download size={14} />
                    Download File
                  </a>
                </div>
              ) : null}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '16px 24px',
                borderTop: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                onClick={handleClosePreview}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#0a0f1a',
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
      )}
    </PermissionGuard>
  );
}