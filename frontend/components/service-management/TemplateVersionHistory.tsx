'use client';

import { useState, useEffect } from 'react';
import {
  X, Download, Loader2, Clock, User, FileText, Check,
  RotateCcw, AlertCircle, ChevronDown, ChevronRight,
  History, Calendar, Hash, Star,
} from 'lucide-react';
import {
  getVersionHistory,
  downloadVersion,
  rollbackToVersion,
  type TemplateVersion,
  type VersionHistoryResponse,
} from '@/services/document-templates.service';

interface TemplateVersionHistoryProps {
  open: boolean;
  templateId: string | null;
  onClose: () => void;
  onRolledBack: () => void;
}

export default function TemplateVersionHistory({
  open,
  templateId,
  onClose,
  onRolledBack,
}: TemplateVersionHistoryProps) {
  const [data, setData] = useState<VersionHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);
  const [rollbackSuccess, setRollbackSuccess] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (open && templateId) {
      loadHistory();
    }
  }, [open, templateId]);

  useEffect(() => {
    if (rollbackSuccess) {
      const t = setTimeout(() => setRollbackSuccess(''), 4000);
      return () => clearTimeout(t);
    }
  }, [rollbackSuccess]);

  const loadHistory = async () => {
    if (!templateId) return;
    setLoading(true);
    setError('');
    try {
      const result = await getVersionHistory(templateId);
      setData(result);
    } catch (err: any) {
      console.error('Failed to load version history:', err);
      setError(err?.response?.data?.message || 'Failed to load version history');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (version: TemplateVersion) => {
    setDownloadingId(version.id);
    try {
      await downloadVersion(version.id, version.fileName);
    } catch {
      alert('Failed to download this version.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRollback = async (version: TemplateVersion) => {
    if (!templateId) return;
    if (!confirm(`Rollback to v${version.versionNumber}?\n\nThis will create a new version using the file from v${version.versionNumber}. The current version will be preserved in history.`)) return;

    setRollingBackId(version.id);
    try {
      await rollbackToVersion(templateId, version.id);
      setRollbackSuccess(`Rolled back to v${version.versionNumber} successfully`);
      await loadHistory();
      onRolledBack();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to rollback');
    } finally {
      setRollingBackId(null);
    }
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });
    } catch { return '—'; }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return `${Math.floor(diffDays / 30)}mo ago`;
  };

  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'flex-end', zIndex: 1100 }}>
      <div style={{ flex: 1 }} onClick={onClose} />

      <div style={{ width: '480px', maxWidth: '90vw', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', boxShadow: '-6px 0 24px rgba(0,0,0,0.12)', animation: 'slideInRight 0.25s ease' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '30px', height: '30px', borderRadius: '8px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <History size={14} color="#1d4ed8" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>Version History</h3>
              {data?.template && (
                <p style={{ margin: '1px 0 0', fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                  {data.template.template_code} • Current: v{data.template.current_version}
                </p>
              )}
            </div>
          </div>
          <button onClick={onClose} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '26px', height: '26px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: 'pointer' }}>
            <X size={13} color="#64748b" />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px' }}>
          {/* Messages */}
          {rollbackSuccess && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '6px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', marginBottom: '12px' }}>
              <Check size={12} color="#16a34a" />
              <span style={{ fontSize: '11px', fontWeight: '600', color: '#166534' }}>{rollbackSuccess}</span>
            </div>
          )}

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', borderRadius: '6px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', marginBottom: '12px' }}>
              <AlertCircle size={12} color="#dc2626" />
              <span style={{ fontSize: '11px', fontWeight: '600', color: '#991b1b' }}>{error}</span>
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px', gap: '8px' }}>
              <Loader2 size={18} style={{ color: '#1d4ed8', animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Loading history...</span>
            </div>
          ) : !data || data.versions.length === 0 ? (
            <div style={{ padding: '40px 16px', textAlign: 'center' }}>
              <History size={32} style={{ color: '#e2e8f0', margin: '0 auto 10px' }} />
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', fontWeight: '600' }}>No version history</p>
              <p style={{ margin: '3px 0 0', fontSize: '10px', color: '#cbd5e1' }}>Versions will appear here after uploading new files</p>
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              {/* Timeline line */}
              <div style={{ position: 'absolute', left: '11px', top: '20px', bottom: '20px', width: '1px', backgroundColor: '#e2e8f0' }} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                {data.versions.map((version, idx) => {
                  const isExpanded = expandedId === version.id;
                  const isDownloading = downloadingId === version.id;
                  const isRollingBack = rollingBackId === version.id;
                  const isRollback = version.changeNote?.startsWith('Rolled back to');

                  return (
                    <div key={version.id} style={{ position: 'relative', display: 'flex', gap: '12px', paddingBottom: idx === data.versions.length - 1 ? '0' : '0' }}>
                      {/* Timeline dot */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '22px', flexShrink: 0, zIndex: 2 }}>
                        <div style={{
                          width: version.isCurrent ? '12px' : '8px',
                          height: version.isCurrent ? '12px' : '8px',
                          borderRadius: '50%',
                          backgroundColor: version.isCurrent ? '#1d4ed8' : isRollback ? '#d97706' : '#cbd5e1',
                          border: version.isCurrent ? '2px solid #93c5fd' : '1.5px solid #e2e8f0',
                          marginTop: '14px',
                          boxShadow: version.isCurrent ? '0 0 0 3px rgba(29,78,216,0.08)' : 'none',
                        }} />
                      </div>

                      {/* Version card */}
                      <div style={{ flex: 1, marginBottom: '8px' }}>
                        <div
                          style={{
                            backgroundColor: version.isCurrent ? '#f0f7ff' : '#fff',
                            border: `1px solid ${version.isCurrent ? '#bfdbfe' : '#f1f5f9'}`,
                            borderRadius: '8px',
                            overflow: 'hidden',
                            transition: 'all 0.15s',
                          }}
                        >
                          {/* Version header */}
                          <div
                            style={{ padding: '10px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
                            onClick={() => setExpandedId(isExpanded ? null : version.id)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>v{version.versionNumber}</span>
                                  {version.isCurrent && (
                                    <span style={{ padding: '1px 6px', borderRadius: '3px', backgroundColor: '#dbeafe', color: '#1d4ed8', fontSize: '8px', fontWeight: '700', textTransform: 'uppercase' }}>Current</span>
                                  )}
                                  {isRollback && (
                                    <span style={{ padding: '1px 6px', borderRadius: '3px', backgroundColor: '#fef3c7', color: '#92400e', fontSize: '8px', fontWeight: '700', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '2px' }}>
                                      <RotateCcw size={7} /> Rollback
                                    </span>
                                  )}
                                </div>
                                <p style={{ margin: '2px 0 0', fontSize: '10px', color: '#64748b' }}>
                                  {getRelativeTime(version.createdAt)}
                                  {version.uploadedBy && <> • {version.uploadedBy}</>}
                                </p>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                              {/* Quick download */}
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDownload(version); }}
                                disabled={isDownloading}
                                title="Download"
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '5px', border: '1px solid #e2e8f0', backgroundColor: '#fff', cursor: isDownloading ? 'not-allowed' : 'pointer', opacity: isDownloading ? 0.5 : 1 }}
                                onMouseEnter={(e) => { if (!isDownloading) { e.currentTarget.style.backgroundColor = '#eff6ff'; e.currentTarget.style.borderColor = '#bfdbfe'; } }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#fff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                              >
                                {isDownloading ? <Loader2 size={10} style={{ animation: 'spin 0.7s linear infinite', color: '#94a3b8' }} /> : <Download size={10} color="#1d4ed8" />}
                              </button>

                              {isExpanded ? <ChevronDown size={12} color="#94a3b8" /> : <ChevronRight size={12} color="#94a3b8" />}
                            </div>
                          </div>

                          {/* Expanded details */}
                          {isExpanded && (
                            <div style={{ padding: '0 12px 12px', borderTop: '1px solid #f1f5f9' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '10px' }}>
                                <div>
                                  <p style={{ margin: '0 0 2px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>File Name</p>
                                  <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{version.fileName}</p>
                                </div>
                                <div>
                                  <p style={{ margin: '0 0 2px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Size</p>
                                  <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937' }}>{formatFileSize(version.fileSize)}</p>
                                </div>
                                <div>
                                  <p style={{ margin: '0 0 2px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Uploaded</p>
                                  <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937' }}>{formatDate(version.createdAt)}</p>
                                </div>
                                <div>
                                  <p style={{ margin: '0 0 2px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>By</p>
                                  <p style={{ margin: 0, fontSize: '10px', fontWeight: '600', color: '#1f2937' }}>{version.uploadedBy || '—'}</p>
                                </div>
                              </div>

                              {version.changeNote && (
                                <div style={{ marginTop: '8px' }}>
                                  <p style={{ margin: '0 0 2px', fontSize: '8px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Change Note</p>
                                  <p style={{ margin: 0, fontSize: '10px', color: '#475569', lineHeight: 1.4, backgroundColor: '#f8fafc', padding: '6px 8px', borderRadius: '4px', border: '1px solid #f1f5f9' }}>{version.changeNote}</p>
                                </div>
                              )}

                              {/* Actions */}
                              <div style={{ display: 'flex', gap: '6px', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                                <button
                                  type="button"
                                  onClick={() => handleDownload(version)}
                                  disabled={isDownloading}
                                  style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '5px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', fontSize: '10px', fontWeight: '700', cursor: isDownloading ? 'not-allowed' : 'pointer', opacity: isDownloading ? 0.6 : 1 }}
                                >
                                  {isDownloading ? <Loader2 size={9} style={{ animation: 'spin 0.7s linear infinite' }} /> : <Download size={9} />} Download
                                </button>

                                {!version.isCurrent && (
                                  <button
                                    type="button"
                                    onClick={() => handleRollback(version)}
                                    disabled={isRollingBack}
                                    style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '5px', backgroundColor: isRollingBack ? '#f1f5f9' : '#fef3c7', border: `1px solid ${isRollingBack ? '#e2e8f0' : '#fcd34d'}`, color: isRollingBack ? '#94a3b8' : '#92400e', fontSize: '10px', fontWeight: '700', cursor: isRollingBack ? 'not-allowed' : 'pointer' }}
                                  >
                                    {isRollingBack ? <Loader2 size={9} style={{ animation: 'spin 0.7s linear infinite' }} /> : <RotateCcw size={9} />} Rollback to this
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '10px 20px', borderTop: '1px solid #f1f5f9', flexShrink: 0 }}>
          <p style={{ margin: 0, fontSize: '9px', color: '#94a3b8', textAlign: 'center' }}>
            {data?.versions.length || 0} version{(data?.versions.length || 0) !== 1 ? 's' : ''} tracked
          </p>
        </div>
      </div>

      <style>{`
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}