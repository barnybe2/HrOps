'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Loader2,
  ListChecks,
  CheckCircle2,
  AlertTriangle,
  X,
  Building2,
  Clock,
  Flag,
  Link2,
} from 'lucide-react';
import {
  getTaskTypes,
  createTaskType,
  updateTaskType,
  getTaskPriorities,
} from '@/services/onboarding-management.service';
import { getOrganizationOptions } from '@/services/employee.service';
import { generateCodeFromName } from './useAutoCode';

const DEP_TYPE_OPTIONS = [
  {
    code: 'FS',
    name: 'Finish → Start',
    desc: 'This task starts after the predecessor finishes',
  },
  {
    code: 'SS',
    name: 'Start → Start',
    desc: 'Both tasks can start together',
  },
  {
    code: 'FF',
    name: 'Finish → Finish',
    desc: 'Both tasks finish together',
  },
  {
    code: 'SF',
    name: 'Start → Finish',
    desc: 'This task finishes when predecessor starts',
  },
];

function parseDepFlags(desc: string | null): {
  requiresDep: boolean;
  depType: string;
  dependsOnCodes: string[];
  cleanDesc: string;
} {
  const raw = desc || '';
  const match = raw.match(/\[DEP:([A-Z]{2})(?::([^\]]*))?\]/);
  if (match) {
    const depType = match[1];
    const codes = match[2]
      ? match[2]
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
      : [];
    const clean = raw.replace(/\[DEP:[^\]]*\]/g, '').trim();
    return {
      requiresDep: true,
      depType,
      dependsOnCodes: codes,
      cleanDesc: clean,
    };
  }
  const clean = raw.replace(/\[INDEPENDENT\]/g, '').trim();
  return {
    requiresDep: false,
    depType: 'FS',
    dependsOnCodes: [],
    cleanDesc: clean,
  };
}

function buildDescription(
  desc: string,
  requiresDep: boolean,
  depType: string,
  dependsOnCodes: string[],
): string {
  const clean = desc
    .replace(/\[DEP:[^\]]*\]/g, '')
    .replace(/\[INDEPENDENT\]/g, '')
    .trim();
  if (requiresDep) {
    const codesStr =
      dependsOnCodes.length > 0 ? `:${dependsOnCodes.join(',')}` : '';
    const flag = `[DEP:${depType}${codesStr}]`;
    return clean ? `${flag} ${clean}` : flag;
  }
  return clean ? `[INDEPENDENT] ${clean}` : '[INDEPENDENT]';
}

export { parseDepFlags };

