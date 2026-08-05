// MyDocumentsTable.tsx
'use client';

import { useState } from 'react';
import {
  Search,
  FileText,
  Download,
  Eye,
  RotateCcw,
  Calendar,
  CheckCircle,
  Loader2,
  X,
  AlertCircle,
  Clock,
  PlusCircle,
  ShieldAlert,
} from 'lucide-react';
import type { ServiceRequest } from '@/services/service-requests.service';
import {
  downloadDocument,
  getPreviewUrl,
  revokeBlobUrl,
} from '@/services/document-generator.service';

interface MyDocumentsTableProps {
  documents: ServiceRequest[];
  loading: boolean;
  onRevoke: (document: ServiceRequest) => void;
  /**
   * Optional: called when the user clicks "Request New" on an expired
   * document whose service type does NOT require revocation-before-reissue.
   * The parent should switch to the Available Services tab and pre-select
   * the same service type so the request modal opens for it.
   */
  onRequestNew?: (serviceTypeId: string) => void;
}

export default function MyDocumentsTable({
  documents,
  loading,
  onRevoke,
  onRequestNew,
}: MyDocumentsTableProps) {
  const [search, setSearch] = useState('');
  const [previewDoc, setPreviewDoc] = useState<ServiceRequest | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const filteredDocuments = documents.filter(
    (doc) =>
      search === '' ||
      doc.service_types?.name?.toLowerCase().includes(search.toLowerCase()) ||
      doc.document_number?.toLowerCase().includes(search.toLowerCase()) ||
      doc.request_reference?.toLowerCase().includes(search.toLowerCase()),
  );

  const isExpired = (validTo: string | undefined) => {
    if (!validTo) return false;
    return new Date(validTo) < new Date();
  };

  const isExpiringSoon = (validTo: string | undefined) => {
    if (!validTo) return false;
    const expiryDate = new Date(validTo);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiryDate <= thirtyDaysFromNow && expiryDate > new Date();
  };

  const handleDownload = async (doc: ServiceRequest) => {
    if (!doc.generated_file_path) return;
    setDownloadingId(doc.id);
    setDownloadError(null);
    try {
      await downloadDocument(doc.id);
    } catch (error: any) {
      console.error('Download failed:', error);
      setDownloadError(
        error?.response?.data?.message ||
          'Failed to download document. Please try again.',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePreview = async (doc: ServiceRequest) => {
    if (!doc.generated_file_path) return;
    setPreviewDoc(doc);
    setPreviewLoading(true);
    setPreviewUrl(null);
    setPreviewError(null);
    try {
      const url = await getPreviewUrl(doc.id);
      setPreviewUrl(url);
    } catch (error: any) {
      console.error('Preview failed:', error);
      setPreviewError(
        error?.response?.data?.message ||
          'Failed to load document preview. Please try again.',
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClosePreview = () => {
    if (previewUrl) {
      revokeBlobUrl(previewUrl);
      setPreviewUrl(null);
    }
    setPreviewDoc(null);
    setPreviewLoading(false);
    setPreviewError(null);
  };

  // ──────────── Styles (longhand borders only) ────────────
  const actionButtonStyle: React.CSSProperties = {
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
    transition: 'all 0.2s ease',
  };

  const searchWrapperStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const emptyStateStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
    padding: '60px',
    textAlign: 'center',
  };

  return (
    <div>
      {/* Download error banner */}
      {downloadError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: '#fecaca',
            marginBottom: '16px',
          }}
        >
          <AlertCircle
            size={16}
            style={{ color: '#dc2626', flexShrink: 0 }}
          />
          <p style={{ margin: 0, fontSize: '13px', color: '#dc2626' }}>
            {downloadError}
          </p>
          <button
            onClick={() => setDownloadError(null)}
            type="button"
            style={{
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'center',
              background: 'none',
              borderWidth: '0',
              cursor: 'pointer',
            }}
          >
            <X size={14} style={{ color: '#dc2626' }} />
          </button>
        </div>
      )}

      {/* Search */}
      <div style={searchWrapperStyle}>
        <div style={{ position: 'relative' }}>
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
            placeholder="Search your documents..."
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
      </div>

      {/* Documents List */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center' }}>
          <Loader2
            size={32}
            style={{
              color: '#6b7280',
              animation: 'spin 1s linear infinite',
              margin: '0 auto',
            }}
          />
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div style={emptyStateStyle}>
          <FileText
            size={48}
            style={{ color: '#cbd5e1', margin: '0 auto 16px' }}
          />
          <p
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#64748b',
              margin: 0,
            }}
          >
            No documents yet
          </p>
          <p
            style={{
              fontSize: '13px',
              color: '#94a3b8',
              marginTop: '8px',
            }}
          >
            Request a service to receive your first document
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredDocuments.map((doc) => {
            const expired = isExpired(doc.valid_to || undefined);
            const expiringSoon = isExpiringSoon(doc.valid_to || undefined);
            const hasFile = !!doc.generated_file_path;
            const isDownloading = downloadingId === doc.id;
            const isPendingRevocation = doc.status === 'PENDING_REVOCATION';
            const isRevoked = doc.status === 'REVOKED';

            const requiresRevokeFirst =
              doc.service_types?.requires_previous_revocation === true;

            const canRevoke =
              requiresRevokeFirst &&
              !isRevoked &&
              !isPendingRevocation &&
              !expired;

            const handleRequestNewClick = () => {
              const serviceTypeId =
                doc.service_type_id || doc.service_types?.id || '';
              if (!serviceTypeId) return;

              if (onRequestNew) {
                onRequestNew(serviceTypeId);
                return;
              }

              window.dispatchEvent(
                new CustomEvent('request-new-document', {
                  detail: { serviceTypeId },
                }),
              );
            };

            return (
              <div
                key={doc.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderWidth: '1px',
                  borderStyle: 'solid',
                  borderColor: expired
                    ? '#fecaca'
                    : expiringSoon
                      ? '#fed7aa'
                      : isPendingRevocation
                        ? '#fde68a'
                        : isRevoked
                          ? '#fbcfe8'
                          : '#e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow =
                    '0 4px 12px rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow =
                    '0 1px 3px rgba(0,0,0,0.06)';
                }}
              >
                {/* Top row: icon + identity + actions */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '10px',
                      backgroundColor: expired
                        ? '#fee2e2'
                        : isPendingRevocation
                          ? '#fef3c7'
                          : isRevoked
                            ? '#fdf2f8'
                            : hasFile
                              ? '#dcfce7'
                              : '#dbeafe',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <FileText
                      size={22}
                      style={{
                        color: expired
                          ? '#dc2626'
                          : isPendingRevocation
                            ? '#d97706'
                            : isRevoked
                              ? '#9d174d'
                              : hasFile
                                ? '#16a34a'
                                : '#1d4ed8',
                      }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '4px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <h4
                        style={{
                          margin: 0,
                          fontSize: '15px',
                          fontWeight: '700',
                          color: '#0f172a',
                        }}
                      >
                        {doc.service_types?.name}
                      </h4>

                      {expired && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#fee2e2',
                            color: '#dc2626',
                            fontSize: '10px',
                            fontWeight: '700',
                          }}
                        >
                          EXPIRED
                        </span>
                      )}

                      {expiringSoon && !expired && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#fed7aa',
                            color: '#c2410c',
                            fontSize: '10px',
                            fontWeight: '700',
                          }}
                        >
                          EXPIRING SOON
                        </span>
                      )}

                      {isRevoked && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#fce7f3',
                            color: '#9d174d',
                            fontSize: '10px',
                            fontWeight: '700',
                          }}
                        >
                          REVOKED
                        </span>
                      )}

                      {isPendingRevocation && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            backgroundColor: '#fef3c7',
                            color: '#92400e',
                            fontSize: '10px',
                            fontWeight: '700',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Clock size={10} />
                          REVOCATION PENDING HR REVIEW
                        </span>
                      )}

                      {hasFile &&
                        !isPendingRevocation &&
                        !isRevoked &&
                        !expired && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              backgroundColor: '#dcfce7',
                              color: '#16a34a',
                              fontSize: '10px',
                              fontWeight: '700',
                            }}
                          >
                            PDF READY
                          </span>
                        )}

                      {!hasFile &&
                        !isPendingRevocation &&
                        !isRevoked &&
                        !expired && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              backgroundColor: '#fef3c7',
                              color: '#92400e',
                              fontSize: '10px',
                              fontWeight: '700',
                            }}
                          >
                            PROCESSING
                          </span>
                        )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        <strong>Ref:</strong> {doc.request_reference}
                      </span>
                      {doc.document_number && (
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          <strong>Doc #:</strong> {doc.document_number}
                        </span>
                      )}
                      {doc.valid_to && (
                        <span
                          style={{
                            fontSize: '12px',
                            color: expired
                              ? '#dc2626'
                              : expiringSoon
                                ? '#c2410c'
                                : '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Calendar size={12} />
                          Valid until:{' '}
                          {new Date(doc.valid_to).toLocaleDateString()}
                        </span>
                      )}
                      {!doc.valid_to && !isRevoked && (
                        <span
                          style={{
                            fontSize: '12px',
                            color: '#16a34a',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <CheckCircle size={12} /> No expiry
                        </span>
                      )}
                      {doc.completed_at && (
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          <strong>Issued:</strong>{' '}
                          {new Date(doc.completed_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {isPendingRevocation && doc.revocation_letter_name && (
                      <p
                        style={{
                          margin: '6px 0 0 0',
                          fontSize: '11px',
                          color: '#92400e',
                        }}
                      >
                        Letter submitted: {doc.revocation_letter_name}
                      </p>
                    )}

                    {isRevoked && (
                      <p
                        style={{
                          margin: '6px 0 0 0',
                          fontSize: '11px',
                          color: '#9d174d',
                        }}
                      >
                        This document has been revoked and is no longer
                        active.
                      </p>
                    )}
                  </div>

                  {/* Action buttons — hidden on expired rows */}
                  {!expired && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexShrink: 0,
                      }}
                    >
                      {hasFile && !isRevoked && (
                        <>
                          <button
                            onClick={() => handlePreview(doc)}
                            title="Preview Document"
                            type="button"
                            style={actionButtonStyle}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#eff6ff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#ffffff';
                            }}
                          >
                            <Eye size={16} style={{ color: '#2563eb' }} />
                          </button>
                          <button
                            onClick={() => handleDownload(doc)}
                            title="Download PDF"
                            disabled={isDownloading}
                            type="button"
                            style={{
                              ...actionButtonStyle,
                              backgroundColor: '#0f172a',
                              borderColor: '#0f172a',
                              opacity: isDownloading ? 0.6 : 1,
                              cursor: isDownloading
                                ? 'not-allowed'
                                : 'pointer',
                            }}
                          >
                            {isDownloading ? (
                              <Loader2
                                size={16}
                                style={{
                                  color: '#ffffff',
                                  animation: 'spin 1s linear infinite',
                                }}
                              />
                            ) : (
                              <Download
                                size={16}
                                style={{ color: '#ffffff' }}
                              />
                            )}
                          </button>
                        </>
                      )}

                      {canRevoke && (
                        <button
                          onClick={() => onRevoke(doc)}
                          title="Request Revocation"
                          type="button"
                          style={{
                            ...actionButtonStyle,
                            backgroundColor: '#fffbeb',
                            borderColor: '#fde68a',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor =
                              '#fef3c7';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor =
                              '#fffbeb';
                          }}
                        >
                          <RotateCcw
                            size={16}
                            style={{ color: '#d97706' }}
                          />
                        </button>
                      )}

                      {isPendingRevocation && (
                        <div
                          title="Revocation pending HR review"
                          style={{
                            ...actionButtonStyle,
                            backgroundColor: '#fef3c7',
                            borderColor: '#fde68a',
                            cursor: 'default',
                          }}
                        >
                          <Clock
                            size={16}
                            style={{ color: '#d97706' }}
                          />
                        </div>
                      )}

                      {isRevoked && (
                        <div
                          title="This document has been revoked"
                          style={{
                            ...actionButtonStyle,
                            backgroundColor: '#fdf2f8',
                            borderColor: '#fbcfe8',
                            cursor: 'default',
                          }}
                        >
                          <RotateCcw
                            size={16}
                            style={{ color: '#9d174d', opacity: 0.6 }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* EXPIRED-STATE PROMPT */}
                {expired && !isRevoked && (
                  <div
                    style={{
                      marginTop: '4px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      borderWidth: '1px',
                      borderStyle: 'solid',
                      borderColor: '#fecaca',
                      backgroundColor: '#fef2f2',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '8px',
                        backgroundColor: '#fee2e2',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <ShieldAlert
                        size={18}
                        style={{ color: '#dc2626' }}
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: '220px' }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#991b1b',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                        }}
                      >
                        This Document Is No Longer Valid
                      </p>
                      <p
                        style={{
                          margin: '2px 0 0 0',
                          fontSize: '13px',
                          color: '#7f1d1d',
                          fontWeight: '500',
                        }}
                      >
                        {requiresRevokeFirst
                          ? 'Please revoke this document before requesting a new one.'
                          : 'Please request a new document to replace it.'}
                      </p>
                    </div>

                    {requiresRevokeFirst ? (
                      <button
                        onClick={() => onRevoke(doc)}
                        type="button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          backgroundColor: '#dc2626',
                          color: '#ffffff',
                          fontSize: '12px',
                          fontWeight: '700',
                          borderWidth: '0',
                          cursor: 'pointer',
                        }}
                      >
                        <RotateCcw size={14} />
                        Revoke Now
                      </button>
                    ) : (
                      <button
                        onClick={handleRequestNewClick}
                        type="button"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          backgroundColor: '#1d4ed8',
                          color: '#ffffff',
                          fontSize: '12px',
                          fontWeight: '700',
                          borderWidth: '0',
                          cursor: 'pointer',
                        }}
                      >
                        <PlusCircle size={14} />
                        Request New Document
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal — unchanged */}
      {previewDoc && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.6)',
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
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 24px',
                borderBottomWidth: '1px',
                borderBottomStyle: 'solid',
                borderBottomColor: '#e2e8f0',
                backgroundColor: '#0f172a',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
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
                    {previewDoc.service_types?.name}
                  </h3>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#94a3b8',
                      margin: '2px 0 0 0',
                    }}
                  >
                    {previewDoc.request_reference} •{' '}
                    {previewDoc.generated_file_name || 'document.pdf'}
                  </p>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <button
                  onClick={() => handleDownload(previewDoc)}
                  title="Download"
                  disabled={downloadingId === previewDoc.id}
                  type="button"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    borderWidth: '1px',
                    borderStyle: 'solid',
                    borderColor: '#334155',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                    color: '#94a3b8',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                >
                  {downloadingId === previewDoc.id ? (
                    <Loader2
                      size={14}
                      style={{ animation: 'spin 1s linear infinite' }}
                    />
                  ) : (
                    <Download size={14} />
                  )}
                  Download
                </button>
                <button
                  onClick={handleClosePreview}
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
                    borderColor: '#334155',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} style={{ color: '#94a3b8' }} />
                </button>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                backgroundColor: '#1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {previewLoading ? (
                <div style={{ textAlign: 'center' }}>
                  <Loader2
                    size={32}
                    style={{
                      color: '#3b82f6',
                      animation: 'spin 1s linear infinite',
                    }}
                  />
                  <p
                    style={{
                      marginTop: '12px',
                      fontSize: '13px',
                      color: '#94a3b8',
                    }}
                  >
                    Loading document...
                  </p>
                </div>
              ) : previewError ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <AlertCircle
                    size={48}
                    style={{
                      color: '#dc2626',
                      margin: '0 auto 16px',
                    }}
                  />
                  <p
                    style={{
                      fontSize: '14px',
                      color: '#ef4444',
                      fontWeight: '600',
                      margin: '0 0 8px 0',
                    }}
                  >
                    Preview Failed
                  </p>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#94a3b8',
                      margin: 0,
                    }}
                  >
                    {previewError}
                  </p>
                  <button
                    onClick={() => handlePreview(previewDoc)}
                    type="button"
                    style={{
                      marginTop: '16px',
                      padding: '8px 20px',
                      borderRadius: '8px',
                      backgroundColor: '#3b82f6',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: '700',
                      borderWidth: '0',
                      cursor: 'pointer',
                    }}
                  >
                    Retry
                  </button>
                </div>
              ) : previewUrl ? (
                <iframe
                  src={previewUrl}
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  title="Document Preview"
                />
              ) : null}
            </div>

            <div
              style={{
                padding: '12px 24px',
                borderTopWidth: '1px',
                borderTopStyle: 'solid',
                borderTopColor: '#e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: '11px',
                  color: '#64748b',
                }}
              >
                Doc #{previewDoc.document_number || '-'} • Generated:{' '}
                {previewDoc.generated_at
                  ? new Date(previewDoc.generated_at).toLocaleString()
                  : '-'}
              </p>
              <button
                onClick={handleClosePreview}
                type="button"
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  backgroundColor: '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: '700',
                  borderWidth: '0',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}