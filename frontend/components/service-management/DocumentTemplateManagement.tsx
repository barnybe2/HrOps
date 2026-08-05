'use client';

import { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Download,
  Check,
  X,
  Loader2,
  Search,
  Filter,
  Plus,
  Edit3,
  Star,
  RefreshCw,
  History,
} from 'lucide-react';
import type { ServiceType } from '@/services/service-types.service';
import {
  getDocumentTemplates,
  deleteDocumentTemplate,
  updateDocumentTemplate,
  downloadTemplate,
  type DocumentTemplate,
} from '@/services/document-templates.service';
import EditTemplateModal from '@/components/service-management/EditTemplateModal';
import TemplateVersionHistory from '@/components/service-management/TemplateVersionHistory';

interface DocumentTemplateManagementProps {
  serviceTypes: ServiceType[];
  onUploadTemplate: (serviceType: ServiceType) => void;
  onUploadVersion: (template: DocumentTemplate) => void;
}

export default function DocumentTemplateManagement({
  serviceTypes,
  onUploadTemplate,
  onUploadVersion,
}: DocumentTemplateManagementProps) {
  const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedServiceType, setSelectedServiceType] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<DocumentTemplate | null>(null);
  const [versionHistoryTemplateId, setVersionHistoryTemplateId] = useState<string | null>(null);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await getDocumentTemplates(selectedServiceType || undefined, true);
      setTemplates(data);
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [selectedServiceType]);

  const filteredTemplates = templates.filter(
    (t) =>
      search === '' ||
      t.template_name.toLowerCase().includes(search.toLowerCase()) ||
      t.template_code.toLowerCase().includes(search.toLowerCase()) ||
      t.service_types?.name?.toLowerCase().includes(search.toLowerCase()),
  );

  const handleSetDefault = async (template: DocumentTemplate) => {
    setActionLoading(template.id);
    try {
      await updateDocumentTemplate(template.id, { is_default: true });
      await loadTemplates();
    } catch (error) {
      console.error('Failed to set default:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleActive = async (template: DocumentTemplate) => {
    setActionLoading(template.id);
    try {
      await updateDocumentTemplate(template.id, { is_active: !template.is_active });
      await loadTemplates();
    } catch (error) {
      console.error('Failed to toggle active:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (template: DocumentTemplate) => {
    if (!confirm(`Are you sure you want to deactivate "${template.template_name}"?`)) return;
    setActionLoading(template.id);
    try {
      await deleteDocumentTemplate(template.id);
      await loadTemplates();
    } catch (error) {
      console.error('Failed to delete template:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownload = async (template: DocumentTemplate) => {
    setActionLoading(template.id);
    try {
      await downloadTemplate(template.id, template.template_file_name);
    } catch (error) {
      console.error('Failed to download:', error);
      alert('Failed to download template. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const stats = {
    total: templates.length,
    active: templates.filter((t) => t.is_active).length,
    withUserInput: templates.filter((t) => t.requires_user_input).length,
  };

  const cardStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f0f7ff',
    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
  };

  const iconBoxStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    borderRadius: '8px',
    flexShrink: 0,
  };

  const actionButtonStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '30px',
    height: '30px',
    borderRadius: '6px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  };

  return (
    <div>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '16px' }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <FileText size={20} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>
              Total Templates
            </p>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '4px 0 0 0' }}>
              {stats.total}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <Check size={20} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>
              Active
            </p>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '4px 0 0 0' }}>
              {stats.active}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#eff6ff' }}>
            <Edit3 size={20} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>
              With User Input
            </p>
            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '4px 0 0 0' }}>
              {stats.withUserInput}
            </h2>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
          <Filter size={13} style={{ color: '#0f172a' }} />
          <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Search & Filter</h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={14} />
            <input
              type="text"
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '6px', padding: '8px 10px 8px 34px', fontSize: '12px', fontWeight: '500', color: '#1f2937', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }}
              onFocus={(e) => { e.currentTarget.style.borderColor = '#1d4ed8'; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; }}
            />
          </div>

          <select
            value={selectedServiceType}
            onChange={(e) => setSelectedServiceType(e.target.value)}
            style={{ border: '1px solid #d1d5db', borderRadius: '6px', padding: '8px 10px', fontSize: '12px', fontWeight: '500', color: '#1f2937', outline: 'none', backgroundColor: '#ffffff', minWidth: '180px' }}
          >
            <option value="">All Service Types</option>
            {serviceTypes.map((st) => (
              <option key={st.id} value={st.id}>{st.name}</option>
            ))}
          </select>

          <button
            onClick={() => loadTemplates()}
            style={{ padding: '8px 12px', borderRadius: '6px', backgroundColor: '#ffffff', color: '#64748b', fontSize: '11px', fontWeight: '700', border: '1px solid #d1d5db', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#cbd5e1'; e.currentTarget.style.backgroundColor = '#f8fafc'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.backgroundColor = '#ffffff'; }}
          >
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {/* Upload Buttons */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px 16px', marginBottom: '16px', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
          <Upload size={13} style={{ color: '#0f172a' }} />
          <h3 style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Upload New Template</h3>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {serviceTypes.filter((st) => st.is_active).map((st) => (
            <button
              key={st.id}
              onClick={() => onUploadTemplate(st)}
              style={{ padding: '7px 12px', borderRadius: '6px', backgroundColor: '#f8fafc', color: '#1f2937', fontSize: '11px', fontWeight: '600', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', transition: 'all 0.15s ease' }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
            >
              <Plus size={12} /> {st.name}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '10px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Template', 'Code', 'Service Type', 'Version', 'Features', 'Status', 'Actions'].map((header) => (
                  <th key={header} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '10px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ffffff' }}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px 16px', textAlign: 'center' }}>
                    <Loader2 size={20} style={{ color: '#94a3b8', animation: 'spin 1s linear infinite' }} />
                  </td>
                </tr>
              ) : filteredTemplates.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px 16px', textAlign: 'center', fontSize: '12px', fontWeight: '500', color: '#64748b' }}>
                    No templates found. Upload your first template above.
                  </td>
                </tr>
              ) : (
                filteredTemplates.map((template) => (
                  <tr
                    key={template.id}
                    style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s ease', opacity: template.is_active ? 1 : 0.55 }}
                    onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                  >
                    {/* Template Name + File */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <FileText size={14} style={{ color: '#1d4ed8' }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ margin: 0, fontSize: '12px', fontWeight: '700', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                            {template.template_name}
                          </p>
                          <p style={{ margin: '1px 0 0 0', fontSize: '10px', color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                            {template.template_file_name}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Code */}
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', borderRadius: '4px', backgroundColor: '#f1f5f9', padding: '3px 8px', fontSize: '10px', fontWeight: '700', color: '#475569', fontFamily: 'monospace' }}>
                        {template.template_code}
                      </span>
                    </td>

                    {/* Service Type */}
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', borderRadius: '4px', backgroundColor: '#eff6ff', padding: '3px 8px', fontSize: '10px', fontWeight: '700', color: '#2563eb' }}>
                        {template.service_types?.name || '-'}
                      </span>
                    </td>

                    {/* Version */}
                    <td style={{ padding: '12px 16px', fontSize: '12px', fontWeight: '600', color: '#1f2937' }}>
                      v{template.version_number}
                    </td>

                    {/* Features */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                        {template.is_default && (
                          <span style={{ padding: '2px 5px', borderRadius: '3px', backgroundColor: '#fef3c7', color: '#d97706', fontSize: '9px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Star size={7} /> Default
                          </span>
                        )}
                        {template.requires_user_input && (
                          <span style={{ padding: '2px 5px', borderRadius: '3px', backgroundColor: '#eff6ff', color: '#1d4ed8', fontSize: '9px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Edit3 size={7} /> Input
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', borderRadius: '4px', padding: '3px 8px', fontSize: '10px', fontWeight: '700',
                        backgroundColor: template.is_active ? '#f0fdf4' : '#fef2f2',
                        color: template.is_active ? '#166534' : '#991b1b',
                      }}>
                        {template.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {actionLoading === template.id ? (
                          <Loader2 size={14} style={{ color: '#94a3b8', animation: 'spin 1s linear infinite' }} />
                        ) : (
                          <>
                            {/* Edit */}
                            <button
                              onClick={() => setEditingTemplate(template)}
                              title="Edit Template"
                              style={actionButtonStyle}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                              <Edit3 size={13} style={{ color: '#1d4ed8' }} />
                            </button>

                            {/* Version History */}
                            <button
                              onClick={() => setVersionHistoryTemplateId(template.id)}
                              title="Version History"
                              style={actionButtonStyle}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f5f3ff'; e.currentTarget.style.borderColor = '#c4b5fd'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                              <History size={13} style={{ color: '#7c3aed' }} />
                            </button>

                            {/* Download */}
                            <button
                              onClick={() => handleDownload(template)}
                              title="Download Template"
                              style={actionButtonStyle}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#eff6ff'; e.currentTarget.style.borderColor = '#bfdbfe'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                              <Download size={13} style={{ color: '#2563eb' }} />
                            </button>

                            {/* Upload Version */}
                            <button
                              onClick={() => onUploadVersion(template)}
                              title="Upload New Version"
                              style={actionButtonStyle}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f0fdf4'; e.currentTarget.style.borderColor = '#bbf7d0'; }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                              <Upload size={13} style={{ color: '#16a34a' }} />
                            </button>

                            {/* Set Default */}
                            {!template.is_default && template.is_active && (
                              <button
                                onClick={() => handleSetDefault(template)}
                                title="Set as Default"
                                style={actionButtonStyle}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fef3c7'; e.currentTarget.style.borderColor = '#fcd34d'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                              >
                                <Star size={13} style={{ color: '#d97706' }} />
                              </button>
                            )}

                            {/* Toggle Active */}
                            <button
                              onClick={() => handleToggleActive(template)}
                              title={template.is_active ? 'Deactivate' : 'Activate'}
                              style={actionButtonStyle}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = template.is_active ? '#fef2f2' : '#f0fdf4';
                                e.currentTarget.style.borderColor = template.is_active ? '#fecaca' : '#bbf7d0';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#ffffff';
                                e.currentTarget.style.borderColor = '#e2e8f0';
                              }}
                            >
                              {template.is_active ? (
                                <X size={13} style={{ color: '#dc2626' }} />
                              ) : (
                                <Check size={13} style={{ color: '#16a34a' }} />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Template Modal */}
      <EditTemplateModal
        open={!!editingTemplate}
        template={editingTemplate}
        onClose={() => setEditingTemplate(null)}
        onSaved={() => {
          loadTemplates();
          setEditingTemplate(null);
        }}
        onUploadVersion={(t) => {
          setEditingTemplate(null);
          onUploadVersion(t);
        }}
      />

      {/* Version History Drawer */}
      <TemplateVersionHistory
        open={!!versionHistoryTemplateId}
        templateId={versionHistoryTemplateId}
        onClose={() => setVersionHistoryTemplateId(null)}
        onRolledBack={() => { loadTemplates(); }}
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