export default function TaskTypesTab() {
  const [taskTypes, setTaskTypes] = useState<any[]>([]);
  const [orgNodes, setOrgNodes] = useState<any[]>([]);
  const [priorities, setPriorities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [codeManual, setCodeManual] = useState(false);
  const [description, setDescription] = useState('');
  const [ownerNodeId, setOwnerNodeId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(1);
  const [requiresEvidence, setRequiresEvidence] = useState(false);
  const [isMandatory, setIsMandatory] = useState(true);
  const [defaultDueDays, setDefaultDueDays] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [requiresDependency, setRequiresDependency] = useState(false);
  const [defaultDepType, setDefaultDepType] = useState('FS');
  const [dependsOnCodes, setDependsOnCodes] = useState<string[]>([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ttRes, priRes, orgData] = await Promise.all([
        getTaskTypes(),
        getTaskPriorities(),
        getOrganizationOptions(),
      ]);
      
      // Handle both paginated response { data: [], meta: {} } and direct array response
      const taskTypesData = Array.isArray(ttRes) ? ttRes : ttRes?.data || [];
      const prioritiesData = Array.isArray(priRes) ? priRes : priRes?.data || [];
      
      setTaskTypes(taskTypesData);
      setPriorities(prioritiesData.filter((p: any) => p.is_active));
      setOrgNodes(orgData?.nodes || []);
    } catch (err) {
      console.error(err);
      setTaskTypes([]);
      setPriorities([]);
      setOrgNodes([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!codeManual) setCode(generateCodeFromName(val));
  };

  const handleCodeChange = (val: string) => {
    setCode(val.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
    setCodeManual(true);
  };

  const openCreate = () => {
    setEditingItem(null);
    setName('');
    setCode('');
    setCodeManual(false);
    setDescription('');
    setOwnerNodeId('');
    setPriorityId('');
    setEstimatedHours(1);
    setRequiresEvidence(false);
    setIsMandatory(true);
    setDefaultDueDays(1);
    setIsActive(true);
    setRequiresDependency(false);
    setDefaultDepType('FS');
    setDependsOnCodes([]);
    setModalOpen(true);
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    setName(item.name);
    setCode(item.code);
    setCodeManual(true);
    const parsed = parseDepFlags(item.description);
    setDescription(parsed.cleanDesc);
    setRequiresDependency(parsed.requiresDep);
    setDefaultDepType(parsed.depType);
    setDependsOnCodes(parsed.dependsOnCodes);
    setOwnerNodeId(item.owner_node_id);
    setPriorityId(item.priority_id);
    setEstimatedHours(Number(item.estimated_hours));
    setRequiresEvidence(item.requires_evidence);
    setIsMandatory(item.is_mandatory);
    setDefaultDueDays(item.default_due_days);
    setIsActive(item.is_active);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const data: any = {
        code,
        name,
        description: buildDescription(
          description,
          requiresDependency,
          defaultDepType,
          dependsOnCodes,
        ),
        owner_node_id: ownerNodeId,
        priority_id: priorityId,
        estimated_hours: estimatedHours,
        requires_evidence: requiresEvidence,
        is_mandatory: isMandatory,
        default_due_days: defaultDueDays,
      };
      if (editingItem) {
        data.is_active = isActive;
        await updateTaskType(editingItem.id, data);
      } else {
        await createTaskType(data);
      }
      setModalOpen(false);
      loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  // Ensure taskTypes is always an array before filtering
  const safeTaskTypes = Array.isArray(taskTypes) ? taskTypes : [];
  const otherTaskTypes = safeTaskTypes.filter(
    (tt) => tt.code !== code && tt.is_active,
  );

  const toggleDependsOn = (taskCode: string) => {
    setDependsOnCodes((prev) =>
      prev.includes(taskCode)
        ? prev.filter((c) => c !== taskCode)
        : [...prev, taskCode],
    );
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 12px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000',
    outline: 'none',
    backgroundColor: '#fff',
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
        <span style={{ fontSize: '14px' }}>Loading task types...</span>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#dcfce7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ListChecks size={18} color="#16a34a" />
          </div>
          <div>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: '800',
                color: '#0a0f1a',
                margin: 0,
              }}
            >
              Task Types
            </h2>
            <p
              style={{
                fontSize: '12px',
                color: '#64748b',
                margin: 0,
              }}
            >
              Define reusable onboarding task templates with dependencies
            </p>
          </div>
        </div>
        <button
          onClick={openCreate}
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
          <Plus size={14} /> Add Task Type
        </button>
      </div>

      {/* Table */}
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
                  'Code',
                  'Name',
                  'Owner',
                  'Priority',
                  'Days',
                  'Hours',
                  'Dependency',
                  'Depends On',
                  'Mandatory',
                  'Status',
                  '',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '12px 14px',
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
              {safeTaskTypes.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    style={{
                      padding: '40px',
                      textAlign: 'center',
                      fontSize: '13px',
                      color: '#64748b',
                    }}
                  >
                    No task types yet
                  </td>
                </tr>
              ) : (
                safeTaskTypes.map((tt) => {
                  const parsed = parseDepFlags(tt.description);
                  return (
                    <tr
                      key={tt.id}
                      style={{ borderBottom: '1px solid #e2e8f0' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor =
                          '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor =
                          'transparent';
                      }}
                    >
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontFamily: 'monospace',
                            fontWeight: '600',
                            padding: '2px 6px',
                            backgroundColor: '#f1f5f9',
                            borderRadius: '4px',
                            color: '#1e293b',
                          }}
                        >
                          {tt.code}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#0f172a',
                        }}
                      >
                        {tt.name}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          fontSize: '12px',
                          color: '#475569',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Building2 size={11} color="#94a3b8" />
                          {tt.organization_nodes?.name || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {tt.task_priorities ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '700',
                              backgroundColor: `${tt.task_priorities.color || '#64748b'}20`,
                              color:
                                tt.task_priorities.color || '#64748b',
                            }}
                          >
                            <Flag size={9} />
                            {tt.task_priorities.name}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          fontSize: '13px',
                          color: '#475569',
                          fontWeight: '600',
                        }}
                      >
                        {tt.default_due_days}d
                      </td>
                      <td
                        style={{
                          padding: '12px 14px',
                          fontSize: '12px',
                          color: '#475569',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Clock size={11} />
                          {Number(tt.estimated_hours)}h
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: parsed.requiresDep
                              ? '#fef3c7'
                              : '#f0fdf4',
                            color: parsed.requiresDep
                              ? '#d97706'
                              : '#16a34a',
                          }}
                        >
                          {parsed.requiresDep ? (
                            <>
                              <Link2 size={9} /> {parsed.depType}
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={9} /> Independent
                            </>
                          )}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {parsed.requiresDep &&
                        parsed.dependsOnCodes.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '3px',
                            }}
                          >
                            {parsed.dependsOnCodes.map((dc) => (
                              <span
                                key={dc}
                                style={{
                                  fontSize: '10px',
                                  fontFamily: 'monospace',
                                  fontWeight: '600',
                                  padding: '2px 5px',
                                  backgroundColor: '#ede9fe',
                                  borderRadius: '3px',
                                  color: '#7c3aed',
                                }}
                              >
                                {dc}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span
                            style={{
                              fontSize: '11px',
                              color: '#94a3b8',
                            }}
                          >
                            —
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            color: tt.is_mandatory
                              ? '#16a34a'
                              : '#94a3b8',
                          }}
                        >
                          {tt.is_mandatory ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: tt.is_active
                              ? '#dcfce7'
                              : '#fee2e2',
                            color: tt.is_active
                              ? '#16a34a'
                              : '#dc2626',
                          }}
                        >
                          {tt.is_active ? (
                            <CheckCircle2 size={9} />
                          ) : (
                            <AlertTriangle size={9} />
                          )}
                          {tt.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          onClick={() => openEdit(tt)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0',
                            backgroundColor: '#dbeafe',
                            cursor: 'pointer',
                          }}
                        >
                          <Edit2 size={13} color="#2563eb" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========== MODAL ========== */}
      {modalOpen && (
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
              width: '640px',
              maxWidth: '90%',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px',
                borderBottom: '1px solid #e2e8f0',
                flexShrink: 0,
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
                <ListChecks size={18} color="#16a34a" />{' '}
                {editingItem ? 'Edit' : 'Create'} Task Type
              </h3>
              <button
                onClick={() => setModalOpen(false)}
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

            {/* Body */}
            <div
              style={{ flex: 1, overflow: 'auto', padding: '20px' }}
            >
              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  style={inputStyle}
                  placeholder="e.g. IT Equipment Setup"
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
                    backgroundColor: codeManual ? '#fff' : '#f8fafc',
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={inputStyle}
                  placeholder="Optional description"
                />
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
                  <label style={labelStyle}>Owner Node *</label>
                  <select
                    value={ownerNodeId}
                    onChange={(e) => setOwnerNodeId(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">Select node</option>
                    {orgNodes.map((n: any) => (
                      <option key={n.id} value={n.id}>
                        {n.name} ({n.organization_node_types?.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Priority *</label>
                  <select
                    value={priorityId}
                    onChange={(e) => setPriorityId(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">Select priority</option>
                    {priorities.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: editingItem
                    ? '1fr 1fr 1fr'
                    : '1fr 1fr',
                  gap: '16px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <label style={labelStyle}>
                    Default Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={defaultDueDays}
                    onChange={(e) =>
                      setDefaultDueDays(
                        parseInt(e.target.value) || 1,
                      )
                    }
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Estimated Hours</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={estimatedHours}
                    onChange={(e) =>
                      setEstimatedHours(
                        parseFloat(e.target.value) || 1,
                      )
                    }
                    style={inputStyle}
                  />
                </div>
                {editingItem && (
                  <div>
                    <label style={labelStyle}>Active</label>
                    <select
                      value={isActive ? 'true' : 'false'}
                      onChange={(e) =>
                        setIsActive(e.target.value === 'true')
                      }
                      style={inputStyle}
                    >
                      <option value="true">Active</option>
                      <option value="false">Inactive</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Properties */}
              <div
                style={{
                  padding: '16px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  marginBottom: '16px',
                }}
              >
                <p
                  style={{
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#1e293b',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                    margin: '0 0 14px',
                  }}
                >
                  Task Properties
                </p>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isMandatory}
                      onChange={(e) =>
                        setIsMandatory(e.target.checked)
                      }
                      style={{
                        width: '16px',
                        height: '16px',
                        marginTop: '2px',
                      }}
                    />
                    <div>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#1e293b',
                        }}
                      >
                        Mandatory Task
                      </span>
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: '11px',
                          color: '#94a3b8',
                          fontWeight: '400',
                        }}
                      >
                        Must be completed before onboarding finishes
                      </p>
                    </div>
                  </label>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={requiresEvidence}
                      onChange={(e) =>
                        setRequiresEvidence(e.target.checked)
                      }
                      style={{
                        width: '16px',
                        height: '16px',
                        marginTop: '2px',
                      }}
                    />
                    <div>
                      <span
                        style={{
                          fontSize: '13px',
                          fontWeight: '600',
                          color: '#1e293b',
                        }}
                      >
                        Requires Evidence
                      </span>
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: '11px',
                          color: '#94a3b8',
                          fontWeight: '400',
                        }}
                      >
                        Proof of completion must be uploaded
                      </p>
                    </div>
                  </label>

                  {/* Dependency section */}
                  <div>
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={requiresDependency}
                        onChange={(e) => {
                          setRequiresDependency(e.target.checked);
                          if (!e.target.checked)
                            setDependsOnCodes([]);
                        }}
                        style={{
                          width: '16px',
                          height: '16px',
                          marginTop: '2px',
                        }}
                      />
                      <div>
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: '600',
                            color: '#1e293b',
                          }}
                        >
                          Requires Dependency
                        </span>
                        <p
                          style={{
                            margin: '2px 0 0',
                            fontSize: '11px',
                            color: '#94a3b8',
                            fontWeight: '400',
                          }}
                        >
                          This task needs another task to complete first
                        </p>
                      </div>
                    </label>

                    {requiresDependency && (
                      <div
                        style={{
                          marginTop: '12px',
                          marginLeft: '26px',
                          padding: '16px',
                          backgroundColor: '#fff',
                          borderRadius: '8px',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        {/* Dependency type */}
                        <label
                          style={{
                            ...labelStyle,
                            marginBottom: '10px',
                          }}
                        >
                          Dependency Type
                        </label>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '6px',
                            marginBottom: '16px',
                          }}
                        >
                          {DEP_TYPE_OPTIONS.map((dt) => (
                            <label
                              key={dt.code}
                              style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: '8px',
                                padding: '8px 10px',
                                borderRadius: '6px',
                                border:
                                  defaultDepType === dt.code
                                    ? '2px solid #7c3aed'
                                    : '1px solid #e2e8f0',
                                backgroundColor:
                                  defaultDepType === dt.code
                                    ? '#faf5ff'
                                    : '#fff',
                                cursor: 'pointer',
                                transition: 'all 0.15s',
                              }}
                            >
                              <input
                                type="radio"
                                name="depType"
                                value={dt.code}
                                checked={defaultDepType === dt.code}
                                onChange={() =>
                                  setDefaultDepType(dt.code)
                                }
                                style={{
                                  width: '14px',
                                  height: '14px',
                                  marginTop: '2px',
                                  accentColor: '#7c3aed',
                                }}
                              />
                              <div>
                                <span
                                  style={{
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    color:
                                      defaultDepType === dt.code
                                        ? '#7c3aed'
                                        : '#0f172a',
                                    fontFamily: 'monospace',
                                  }}
                                >
                                  {dt.code}
                                </span>
                                <span
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: '500',
                                    color: '#64748b',
                                    marginLeft: '6px',
                                  }}
                                >
                                  {dt.name}
                                </span>
                                <p
                                  style={{
                                    margin: '2px 0 0',
                                    fontSize: '10px',
                                    color: '#94a3b8',
                                    lineHeight: '1.3',
                                  }}
                                >
                                  {dt.desc}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>

                        {/* Depends on which tasks */}
                        <label
                          style={{
                            ...labelStyle,
                            marginBottom: '8px',
                          }}
                        >
                          Depends On Which Task(s)
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: '500',
                              color: '#94a3b8',
                              textTransform: 'none',
                              marginLeft: '6px',
                            }}
                          >
                            (select predecessors)
                          </span>
                        </label>

                        {otherTaskTypes.length === 0 ? (
                          <p
                            style={{
                              fontSize: '11px',
                              color: '#d97706',
                              margin: 0,
                              padding: '8px 10px',
                              backgroundColor: '#fffbeb',
                              borderRadius: '4px',
                              border: '1px solid #fde68a',
                            }}
                          >
                            No other task types available. Create more
                            task types to define dependencies.
                          </p>
                        ) : (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px',
                              maxHeight: '200px',
                              overflowY: 'auto',
                              padding: '4px 0',
                            }}
                          >
                            {otherTaskTypes.map((tt) => {
                              const isSelected =
                                dependsOnCodes.includes(tt.code);
                              return (
                                <label
                                  key={tt.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '8px 10px',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    transition: 'all 0.1s',
                                    border: isSelected
                                      ? '1px solid #7c3aed'
                                      : '1px solid #e2e8f0',
                                    backgroundColor: isSelected
                                      ? '#faf5ff'
                                      : '#fff',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() =>
                                      toggleDependsOn(tt.code)
                                    }
                                    style={{
                                      width: '15px',
                                      height: '15px',
                                      accentColor: '#7c3aed',
                                    }}
                                  />
                                  <div style={{ flex: 1 }}>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                      }}
                                    >
                                      <span
                                        style={{
                                          fontSize: '12px',
                                          fontWeight: '600',
                                          color: '#0f172a',
                                        }}
                                      >
                                        {tt.name}
                                      </span>
                                      <span
                                        style={{
                                          fontSize: '10px',
                                          fontFamily: 'monospace',
                                          fontWeight: '600',
                                          padding: '1px 5px',
                                          backgroundColor: '#f1f5f9',
                                          borderRadius: '3px',
                                          color: '#64748b',
                                        }}
                                      >
                                        {tt.code}
                                      </span>
                                    </div>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        marginTop: '2px',
                                      }}
                                    >
                                      <span
                                        style={{
                                          fontSize: '10px',
                                          color: '#94a3b8',
                                        }}
                                      >
                                        {tt.default_due_days}d
                                      </span>
                                      {tt.organization_nodes && (
                                        <span
                                          style={{
                                            fontSize: '10px',
                                            color: '#94a3b8',
                                          }}
                                        >
                                          {tt.organization_nodes.name}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  {isSelected && (
                                    <CheckCircle2
                                      size={14}
                                      color="#7c3aed"
                                    />
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {dependsOnCodes.length > 0 && (
                          <div
                            style={{
                              marginTop: '10px',
                              padding: '8px 10px',
                              backgroundColor: '#faf5ff',
                              borderRadius: '6px',
                              border: '1px solid #e9d5ff',
                            }}
                          >
                            <p
                              style={{
                                margin: 0,
                                fontSize: '11px',
                                color: '#7c3aed',
                                fontWeight: '600',
                              }}
                            >
                              This task ({code || 'new'}) depends on:{' '}
                              {dependsOnCodes.map((dc, i) => (
                                <span key={dc}>
                                  <span
                                    style={{
                                      fontFamily: 'monospace',
                                      fontWeight: '700',
                                    }}
                                  >
                                    {dc}
                                  </span>
                                  {i < dependsOnCodes.length - 1
                                    ? ', '
                                    : ''}
                                </span>
                              ))}{' '}
                              (
                              {DEP_TYPE_OPTIONS.find(
                                (d) => d.code === defaultDepType,
                              )?.name || defaultDepType}
                              )
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                padding: '20px',
                borderTop: '1px solid #e2e8f0',
                flexShrink: 0,
              }}
            >
              <button
                onClick={() => setModalOpen(false)}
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
                disabled={
                  saving ||
                  !code ||
                  !name ||
                  !ownerNodeId ||
                  !priorityId
                }
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor:
                    saving || !code || !name
                      ? '#94a3b8'
                      : '#0a0f1a',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                {saving && (
                  <Loader2 size={14} className="animate-spin" />
                )}{' '}
                {editingItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}