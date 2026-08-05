'use client';

import { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Settings,
  Loader2,
  AlertTriangle,
  Shield,
  RotateCcw,
} from 'lucide-react';
import type { ServiceType } from '@/services/service-types.service';

interface ServiceTypeTableProps {
  serviceTypes: ServiceType[];
  loading: boolean;
  onEdit: (serviceType: ServiceType) => void;
  onDelete: (serviceType: ServiceType) => void;
  onCreate: () => void;
  onManageTemplates: (serviceType: ServiceType) => void;
}

export default function ServiceTypeTable({
  serviceTypes,
  loading,
  onEdit,
  onDelete,
  onCreate,
  onManageTemplates,
}: ServiceTypeTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filteredTypes = serviceTypes.filter((type) => {
    const matchesSearch =
      search === '' ||
      type.name.toLowerCase().includes(search.toLowerCase()) ||
      type.code.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && type.is_active) ||
      (statusFilter === 'inactive' && !type.is_active);

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: serviceTypes.length,
    active: serviceTypes.filter((t) => t.is_active).length,
    withTemplates: serviceTypes.filter((t) => t.document_templates && t.document_templates.length > 0).length,
    totalRequests: serviceTypes.reduce((sum, t) => sum + (t._count?.service_requests || 0), 0),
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
    transition: 'all 0.2s ease',
  };

  return (
    <div>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <Settings size={22} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
              Total Types
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
              {stats.total}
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
              {stats.active}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <FileText size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
              With Templates
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
              {stats.withTemplates}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#e0e7ff' }}>
            <Clock size={22} style={{ color: '#4f46e5' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#000000', textTransform: 'uppercase', margin: 0 }}>
              Total Requests
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#000000', margin: '6px 0 0 0' }}>
              {stats.totalRequests}
            </h2>
          </div>
        </div>
      </div>

      {/* Filters Section */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
          <Filter size={16} style={{ color: '#000000' }} />
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#000000', margin: 0 }}>
            Search & Filter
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
                width: '100%',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 40px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#000000',
                outline: 'none',
                backgroundColor: '#ffffff',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
              fontWeight: '500',
              color: '#000000',
              outline: 'none',
              backgroundColor: '#ffffff',
              minWidth: '150px',
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={onCreate}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#0f172a',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Plus size={16} />
            Add Service Type
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          position: 'relative',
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
                {['Name', 'Code', 'Settings', 'Templates', 'Requests', 'Status', 'Actions'].map((header) => (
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
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center' }}>
                    <Loader2 size={24} style={{ color: '#6b7280', animation: 'spin 1s linear infinite' }} />
                  </td>
                </tr>
              ) : filteredTypes.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: '48px 20px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#64748b',
                    }}
                  >
                    No service types found
                  </td>
                </tr>
              ) : (
                filteredTypes.map((type) => (
                  <tr
                    key={type.id}
                    style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#dbeafe';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    <td style={{ padding: '14px 20px' }}>
                      <div>
                        <p style={{ fontSize: '13px', fontWeight: '700', color: '#1f2937', margin: 0 }}>
                          {type.name}
                        </p>
                        {type.description && (
                          <p style={{ fontSize: '11px', color: '#64748b', margin: '2px 0 0 0' }}>
                            {type.description.substring(0, 50)}...
                          </p>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          borderRadius: '6px',
                          backgroundColor: '#f1f5f9',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#475569',
                          fontFamily: 'monospace',
                        }}
                      >
                        {type.code}
                      </span>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {type.requires_approval && (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#dbeafe',
                              color: '#1d4ed8',
                              fontSize: '9px',
                              fontWeight: '700',
                            }}
                          >
                            Approval
                          </span>
                        )}
                        {type.auto_generate && (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#dcfce7',
                              color: '#16a34a',
                              fontSize: '9px',
                              fontWeight: '700',
                            }}
                          >
                            Auto
                          </span>
                        )}
                        {type.requires_hr_function_head_approval && (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#fef3c7',
                              color: '#d97706',
                              fontSize: '9px',
                              fontWeight: '700',
                            }}
                          >
                            HR Head
                          </span>
                        )}
                        {type.requires_previous_revocation && (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#fee2e2',
                              color: '#dc2626',
                              fontSize: '9px',
                              fontWeight: '700',
                            }}
                          >
                            Revoke First
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                      {type.document_templates?.length || 0}
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#1f2937' }}>
                      {type._count?.service_requests || 0}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      {type.is_active ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '9999px',
                            backgroundColor: '#059669',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#ffffff',
                          }}
                        >
                          Active
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '9999px',
                            backgroundColor: '#dc2626',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#ffffff',
                          }}
                        >
                          Inactive
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => onManageTemplates(type)}
                          title="Manage Templates"
                          style={actionButtonStyle}
                        >
                          <FileText size={16} style={{ color: '#2563eb' }} />
                        </button>
                        <button onClick={() => onEdit(type)} title="Edit" style={actionButtonStyle}>
                          <Edit2 size={16} style={{ color: '#d97706' }} />
                        </button>
                        <button onClick={() => onDelete(type)} title="Delete" style={actionButtonStyle}>
                          <Trash2 size={16} style={{ color: '#dc2626' }} />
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

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}