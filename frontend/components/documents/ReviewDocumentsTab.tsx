'use client';

import { useEffect, useState } from 'react';
import {
  getPendingDocuments,
  getDocumentStatistics,
  reviewDocument,
  getEmployeeDocuments,
  getPreviewToken,
  getPreviewUrl,
  getDownloadUrl,
} from '@/services/document.service';
import {
  Clock,
  CheckCircle,
  XCircle,
  FileText,
  Filter,
  Loader2,
  Eye,
  Search,
  User,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  X,
  Image,
  File,
  AlertTriangle,
} from 'lucide-react';

export default function ReviewDocumentsTab() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [statistics, setStatistics] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [search, setSearch] = useState('');

  // Review state
  const [reviewingDoc, setReviewingDoc] = useState<any>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Preview state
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
      const [docsData, statsData] = await Promise.all([
        filter === 'pending'
          ? getPendingDocuments()
          : getEmployeeDocuments({
              status: filter === 'all' ? undefined : filter.toUpperCase(),
            }),
        getDocumentStatistics(),
      ]);
      setDocuments(docsData);
      setStatistics(statsData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter]);

  // Load document preview when reviewingDoc changes
  const handleOpenReview = async (doc: any) => {
    setReviewingDoc(doc);
    setReviewRemarks('');
    setPreviewUrl(null);
    setDownloadUrl(null);
    setPreviewError(null);
    setImageZoom(100);
    setImageRotation(0);
    setIsLoadingPreview(true);

    try {
      const tokenData = await getPreviewToken(doc.id);
      const pUrl = getPreviewUrl(tokenData.token);
      const dUrl = getDownloadUrl(tokenData.token);

      setPreviewUrl(pUrl);
      setDownloadUrl(dUrl);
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

  const handleCloseReview = () => {
    setReviewingDoc(null);
    setReviewRemarks('');
    setPreviewUrl(null);
    setDownloadUrl(null);
    setPreviewError(null);
    setPreviewMimeType('');
    setPreviewFileName('');
    setImageZoom(100);
    setImageRotation(0);
  };

  const handleReview = async (status: 'APPROVED' | 'REJECTED') => {
    if (!reviewingDoc) return;

    setIsSubmitting(true);
    try {
      await reviewDocument(reviewingDoc.id, {
        status,
        remarks: reviewRemarks || undefined,
      });
      handleCloseReview();
      loadData();
    } catch (error: any) {
      console.error('Failed to review:', error);
      alert(error?.response?.data?.message || 'Failed to review document');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredDocuments = documents.filter((doc) => {
    const searchLower = search.toLowerCase();
    const employeeName =
      doc.employees_employee_documents_employee_idToemployees?.full_name || '';
    const docType = doc.document_types?.name || '';
    return (
      employeeName.toLowerCase().includes(searchLower) ||
      docType.toLowerCase().includes(searchLower) ||
      doc.file_name?.toLowerCase().includes(searchLower)
    );
  });

  // Check if MIME type is previewable
  const isPreviewable = (mimeType: string) => {
    return (
      mimeType === 'application/pdf' ||
      mimeType.startsWith('image/')
    );
  };

  const isPdf = (mimeType: string) => mimeType === 'application/pdf';
  const isImage = (mimeType: string) => mimeType.startsWith('image/');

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

  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const iconBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    flexShrink: 0,
  };

  const actionButtonStyle = {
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

  return (
    <>
      <div>
        {/* Statistics Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <div
            style={{
              ...cardStyle,
              cursor: 'pointer',
              backgroundColor: filter === 'all' ? '#dbeafe' : '#f0f7ff',
            }}
            onClick={() => setFilter('all')}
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
                {statistics.total}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              cursor: 'pointer',
              backgroundColor: filter === 'pending' ? '#fef3c7' : '#f0f7ff',
            }}
            onClick={() => setFilter('pending')}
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
                {statistics.pending}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              cursor: 'pointer',
              backgroundColor: filter === 'approved' ? '#dcfce7' : '#f0f7ff',
            }}
            onClick={() => setFilter('approved')}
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
                {statistics.approved}
              </h2>
            </div>
          </div>

          <div
            style={{
              ...cardStyle,
              cursor: 'pointer',
              backgroundColor: filter === 'rejected' ? '#fee2e2' : '#f0f7ff',
            }}
            onClick={() => setFilter('rejected')}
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
                {statistics.rejected}
              </h2>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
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
              Filter Documents
            </h3>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ flex: 1, position: 'relative' }}>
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
                placeholder="Search by employee name, document type, or file name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '40px' }}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as any)}
              style={{ ...inputStyle, width: 'auto', minWidth: '150px' }}
            >
              <option value="all">All Documents</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Documents Table */}
        <div
          style={{
            overflow: 'hidden',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0f172a' }}>
                  {[
                    'Employee',
                    'Document Type',
                    'File',
                    'Uploaded',
                    'Source',
                    'Status',
                    'Actions',
                  ].map((header) => (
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
                    <td
                      colSpan={7}
                      style={{
                        padding: '48px 20px',
                        textAlign: 'center',
                        color: '#64748b',
                      }}
                    >
                      <Loader2
                        size={24}
                        className="animate-spin"
                        style={{ margin: '0 auto 8px' }}
                      />
                      Loading...
                    </td>
                  </tr>
                ) : filteredDocuments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{
                        padding: '48px 20px',
                        textAlign: 'center',
                        color: '#64748b',
                        fontSize: '14px',
                        fontWeight: '500',
                      }}
                    >
                      No documents found
                    </td>
                  </tr>
                ) : (
                  filteredDocuments.map((doc) => {
                    const FileIcon = getFileIcon(doc.mime_type);
                    return (
                      <tr
                        key={doc.id}
                        style={{ borderBottom: '1px solid #e2e8f0' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#dbeafe';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                backgroundColor: '#e2e8f0',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <User size={16} style={{ color: '#64748b' }} />
                            </div>
                            <div>
                              <p
                                style={{
                                  fontSize: '13px',
                                  fontWeight: '600',
                                  color: '#1f2937',
                                  margin: 0,
                                }}
                              >
                                {doc
                                  .employees_employee_documents_employee_idToemployees
                                  ?.full_name || '-'}
                              </p>
                              <p
                                style={{
                                  fontSize: '11px',
                                  color: '#64748b',
                                  margin: 0,
                                }}
                              >
                                {doc
                                  .employees_employee_documents_employee_idToemployees
                                  ?.employee_code || '-'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td
                          style={{
                            padding: '14px 20px',
                            fontSize: '13px',
                            fontWeight: '600',
                            color: '#1f2937',
                          }}
                        >
                          {doc.document_types?.name || '-'}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <FileIcon
                              size={16}
                              style={{ color: '#64748b', flexShrink: 0 }}
                            />
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: '500',
                                color: '#475569',
                                maxWidth: '180px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {doc.file_name}
                            </span>
                          </div>
                        </td>
                        <td
                          style={{
                            padding: '14px 20px',
                            fontSize: '12px',
                            color: '#64748b',
                          }}
                        >
                          {new Date(doc.created_at).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              borderRadius: '9999px',
                              backgroundColor:
                                doc.upload_source === 'HR_ADMIN'
                                  ? '#e0e7ff'
                                  : '#f1f5f9',
                              padding: '5px 12px',
                              fontSize: '11px',
                              fontWeight: '700',
                              color:
                                doc.upload_source === 'HR_ADMIN'
                                  ? '#3730a3'
                                  : '#475569',
                            }}
                          >
                            {doc.upload_source}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          {getStatusBadge(doc.status)}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <button
                              onClick={() => handleOpenReview(doc)}
                              title="Review Document"
                              style={actionButtonStyle}
                            >
                              <Eye size={16} style={{ color: '#2563eb' }} />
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
      </div>

      {/* =============================== */}
      {/* FULL REVIEW MODAL WITH DOCUMENT VIEWER */}
      {/* =============================== */}
      {reviewingDoc && (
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
              width: '1100px',
              maxWidth: '95vw',
              height: '90vh',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
                    Review Document
                  </h3>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#94a3b8',
                      margin: '2px 0 0 0',
                    }}
                  >
                    {reviewingDoc
                      .employees_employee_documents_employee_idToemployees
                      ?.full_name || ''}{' '}
                    — {reviewingDoc.document_types?.name || ''}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {getStatusBadge(reviewingDoc.status)}
                <button
                  onClick={handleCloseReview}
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

            {/* Modal Body — Split View */}
            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 360px',
                overflow: 'hidden',
              }}
            >
              {/* LEFT — Document Viewer */}
              <div
                style={{
                  backgroundColor: '#1e293b',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {/* Viewer Toolbar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 16px',
                    backgroundColor: '#0f172a',
                    borderBottom: '1px solid #334155',
                  }}
                >
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#94a3b8',
                      maxWidth: '300px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {previewFileName || reviewingDoc.file_name}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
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
                </div>

                {/* Document Content Area */}
                <div
                  style={{
                    flex: 1,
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
                        Loading document preview...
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
                    /* PDF Viewer */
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
                    /* Image Viewer */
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
                    /* Non-previewable file */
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
                        This file type cannot be previewed in the browser.
                        <br />
                        Please download to review.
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
              </div>

              {/* RIGHT — Document Details & Review Actions */}
              <div
                style={{
                  borderLeft: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {/* Document Info */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px',
                  }}
                >
                  <p
                    style={{
                      fontSize: '13px',
                      fontWeight: '700',
                      color: '#0f172a',
                      margin: '0 0 16px 0',
                      paddingBottom: '8px',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    Document Details
                  </p>

                  {/* Employee Info */}
                  <div
                    style={{
                      padding: '12px',
                      backgroundColor: '#f8fafc',
                      borderRadius: '8px',
                      marginBottom: '16px',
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
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          backgroundColor: '#0f172a',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '14px',
                          fontWeight: '800',
                          color: '#ffffff',
                        }}
                      >
                        {(
                          reviewingDoc
                            .employees_employee_documents_employee_idToemployees
                            ?.first_name?.[0] || ''
                        ).toUpperCase()}
                        {(
                          reviewingDoc
                            .employees_employee_documents_employee_idToemployees
                            ?.last_name?.[0] || ''
                        ).toUpperCase()}
                      </div>
                      <div>
                        <p
                          style={{
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#0f172a',
                            margin: 0,
                          }}
                        >
                          {reviewingDoc
                            .employees_employee_documents_employee_idToemployees
                            ?.full_name || '-'}
                        </p>
                        <p
                          style={{
                            fontSize: '11px',
                            color: '#64748b',
                            margin: '2px 0 0 0',
                          }}
                        >
                          {reviewingDoc
                            .employees_employee_documents_employee_idToemployees
                            ?.employee_code || '-'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Detail Fields */}
                  {[
                    { label: 'Document Type', value: reviewingDoc.document_types?.name },
                    { label: 'Document Number', value: reviewingDoc.document_number },
                    {
                      label: 'Issue Date',
                      value: reviewingDoc.issue_date
                        ? new Date(reviewingDoc.issue_date).toLocaleDateString()
                        : null,
                    },
                    {
                      label: 'Expiry Date',
                      value: reviewingDoc.expiry_date
                        ? new Date(reviewingDoc.expiry_date).toLocaleDateString()
                        : null,
                    },
                    {
                      label: 'Uploaded',
                      value: new Date(reviewingDoc.created_at).toLocaleString(),
                    },
                    { label: 'Upload Source', value: reviewingDoc.upload_source },
                    {
                      label: 'Uploaded By',
                      value:
                        reviewingDoc
                          .employees_employee_documents_uploaded_by_employee_idToemployees
                          ?.full_name || '-',
                    },
                  ]
                    .filter((field) => field.value)
                    .map((field) => (
                      <div key={field.label} style={{ marginBottom: '12px' }}>
                        <p
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#64748b',
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            margin: '0 0 4px 0',
                          }}
                        >
                          {field.label}
                        </p>
                        <p
                          style={{
                            fontSize: '13px',
                            fontWeight: '600',
                            color: '#0f172a',
                            margin: 0,
                          }}
                        >
                          {field.value}
                        </p>
                      </div>
                    ))}

                  {/* Existing Remarks */}
                  {reviewingDoc.remarks && (
                    <div style={{ marginBottom: '16px' }}>
                      <p
                        style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#64748b',
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          margin: '0 0 4px 0',
                        }}
                      >
                        Existing Remarks
                      </p>
                      <p
                        style={{
                          fontSize: '13px',
                          fontWeight: '500',
                          color: '#475569',
                          margin: 0,
                          padding: '8px 12px',
                          backgroundColor: '#f8fafc',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        {reviewingDoc.remarks}
                      </p>
                    </div>
                  )}

                  {/* Review Remarks Input */}
                  {reviewingDoc.status === 'PENDING' && (
                    <div style={{ marginTop: '16px' }}>
                      <p
                        style={{
                          fontSize: '13px',
                          fontWeight: '700',
                          color: '#0f172a',
                          margin: '0 0 12px 0',
                          paddingBottom: '8px',
                          borderBottom: '1px solid #e2e8f0',
                        }}
                      >
                        Review Decision
                      </p>
                      <label
                        style={{
                          display: 'block',
                          fontSize: '12px',
                          fontWeight: '700',
                          color: '#1e293b',
                          textTransform: 'uppercase',
                          letterSpacing: '0.03em',
                          marginBottom: '8px',
                        }}
                      >
                        Remarks (Optional)
                      </label>
                      <textarea
                        value={reviewRemarks}
                        onChange={(e) => setReviewRemarks(e.target.value)}
                        placeholder="Add review remarks..."
                        rows={3}
                        style={{
                          ...inputStyle,
                          resize: 'vertical',
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {reviewingDoc.status === 'PENDING' && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderTop: '1px solid #e2e8f0',
                      display: 'flex',
                      gap: '12px',
                    }}
                  >
                    <button
                      onClick={() => handleReview('REJECTED')}
                      disabled={isSubmitting}
                      style={{
                        flex: 1,
                        padding: '12px',
                        borderRadius: '8px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '700',
                        border: 'none',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        opacity: isSubmitting ? 0.6 : 1,
                      }}
                    >
                      {isSubmitting ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <XCircle size={16} />
                      )}
                      Reject
                    </button>

                    <button
                      onClick={() => handleReview('APPROVED')}
                      disabled={isSubmitting}
                      style={{
                        flex: 1,
                        padding: '12px',
                        borderRadius: '8px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '700',
                        border: 'none',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        opacity: isSubmitting ? 0.6 : 1,
                      }}
                    >
                      {isSubmitting ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <CheckCircle size={16} />
                      )}
                      Approve
                    </button>
                  </div>
                )}

                {/* Already reviewed — show close only */}
                {reviewingDoc.status !== 'PENDING' && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderTop: '1px solid #e2e8f0',
                    }}
                  >
                    <button
                      onClick={handleCloseReview}
                      style={{
                        width: '100%',
                        padding: '12px',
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
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}