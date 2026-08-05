'use client';

import { useEffect, useState } from 'react';
import {
  getNodeTypes,
  createNodeType,
  updateNodeType,
  toggleNodeTypeStatus,
} from '@/services/node-type.service';
import {
  Building2,
  CheckCircle,
  XCircle,
  Plus,
  X,
  Pencil,
  Lock,
  Unlock,
  Loader2,
} from 'lucide-react';

export default function NodeTypesTab() {
  const [data, setData] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [hierarchyOrder, setHierarchyOrder] = useState('');
  const [description, setDescription] = useState('');

  const loadData = async () => {
    try {
      const result = await getNodeTypes();
      setData(result);
    } catch (error) {
      console.error('Failed to load node types:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Auto-generate code from name (uppercase, spaces replaced with underscores)
  const generateCodeFromName = (nameValue: string): string => {
    return nameValue
      .toUpperCase()
      .trim()
      .replace(/[^A-Z0-9\s]/g, '')
      .replace(/\s+/g, '_');
  };

  // Handle name change and auto-generate code
  const handleNameChange = (value: string) => {
    setName(value);
    // Only auto-generate code when creating new (not editing)
    if (!editingItem) {
      setCode(generateCodeFromName(value));
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setCode('');
    setHierarchyOrder('');
    setDescription('');
    setShowModal(true);
  };

  const openEditModal = (item: any) => {
    setEditingItem(item);
    setName(item.name);
    setCode(item.code);
    setHierarchyOrder(item.hierarchy_order?.toString() || '');
    setDescription(item.description || '');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setName('');
    setCode('');
    setHierarchyOrder('');
    setDescription('');
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        name,
        code,
        hierarchy_order: parseInt(hierarchyOrder) || 1,
        description,
      };

      if (editingItem) {
        await updateNodeType(editingItem.id, payload);
      } else {
        await createNodeType(payload);
      }

      await loadData();
      closeModal();
    } catch (error: any) {
      console.error('Failed to save:', error);
      alert(error?.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: any) => {
    setLoadingId(item.id);
    try {
      await toggleNodeTypeStatus(item.id);
      await loadData();
    } catch (error) {
      console.error('Failed to toggle status:', error);
      alert('Failed to update status. Please try again.');
    } finally {
      setLoadingId(null);
    }
  };

  const activeCount = data.filter((d) => d.is_active).length;
  const inactiveCount = data.filter((d) => !d.is_active).length;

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

  const labelTextStyle = {
    fontSize: '12px',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.03em',
    lineHeight: 1,
    margin: 0,
  };

  const numberTextStyle = {
    fontSize: '28px',
    fontWeight: '900',
    color: '#0a0f1a',
    lineHeight: 1,
    margin: '6px 0 0 0',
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
    transition: 'all 0.2s ease',
  };

  return (
    <div>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '20px'
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: '900',
            color: '#0a0f1a',
            margin: 0
          }}>
            Organization Unit Categories
          </h1>
          <p style={{
            fontSize: '14px',
            color: '#334155',
            fontWeight: '500',
            marginTop: '4px',
            margin: '4px 0 0 0'
          }}>
            Manage organization hierarchy unit categories
          </p>
        </div>

        <button
          onClick={openCreateModal}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 24px',
            borderRadius: '8px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            fontSize: '13px',
            fontWeight: '700',
            border: 'none',
            cursor: 'pointer',
            whiteSpace: 'nowrap'
          }}
        >
          <Plus size={16} />
          New Unit
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '16px',
        marginBottom: '20px'
      }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Building2 size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Total Unit</p>
            <h2 style={numberTextStyle}>{data.length}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <CheckCircle size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Active</p>
            <h2 style={numberTextStyle}>{activeCount}</h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}>
            <XCircle size={22} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p style={labelTextStyle}>Inactive</p>
            <h2 style={numberTextStyle}>{inactiveCount}</h2>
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
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
      }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['Name', 'Code', 'Hierarchy Order', 'Status', 'Actions'].map((header) => (
                  <th
                    key={header}
                    style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#ffffff'
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      padding: '48px 20px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#64748b'
                    }}
                  >
                    No node types found
                  </td>
                </tr>
              ) : (
                data.map((row) => (
                  <tr
                    key={row.id}
                    style={{
                      borderBottom: '1px solid #e2e8f0',
                      transition: 'background-color 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#dbeafe';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <td style={{
                      padding: '14px 20px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#1f2937'
                    }}>
                      {row.name}
                    </td>

                    <td style={{
                      padding: '14px 20px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#1f2937'
                    }}>
                      {row.code}
                    </td>

                    <td style={{
                      padding: '14px 20px',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#1f2937'
                    }}>
                      {row.hierarchy_order}
                    </td>

                    <td style={{ padding: '14px 20px' }}>
                      {row.is_active ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: '#059669',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff'
                        }}>
                          Active
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '9999px',
                          backgroundColor: '#dc2626',
                          padding: '5px 12px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff'
                        }}>
                          Inactive
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => openEditModal(row)}
                          style={actionButtonStyle}
                          title="Edit"
                        >
                          <Pencil size={16} color="#2563eb" />
                        </button>

                        <button
                          onClick={() => handleToggleStatus(row)}
                          style={{
                            ...actionButtonStyle,
                            opacity: loadingId === row.id ? 0.6 : 1,
                            cursor: loadingId === row.id ? 'not-allowed' : 'pointer',
                          }}
                          title={row.is_active ? 'Deactivate' : 'Activate'}
                          disabled={loadingId === row.id}
                        >
                          {loadingId === row.id ? (
                            <Loader2 size={16} color="#6b7280" className="animate-spin" />
                          ) : row.is_active ? (
                            <Lock size={16} color="#dc2626" />
                          ) : (
                            <Unlock size={16} color="#16a34a" />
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

      {/* Create/Edit Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            width: '500px',
            maxWidth: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '20px',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '800',
                color: '#0a0f1a',
                margin: 0
              }}>
                {editingItem ? 'Edit Node Type' : 'Create New Node Type'}
              </h3>
              <button
                onClick={closeModal}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer'
                }}
              >
                <X size={16} style={{ color: '#64748b' }} />
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter name (e.g., Department)"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Code <span style={{ color: '#dc2626' }}>*</span>
                  {!editingItem && (
                    <span style={{
                      marginLeft: '8px',
                      fontSize: '10px',
                      fontWeight: '500',
                      color: '#64748b',
                      textTransform: 'none'
                    }}>
                      (Auto-generated from name)
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  placeholder="Auto-generated from name"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={!editingItem}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: !editingItem ? '#64748b' : '#000000',
                    outline: 'none',
                    backgroundColor: !editingItem ? '#f1f5f9' : '#ffffff',
                    boxSizing: 'border-box',
                    cursor: !editingItem ? 'not-allowed' : 'text',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Hierarchy Order <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input
                  type="number"
                  placeholder="Enter hierarchy order (e.g., 1, 2, 3)"
                  value={hierarchyOrder}
                  onChange={(e) => setHierarchyOrder(e.target.value)}
                  min="1"
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    boxSizing: 'border-box'
                  }}
                />
                <p style={{
                  margin: '6px 0 0 0',
                  fontSize: '11px',
                  color: '#64748b',
                  fontWeight: '500'
                }}>
                  Lower numbers appear higher in the hierarchy (e.g., 1 = Company, 2 = Division, 3 = Department)
                </p>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: '700',
                  color: '#1e293b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                  marginBottom: '8px'
                }}>
                  Description
                </label>
                <textarea
                  placeholder="Enter description (optional)"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13px',
                    fontWeight: '500',
                    color: '#000000',
                    outline: 'none',
                    backgroundColor: '#ffffff',
                    resize: 'vertical',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              padding: '20px',
              borderTop: '1px solid #e2e8f0'
            }}>
              <button
                onClick={closeModal}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#ffffff',
                  color: '#1e293b',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: '1px solid #cbd5e1',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                disabled={isSubmitting || !name || !code || !hierarchyOrder}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: isSubmitting || !name || !code || !hierarchyOrder ? '#94a3b8' : '#0a0f1a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: isSubmitting || !name || !code || !hierarchyOrder ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                {editingItem ? 'Update' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}