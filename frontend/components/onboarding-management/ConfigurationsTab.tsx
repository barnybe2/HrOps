'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Loader2,
  Tag,
  X,
  Flag,
  CheckCircle2,
  AlertTriangle,
  GitBranch,
  Info,
} from 'lucide-react';
import {
  getTaskStatuses,
  createTaskStatus,
  updateTaskStatus,
  getTaskPriorities,
  createTaskPriority,
  updateTaskPriority,
} from '@/services/onboarding-management.service';
import ColorPalette from './ColorPalette';
import { generateCodeFromName } from './useAutoCode';

const DEPENDENCY_TYPES = [
  {
    code: 'FS',
    name: 'Finish-to-Start',
    description:
      'Task B cannot start until Task A finishes. Most common type.',
    example: 'IT Setup must finish before Software Installation starts.',
  },
  {
    code: 'SS',
    name: 'Start-to-Start',
    description:
      'Task B cannot start until Task A starts. Both can run in parallel after A begins.',
    example:
      'Badge creation and email setup can start at the same time.',
  },
  {
    code: 'FF',
    name: 'Finish-to-Finish',
    description:
      'Task B cannot finish until Task A finishes. Both can run in parallel but must end together.',
    example:
      'Documentation review must finish when training module finishes.',
  },
  {
    code: 'SF',
    name: 'Start-to-Finish',
    description:
      'Task B cannot finish until Task A starts. Rarely used.',
    example:
      'Old system access ends only after new system access begins.',
  },
];

// =========================
// CONFIG MODAL
// =========================
interface ConfigModalProps {
  open: boolean;
  type: 'status' | 'priority';
  item?: any;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

function ConfigModal({ open, type, item, onClose, onSave }: ConfigModalProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [codeManual, setCodeManual] = useState(false);
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [color, setColor] = useState('');
  const [slaMult, setSlaMult] = useState(1.0);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const isEditing = !!item;

  useEffect(() => {
    if (item) {
      setCode(item.code || '');
      setName(item.name || '');
      setCodeManual(true);
      setDescription(item.description || '');
      setDisplayOrder(item.display_order ?? 1);
      setColor(item.color || '');
      setSlaMult(
        item.sla_multiplier != null ? Number(item.sla_multiplier) : 1.0,
      );
      setIsActive(item.is_active ?? true);
    } else {
      setCode('');
      setName('');
      setCodeManual(false);
      setDescription('');
      setDisplayOrder(1);
      setColor('');
      setSlaMult(1.0);
      setIsActive(true);
    }
  }, [item, open]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!codeManual) setCode(generateCodeFromName(val));
  };

