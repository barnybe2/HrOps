'use client';

import { useEffect, useState } from 'react';
import { getEmployees, activateEmployee, deactivateEmployee } from '@/services/employee.service';
import {
  Search, Filter, Loader2, Eye, Edit2, UserCheck, UserX,
  Users, X, Building2, Dot, Circle,
} from 'lucide-react';

interface Props {
  onEdit: (employee: any) => void;
  onView: (employee: any) => void;
}

export default function EmployeeTable({ onEdit, onView }: Props) {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [debounced, setDebounced] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    loadEmployees();
  }, []);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      setEmployees((await getEmployees()) || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (emp: any) => {
    const act = emp.is_active ? 'deactivate' : 'activate';
    if (
      !confirm(
        `${act.charAt(0).toUpperCase() + act.slice(1)} ${emp.full_name || `${emp.first_name} ${emp.last_name}`}?`,
      )
    )
      return;
    setTogglingId(emp.id);
    try {
      if (emp.is_active) await deactivateEmployee(emp.id);
      else await activateEmployee(emp.id);
      loadEmployees();
    } catch (e: any) {
      alert(e?.response?.data?.message || 'Failed');
    } finally {
      setTogglingId(null);
    }
  };

  const filtered = employees.filter((emp) => {
    const name = (
      emp.full_name || `${emp.first_name} ${emp.last_name}`
    ).toLowerCase();
    const code = (emp.employee_code || '').toLowerCase();
    const manual = (emp.manual_employee_code || '').toLowerCase();
    const mail = (emp.email || '').toLowerCase();
    const q = debounced.toLowerCase();
    const ms =
      !q ||
      name.includes(q) ||
      code.includes(q) ||
      manual.includes(q) ||
      mail.includes(q);
    const mf =
      statusFilter === 'all' ||
      (statusFilter === 'active' && emp.is_active) ||
      (statusFilter === 'inactive' && !emp.is_active);
    return ms && mf;
  });

  const hasFilters = search || statusFilter !== 'all';

  const fmtDate = (d: string | null) =>
    d
      ? new Date(d).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : '—';

  const getOrgSegments = (emp: any): string[] => {
    if (emp.organization_path?.length > 0)
      return emp.organization_path.map((p: any) => p.name);
    if (emp.organization_path_display)
      return emp.organization_path_display.split(' > ');
    const node = emp.organization_nodes;
    if (!node) return ['—'];
    const parent = node.organization_nodes?.name;
    return parent ? [parent, node.name] : [node.name];
  };

  const getRoleType = (emp: any) => {
    const p = emp.organization_node_roles?.find(
      (r: any) => r.is_primary && r.is_active,
    );
    return p?.organization_role_types?.name || '—';
  };

  const actionBtn: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#fff',
    cursor: 'pointer',
    transition: 'background-color 0.15s',
  };

  const inputBase: React.CSSProperties = {
    width: '100%',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '10px 14px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#000',
    outline: 'none',
    backgroundColor: '#fff',
    boxSizing: 'border-box',
  };

  return (
    <div>
      {/* Filters */}
      <div
        style={{
          backgroundColor: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '20px 24px',
          marginBottom: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Filter size={16} color="#0f172a" />
            <span
              style={{
                fontSize: '14px',
                fontWeight: '700',
                color: '#0f172a',
              }}
            >
              Search & Filter
            </span>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>
              ({filtered.length} of {employees.length})
            </span>
          </div>
          {hasFilters && (
            <button
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '5px 12px',
                borderRadius: '6px',
                backgroundColor: '#fee2e2',
                color: '#dc2626',
                fontSize: '12px',
                fontWeight: '600',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <X size={12} /> Clear
            </button>
          )}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 200px',
            gap: '12px',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              placeholder="Search by name, code, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...inputBase, paddingLeft: '42px' }}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{ ...inputBase, cursor: 'pointer' }}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          overflow: 'hidden',
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {[
                  'Employee',
                  'Organization',
                  'Role',
                  'Position',
                  'Hire Date',
                  'Status',
                  'Actions',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '14px 20px',
                      textAlign: 'left',
                      fontSize: '11px',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                      color: '#fff',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: '60px',
                      textAlign: 'center',
                      color: '#64748b',
                    }}
                  >
                    <Loader2
                      size={28}
                      style={{
                        margin: '0 auto 10px',
                        animation: 'spin 1s linear infinite',
                      }}
                    />
                    <p
                      style={{
                        margin: 0,
                        fontSize: '14px',
                        fontWeight: '500',
                      }}
                    >
                      Loading employees...
                    </p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ padding: '60px', textAlign: 'center' }}
                  >
                    <Users
                      size={44}
                      color="#cbd5e1"
                      style={{ margin: '0 auto 14px' }}
                    />
                    <p
                      style={{
                        fontSize: '15px',
                        fontWeight: '600',
                        color: '#64748b',
                        margin: '0 0 4px',
                      }}
                    >
                      No employees found
                    </p>
                    <p
                      style={{
                        fontSize: '12px',
                        color: '#94a3b8',
                        margin: 0,
                      }}
                    >
                      {hasFilters
                        ? 'Adjust your filters'
                        : 'Create your first employee'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const name =
                    emp.full_name ||
                    `${emp.first_name} ${emp.last_name}`;
                  const initials =
                    `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`.toUpperCase();
                  const segments = getOrgSegments(emp);
                  const role = getRoleType(emp);
                  const pos = emp.positions?.title || '—';
                  const toggling = togglingId === emp.id;
                  const hasAccount = !!emp.users;

                  return (
                    <tr
                      key={emp.id}
                      style={{ borderBottom: '1px solid #f1f5f9' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor =
                          '#f8fafc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#fff';
                      }}
                    >
                      {/* Employee */}
                      <td style={{ padding: '16px 20px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '14px',
                          }}
                        >
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              backgroundColor: '#e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '14px',
                              fontWeight: '700',
                              color: '#0f172a',
                              flexShrink: 0,
                            }}
                          >
                            {initials}
                          </div>
                          <div>
                            <p
                              style={{
                                margin: 0,
                                fontSize: '14px',
                                fontWeight: '600',
                                color: '#0f172a',
                              }}
                            >
                              {name}
                            </p>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                marginTop: '3px',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '12px',
                                  color: '#64748b',
                                }}
                              >
                                {emp.employee_code}
                              </span>
                              {emp.manual_employee_code && (
                                <span
                                  style={{
                                    fontSize: '10px',
                                    color: '#94a3b8',
                                    fontFamily: 'monospace',
                                    padding: '1px 5px',
                                    backgroundColor: '#f1f5f9',
                                    borderRadius: '3px',
                                  }}
                                >
                                  {emp.manual_employee_code}
                                </span>
                              )}
                              {!hasAccount && (
                                <span
                                  style={{
                                    fontSize: '9px',
                                    fontWeight: '700',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    backgroundColor: '#fef3c7',
                                    color: '#d97706',
                                  }}
                                >
                                  No Account
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Organization path with dot separators */}
                      <td style={{ padding: '16px 20px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0',
                            flexWrap: 'wrap',
                          }}
                        >
                          <Building2
                            size={13}
                            color="#94a3b8"
                            style={{
                              marginRight: '6px',
                              flexShrink: 0,
                            }}
                          />
                          {segments.map((seg, i) => {
                            const isLast =
                              i === segments.length - 1;
                            return (
                              <span
                                key={i}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                }}
                              >
                                {i > 0 && (
                                  <Circle
                                    size={4}
                                    fill="#cbd5e1"
                                    color="#cbd5e1"
                                    style={{
                                      margin: '0 6px',
                                      flexShrink: 0,
                                    }}
                                  />
                                )}
                                <span
                                  style={{
                                    fontSize: '12px',
                                    fontWeight: isLast
                                      ? '700'
                                      : '500',
                                    color: isLast
                                      ? '#0f172a'
                                      : '#94a3b8',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {seg}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </td>

                      {/* Role */}
                      <td style={{ padding: '16px 20px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            backgroundColor: '#ede9fe',
                            color: '#7c3aed',
                            fontSize: '11px',
                            fontWeight: '700',
                          }}
                        >
                          {role}
                        </span>
                      </td>

                      {/* Position */}
                      <td
                        style={{
                          padding: '16px 20px',
                          fontSize: '13px',
                          fontWeight: '500',
                          color: '#475569',
                        }}
                      >
                        {pos}
                      </td>

                      {/* Hire Date */}
                      <td
                        style={{
                          padding: '16px 20px',
                          fontSize: '12px',
                          fontWeight: '500',
                          color: '#475569',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {fmtDate(emp.hire_date)}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '16px 20px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: emp.is_active
                              ? '#dcfce7'
                              : '#fee2e2',
                            color: emp.is_active
                              ? '#16a34a'
                              : '#dc2626',
                          }}
                        >
                          {emp.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '16px 20px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <button
                            onClick={() => onView(emp)}
                            title="View"
                            style={{
                              ...actionBtn,
                              backgroundColor: '#f0f9ff',
                              borderColor: '#bae6fd',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#e0f2fe';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#f0f9ff';
                            }}
                          >
                            <Eye size={15} color="#0284c7" />
                          </button>
                          <button
                            onClick={() => onEdit(emp)}
                            title="Edit"
                            style={{
                              ...actionBtn,
                              backgroundColor: '#dbeafe',
                              borderColor: '#bfdbfe',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#bfdbfe';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor =
                                '#dbeafe';
                            }}
                          >
                            <Edit2 size={15} color="#2563eb" />
                          </button>
                          <button
                            onClick={() => handleToggle(emp)}
                            disabled={toggling}
                            title={
                              emp.is_active
                                ? 'Deactivate'
                                : 'Activate'
                            }
                            style={{
                              ...actionBtn,
                              backgroundColor: emp.is_active
                                ? '#dcfce7'
                                : '#fee2e2',
                              borderColor: emp.is_active
                                ? '#bbf7d0'
                                : '#fecaca',
                              opacity: toggling ? 0.5 : 1,
                              cursor: toggling
                                ? 'not-allowed'
                                : 'pointer',
                            }}
                            onMouseEnter={(e) => {
                              if (!toggling)
                                e.currentTarget.style.backgroundColor =
                                  emp.is_active
                                    ? '#bbf7d0'
                                    : '#fecaca';
                            }}
                            onMouseLeave={(e) => {
                              if (!toggling)
                                e.currentTarget.style.backgroundColor =
                                  emp.is_active
                                    ? '#dcfce7'
                                    : '#fee2e2';
                            }}
                          >
                            {toggling ? (
                              <Loader2
                                size={15}
                                style={{
                                  animation:
                                    'spin 1s linear infinite',
                                }}
                                color="#64748b"
                              />
                            ) : emp.is_active ? (
                              <UserX size={15} color="#dc2626" />
                            ) : (
                              <UserCheck size={15} color="#16a34a" />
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
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}