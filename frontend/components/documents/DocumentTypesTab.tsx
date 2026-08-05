'use client';

import { useEffect, useState } from 'react';
import {
  getDocumentTypes,
  createDocumentType,
  updateDocumentType,
  toggleDocumentTypeStatus,
} from '@/services/document.service';
import {
  Plus,
  Pencil,
  FileText,
  CheckCircle,
  XCircle,
  Loader2,
  Search,
  Filter,
} from 'lucide-react';

export default function DocumentTypesTab() {
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingType, setEditingType] = useState<any>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIsMandatory, setFormIsMandatory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadDocumentTypes = async () => {
    setIsLoading(true);
    try {
      const data = await getDocumentTypes(true);
      setDocumentTypes(data);
    } catch (error) {
      console.error('Failed to load document types:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDocumentTypes();
  }, []);

  const handleOpenModal = (type?: any) => {
    if (type) {
      setEditingType(type);
      setFormName(type.name);
      setFormCode(type.code);
      setFormDescription(type.description || '');
      setFormIsMandatory(type.is_mandatory);
    } else {
      setEditingType(null);
      setFormName('');
      setFormCode('');
      setFormDescription('');
      setFormIsMandatory(false);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingType(null);
    setFormName('');
    setFormCode('');
    setFormDescription('');
    setFormIsMandatory(false);
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        name: formName,
        code: formCode,
        description: formDescription || undefined,
        is_mandatory: formIsMandatory,
      };

      if (editingType) {
        await updateDocumentType(editingType.id, payload);
      } else {
        await createDocumentType(payload);
      }

      handleCloseModal();
      loadDocumentTypes();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save document type');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: string) => {
    setLoadingId(id);
    try {
      await toggleDocumentTypeStatus(id);
      loadDocumentTypes();
    } catch (error) {
      console.error('Failed to toggle status:', error);
    } finally {
      setLoadingId(null);
    }
  };

  const filteredTypes = documentTypes.filter((type) =>
    type.name.toLowerCase().includes(search.toLowerCase()) ||
    type.code.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = documentTypes.filter((t) => t.is_active).length;
  const mandatoryCount = documentTypes.filter((t) => t.is_mandatory).length;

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

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    marginBottom: '8px',
  };

  return (
    <>
      <div>
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
              <FileText size={22} style={{ color: '#1d4ed8' }} />
            </div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
                Total Types
              </p>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
                {documentTypes.length}
              </h2>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
              <CheckCircle size={22} style={{ color: '#16a34a' }} />
            </div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
                Active
              </p>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
                {activeCount}
              </h2>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
              <FileText size={22} style={{ color: '#d97706' }} />
            </div>
            <div>
              <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
                Mandatory
              </p>
              <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
                {mandatoryCount}
              </h2>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Filter size={16} style={{ color: '#000000' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#000000', margin: 0 }}>
              Search & Actions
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
                placeholder="Search by name or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  ...inputStyle,
                  paddingLeft: '40px',
                }}
              />
            </div>

            <button
              onClick={() => handleOpenModal()}
              style={{
                padding: '10px 20px',
                borderRadius: '8px',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: '700',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap',
              }}
            >
              <Plus size={16} />
              Add Document Type
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{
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
                  {['Name', 'Code', 'Description', 'Mandatory', 'Status', 'Actions'].map((header) => (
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
                    <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                      <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                      Loading...
                    </td>
                  </tr>
                ) : filteredTypes.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                      No document types found
                    </td>
                  </tr>
                ) : (
                  filteredTypes.map((type) => (
                    <tr
                      key={type.id}
                      style={{ borderBottom: '1px solid #e2e8f0' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#dbeafe'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                        {type.name}
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {type.code}
                      </td>
                      <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#475569' }}>
                        {type.description || '-'}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: type.is_mandatory ? '#fef3c7' : '#f1f5f9',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: type.is_mandatory ? '#92400e' : '#64748b',
                        }}>
                          {type.is_mandatory ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: type.is_active ? '#059669' : '#dc2626',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}>
                          {type.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => handleOpenModal(type)}
                            title="Edit"
                            style={actionButtonStyle}
                          >
                            <Pencil size={16} style={{ color: '#2563eb' }} />
                          </button>

                          <button
                            onClick={() => handleToggleStatus(type.id)}
                            disabled={loadingId === type.id}
                            title={type.is_active ? 'Deactivate' : 'Activate'}
                            style={{
                              ...actionButtonStyle,
                              opacity: loadingId === type.id ? 0.6 : 1,
                            }}
                          >
                            {loadingId === type.id ? (
                              <Loader2 size={16} className="animate-spin" style={{ color: '#64748b' }} />
                            ) : type.is_active ? (
                              <XCircle size={16} style={{ color: '#dc2626' }} />
                            ) : (
                              <CheckCircle size={16} style={{ color: '#16a34a' }} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '500px',
            maxWidth: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
          }}>
            <div style={{
              padding: '20px',
              borderBottom: '1px solid #e2e8f0',
            }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0a0f1a', margin: 0 }}>
                {editingType ? 'Edit Document Type' : 'Create Document Type'}
              </h3>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Name *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., National ID Card"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Code *</label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                  placeholder="e.g., NATIONAL_ID"
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formIsMandatory}
                    onChange={(e) => setFormIsMandatory(e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span style={{ fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                    This document is mandatory for all employees
                  </span>
                </label>
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px',
              borderTop: '1px solid #e2e8f0',
            }}>
              <button
                onClick={handleCloseModal}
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
                onClick={handleSave}
                disabled={isSubmitting || !formName || !formCode}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: isSubmitting || !formName || !formCode ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isSubmitting || !formName || !formCode ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {editingType ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}