  const handleCodeChange = (val: string) => {
    setCode(val.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
    setCodeManual(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {
        code,
        name,
        description,
        display_order: displayOrder,
        color,
        is_active: isActive,
      };
      if (type === 'priority') payload.sla_multiplier = slaMult;
      await onSave(payload);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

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

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.4)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          width: '520px',
          maxWidth: '90%',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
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
              fontSize: '16px',
              fontWeight: '800',
              color: '#0a0f1a',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {type === 'status' ? (
              <Tag size={18} color="#2563eb" />
            ) : (
              <Flag size={18} color="#2563eb" />
            )}
            {isEditing ? 'Edit' : 'Create'} Task{' '}
            {type === 'status' ? 'Status' : 'Priority'}
          </h3>
          <button
            onClick={onClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#fff',
              cursor: 'pointer',
            }}
          >
            <X size={16} style={{ color: '#64748b' }} />
          </button>
        </div>

        <div
          style={{
            padding: '20px',
            overflowY: 'auto',
            maxHeight: 'calc(90vh - 160px)',
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Name *</label>
            <input
              type="text"
              placeholder={
                type === 'status'
                  ? 'e.g. Not Started'
                  : 'e.g. High Priority'
              }
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>
              Code{' '}
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '500',
                  color: '#94a3b8',
                  textTransform: 'none',
                }}
              >
                (auto-generated, editable)
              </span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              style={{
                ...inputStyle,
                fontFamily: 'monospace',
                backgroundColor: codeManual ? '#ffffff' : '#f8fafc',
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Description</label>
            <input
              type="text"
              placeholder="Optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                type === 'priority' ? '1fr 1fr 1fr' : '1fr 1fr',
              gap: '16px',
              marginBottom: '16px',
            }}
          >
            <div>
              <label style={labelStyle}>Display Order</label>
              <input
                type="number"
                min={1}
                value={displayOrder}
                onChange={(e) =>
                  setDisplayOrder(parseInt(e.target.value) || 1)
                }
                style={inputStyle}
              />
            </div>
            {type === 'priority' && (
              <div>
                <label style={labelStyle}>SLA Multiplier</label>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={slaMult}
                  onChange={(e) =>
                    setSlaMult(parseFloat(e.target.value) || 1)
                  }
                  style={inputStyle}
                />
              </div>
            )}
            <div>
              <label style={labelStyle}>Active</label>
              <select
                value={isActive ? 'true' : 'false'}
                onChange={(e) => setIsActive(e.target.value === 'true')}
                style={inputStyle}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={labelStyle}>Color</label>
            <ColorPalette value={color} onChange={setColor} />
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
            onClick={onClose}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#fff',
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
            disabled={saving || !code || !name}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor:
                saving || !code || !name ? '#94a3b8' : '#0a0f1a',
              color: '#fff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor:
                saving || !code || !name ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {isEditing ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}

// =========================
// MAIN TAB
// =========================
export default function ConfigurationsTab() {
  const [statuses, setStatuses] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'status' | 'priority'>('status');
  const [editingItem, setEditingItem] = useState<any>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statusesRes, prioritiesRes] = await Promise.all([
        getTaskStatuses(),
        getTaskPriorities(),
      ]);
      // Handle both paginated response { data: [], meta: {} } and direct array response
      const statusesData = Array.isArray(statusesRes)
        ? statusesRes
        : statusesRes?.data || [];
      const prioritiesData = Array.isArray(prioritiesRes)
        ? prioritiesRes
        : prioritiesRes?.data || [];
      setStatuses(statusesData);
      setPriorities(prioritiesData);
    } catch (err) {
      console.error(err);
      setStatuses([]);
      setPriorities([]);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = (type: 'status' | 'priority') => {
    setModalType(type);
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEdit = (type: 'status' | 'priority', item: any) => {
    setModalType(type);
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSave = async (data: any) => {
    if (editingItem) {
      if (modalType === 'status')
        await updateTaskStatus(editingItem.id, data);
      else await updateTaskPriority(editingItem.id, data);
    } else {
      if (modalType === 'status') await createTaskStatus(data);
      else await createTaskPriority(data);
    }
    setModalOpen(false);
    loadAll();
  };

  const renderTable = (items: any[], type: 'status' | 'priority') => {
    // Ensure items is always an array
    const safeItems = Array.isArray(items) ? items : [];

    return (
      <div
        style={{
          overflow: 'hidden',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {[
                  'Color',
                  'Code',
                  'Name',
                  'Description',
                  'Order',
                  ...(type === 'priority' ? ['SLA'] : []),
                  'Status',
                  'Actions',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#fff',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {safeItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={type === 'priority' ? 8 : 7}
                    style={{
                      padding: '40px',
                      textAlign: 'center',
                      fontSize: '13px',
                      color: '#64748b',
                    }}
                  >
                    No {type === 'status' ? 'statuses' : 'priorities'}{' '}
                    configured yet
                  </td>
                </tr>
              ) : (
                safeItems.map((item) => (
                  <tr
                    key={item.id}
                    style={{ borderBottom: '1px solid #e2e8f0' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '4px',
                          backgroundColor: item.color || '#94a3b8',
                          border: '1px solid rgba(0,0,0,0.1)',
                        }}
                      />
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#1e293b',
                          fontFamily: 'monospace',
                          padding: '2px 6px',
                          backgroundColor: '#f1f5f9',
                          borderRadius: '4px',
                        }}
                      >
                        {item.code}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: '12px 16px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#0f172a',
                      }}
                    >
                      {item.name}
                    </td>
                    <td
                      style={{
                        padding: '12px 16px',
                        fontSize: '12px',
                        color: '#64748b',
                        maxWidth: '200px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.description || '—'}
                    </td>
                    <td
                      style={{
                        padding: '12px 16px',
                        fontSize: '13px',
                        fontWeight: '500',
                        color: '#475569',
                      }}
                    >
                      {item.display_order}
                    </td>
                    {type === 'priority' && (
                      <td
                        style={{
                          padding: '12px 16px',
                          fontSize: '13px',
                          fontWeight: '500',
                          color: '#475569',
                        }}
                      >
                        {Number(item.sla_multiplier).toFixed(2)}x
                      </td>
                    )}
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: '700',
                          backgroundColor: item.is_active
                            ? '#dcfce7'
                            : '#fee2e2',
                          color: item.is_active ? '#16a34a' : '#dc2626',
                        }}
                      >
                        {item.is_active ? (
                          <CheckCircle2 size={10} />
                        ) : (
                          <AlertTriangle size={10} />
                        )}
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <button
                        onClick={() => openEdit(type, item)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                          backgroundColor: '#dbeafe',
                          cursor: 'pointer',
                        }}
                      >
                        <Edit2 size={14} color="#2563eb" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px',
          gap: '12px',
          color: '#64748b',
        }}
      >
        <Loader2 size={20} className="animate-spin" />
        <span style={{ fontSize: '14px', fontWeight: '500' }}>
          Loading configurations...
        </span>
      </div>
    );
  }

  return (
    <div>
      {/* Task Statuses */}
      <div style={{ marginBottom: '32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#dbeafe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Tag size={18} color="#2563eb" />
            </div>
            <div>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                }}
              >
                Task Statuses
              </h3>
              <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                Define the lifecycle statuses for onboarding tasks
              </p>
            </div>
          </div>
          <button
            onClick={() => openCreate('status')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              borderRadius: '8px',
              backgroundColor: '#0a0f1a',
              color: '#fff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <Plus size={14} /> Add Status
          </button>
        </div>
        {renderTable(statuses, 'status')}
      </div>

      {/* Task Priorities */}
      <div style={{ marginBottom: '32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#fef3c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Flag size={18} color="#d97706" />
            </div>
            <div>
              <h3
                style={{
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0f172a',
                  margin: 0,
                }}
              >
                Task Priorities
              </h3>
              <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                Define priority levels with SLA multipliers for task urgency
              </p>
            </div>
          </div>
          <button
            onClick={() => openCreate('priority')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              borderRadius: '8px',
              backgroundColor: '#0a0f1a',
              color: '#fff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <Plus size={14} /> Add Priority
          </button>
        </div>
        {renderTable(priorities, 'priority')}
      </div>

      {/* Dependency Types Reference */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#ede9fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GitBranch size={18} color="#7c3aed" />
          </div>
          <div>
            <h3
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
              }}
            >
              Task Dependency Types
            </h3>
            <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
              Reference guide for task dependency relationships used in
              onboarding programs
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            padding: '12px 16px',
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '8px',
            marginBottom: '16px',
          }}
        >
          <Info
            size={14}
            color="#2563eb"
            style={{ marginTop: '2px', flexShrink: 0 }}
          />
          <p
            style={{
              margin: 0,
              fontSize: '12px',
              color: '#1e40af',
              lineHeight: '1.5',
            }}
          >
            Dependencies are <strong>optional</strong>. Most onboarding tasks
            run in parallel. Only add a dependency when one task genuinely
            cannot proceed without another completing first.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
          }}
        >
          {DEPENDENCY_TYPES.map((dt) => (
            <div
              key={dt.code}
              style={{
                padding: '16px',
                backgroundColor: '#fff',
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '8px',
                }}
              >
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: '800',
                    color: '#7c3aed',
                    fontFamily: 'monospace',
                    padding: '3px 8px',
                    backgroundColor: '#ede9fe',
                    borderRadius: '5px',
                  }}
                >
                  {dt.code}
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: '700',
                    color: '#0f172a',
                  }}
                >
                  {dt.name}
                </span>
              </div>
              <p
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '12px',
                  color: '#475569',
                  lineHeight: '1.5',
                }}
              >
                {dt.description}
              </p>
              <p
                style={{
                  margin: 0,
                  fontSize: '11px',
                  color: '#94a3b8',
                  fontStyle: 'italic',
                }}
              >
                Example: {dt.example}
              </p>
            </div>
          ))}
        </div>
      </div>

      <ConfigModal
        open={modalOpen}
        type={modalType}
        item={editingItem}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}