'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  getAuditLogs,
  getFilterOptions,
  exportAuditLogs,
} from '@/services/audit.service';
import type {
  AuditLog,
  AuditFilterOptions,
  AuditDateRange,
  AuditLogSummary,
} from '@/types/audit';
import {
  FileText,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  User,
  Shield,
  Hash,
  Download,
  Calendar,
  RefreshCw,
  Globe,
  Monitor,
} from 'lucide-react';

const DATE_RANGE_OPTIONS: { value: AuditDateRange | ''; label: string }[] = [
  { value: '', label: 'All Time' },
  { value: '1d', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
];

export default function AuditLogsTab() {
  // Data state
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [summary, setSummary] = useState<AuditLogSummary>({
    totalLogs: 0,
    successCount: 0,
    failedCount: 0,
  });
  const [filterOptions, setFilterOptions] = useState<AuditFilterOptions>({
    actions: [],
    entityTypes: [],
    statuses: [],
  });

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  // Filter state
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState<AuditDateRange | ''>('');

  // UI state
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Load filter options
  const loadFilterOptions = useCallback(async () => {
    try {
      const options = await getFilterOptions();
      setFilterOptions(options);
    } catch (error) {
      console.error('Failed to load filter options:', error);
    }
  }, []);

  // Load audit logs
  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getAuditLogs(page, limit, {
        search: search || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
        status: status || undefined,
        range: range || undefined,
      });
      setLogs(response.data);
      setSummary(response.summary);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, action, entityType, status, range]);

  // Initial load
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  // Load logs when filters change
  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Handle search
  const handleSearch = () => {
    setPage(1);
    loadLogs();
  };

  // Handle export - authenticated blob download
  const handleExport = async () => {
    setIsExporting(true);
    try {
      await exportAuditLogs({
        search: search || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
        status: status || undefined,
        range: range || undefined,
      });
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Reset filters
  const handleResetFilters = () => {
    setSearch('');
    setAction('');
    setEntityType('');
    setStatus('');
    setRange('');
    setPage(1);
  };

  // Format action label
  const formatActionLabel = (actionStr: string) => {
    return actionStr.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  // =========================
  // RENDER JSON VALUES (READABLE FORMAT)
  // =========================
  const renderJsonValues = (data: any, colorScheme: 'red' | 'green') => {
    if (!data) return null;

    const colors =
      colorScheme === 'red'
        ? {
            bg: '#fef2f2',
            border: '#fecaca',
            headerBg: '#fee2e2',
            keyColor: '#991b1b',
            valueColor: '#7f1d1d',
            divider: '#fecaca',
          }
        : {
            bg: '#f0fdf4',
            border: '#bbf7d0',
            headerBg: '#dcfce7',
            keyColor: '#166534',
            valueColor: '#14532d',
            divider: '#bbf7d0',
          };

    // If it's an array of objects - render as table
    if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
      // Get all unique keys from all objects
      const allKeys = Array.from(
        new Set(data.flatMap((item: any) => Object.keys(item)))
      );

      // Determine which columns to show (skip id, prefer readable fields)
      const priorityKeys = ['name', 'code', 'title', 'description', 'module_name', 'status', 'email', 'username'];
      const displayKeys = allKeys.sort((a, b) => {
        const aIdx = priorityKeys.indexOf(a);
        const bIdx = priorityKeys.indexOf(b);
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        if (a === 'id') return 1;
        if (b === 'id') return -1;
        return a.localeCompare(b);
      });

      return (
        <div
          style={{
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            overflow: 'hidden',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: colors.headerBg }}>
                  <th
                    style={{
                      padding: '8px 12px',
                      textAlign: 'left',
                      fontSize: '10px',
                      fontWeight: '700',
                      color: colors.keyColor,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      borderBottom: `1px solid ${colors.divider}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    #
                  </th>
                  {displayKeys.map((key) => (
                    <th
                      key={key}
                      style={{
                        padding: '8px 12px',
                        textAlign: 'left',
                        fontSize: '10px',
                        fontWeight: '700',
                        color: colors.keyColor,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        borderBottom: `1px solid ${colors.divider}`,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {key.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((item: any, index: number) => (
                  <tr
                    key={index}
                    style={{
                      backgroundColor: index % 2 === 0 ? colors.bg : '#ffffff',
                    }}
                  >
                    <td
                      style={{
                        padding: '8px 12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        color: colors.keyColor,
                        borderBottom:
                          index < data.length - 1 ? `1px solid ${colors.divider}` : 'none',
                      }}
                    >
                      {index + 1}
                    </td>
                    {displayKeys.map((key) => {
                      const value = item[key];
                      const isId = key === 'id' || key.endsWith('_id');

                      return (
                        <td
                          key={key}
                          style={{
                            padding: '8px 12px',
                            fontSize: '12px',
                            fontWeight: '500',
                            color: colors.valueColor,
                            borderBottom:
                              index < data.length - 1
                                ? `1px solid ${colors.divider}`
                                : 'none',
                            maxWidth: isId ? '120px' : '200px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontFamily: isId ? 'monospace' : 'inherit',
                          }}
                          title={typeof value === 'string' ? value : JSON.stringify(value)}
                        >
                          {typeof value === 'boolean'
                            ? value
                              ? '✓ Yes'
                              : '✗ No'
                            : typeof value === 'object'
                              ? JSON.stringify(value)
                              : String(value ?? '-')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div
            style={{
              padding: '6px 12px',
              backgroundColor: colors.headerBg,
              borderTop: `1px solid ${colors.divider}`,
            }}
          >
            <p
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: colors.keyColor,
                margin: 0,
              }}
            >
              {data.length} {data.length === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>
      );
    }

    // If it's a plain object - render key-value pairs
    if (typeof data === 'object' && !Array.isArray(data)) {
      const entries = Object.entries(data);
      if (entries.length === 0) return null;

      return (
        <div
          style={{
            backgroundColor: colors.bg,
            border: `1px solid ${colors.border}`,
            borderRadius: '8px',
            overflow: 'hidden',
          }}
        >
          {entries.map(([key, value], index) => (
            <div
              key={key}
              style={{
                display: 'flex',
                padding: '10px 14px',
                borderBottom: index < entries.length - 1 ? `1px solid ${colors.divider}` : 'none',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: colors.keyColor,
                  minWidth: '160px',
                  flexShrink: 0,
                }}
              >
                {key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: '500',
                  color: colors.valueColor,
                  wordBreak: 'break-all',
                }}
              >
                {typeof value === 'boolean'
                  ? value
                    ? '✓ Yes'
                    : '✗ No'
                  : typeof value === 'object'
                    ? JSON.stringify(value, null, 2)
                    : String(value ?? '-')}
              </span>
            </div>
          ))}
        </div>
      );
    }

    // Primitive values
    return (
      <div
        style={{
          padding: '10px 14px',
          backgroundColor: colors.bg,
          border: `1px solid ${colors.border}`,
          borderRadius: '8px',
          fontSize: '12px',
          fontWeight: '500',
          color: colors.valueColor,
        }}
      >
        {String(data)}
      </div>
    );
  };

  // Styles
  const cardStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#ffffff',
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

  return (
    <div>
      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <FileText size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>
              Total Logs
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>
              {summary.totalLogs.toLocaleString()}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <CheckCircle size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>
              Successful
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>
              {summary.successCount.toLocaleString()}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}>
            <XCircle size={22} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.03em', margin: 0 }}>
              Failed
            </p>
            <h2 style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a', margin: '4px 0 0 0' }}>
              {summary.failedCount.toLocaleString()}
            </h2>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} style={{ color: '#0f172a' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Search & Filter</h3>
          </div>
          <button onClick={handleResetFilters} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', borderRadius: '6px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', fontSize: '12px', fontWeight: '600', color: '#64748b', cursor: 'pointer' }}>
            <RefreshCw size={12} />
            Reset
          </button>
        </div>

        {/* First Row */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={16} />
            <input
              type="text"
              placeholder="Search by username, entity, action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              style={{ width: '100%', border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 40px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ position: 'relative' }}>
            <Calendar style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} size={14} />
            <select value={range} onChange={(e) => { setRange(e.target.value as AuditDateRange | ''); setPage(1); }} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px 10px 36px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '160px', cursor: 'pointer' }}>
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Second Row */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} style={{ flex: 1, border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <option value="">All Actions</option>
            {filterOptions.actions.map((act) => (
              <option key={act} value={act}>{formatActionLabel(act)}</option>
            ))}
          </select>

          <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} style={{ flex: 1, border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', cursor: 'pointer' }}>
            <option value="">All Entity Types</option>
            {filterOptions.entityTypes.map((et) => (
              <option key={et} value={et}>{et}</option>
            ))}
          </select>

          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '500', color: '#0f172a', outline: 'none', backgroundColor: '#ffffff', minWidth: '140px', cursor: 'pointer' }}>
            <option value="">All Status</option>
            <option value="SUCCESS">Success</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={handleSearch} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
            <Search size={14} />
            Search
          </button>
          <button onClick={handleExport} disabled={isExporting} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 24px', borderRadius: '8px', backgroundColor: '#059669', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: isExporting ? 'not-allowed' : 'pointer', opacity: isExporting ? 0.7 : 1 }}>
            <Download size={14} />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={{ borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['User', 'Action', 'Entity Type', 'Entity ID', 'Status', 'Date', 'Actions'].map((header) => (
                  <th key={header} style={{ padding: '14px 20px', textAlign: 'left', fontSize: '11px', fontWeight: '700', letterSpacing: '0.05em', textTransform: 'uppercase', color: '#ffffff' }}>
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>Loading...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '48px 20px', textAlign: 'center', fontSize: '14px', fontWeight: '500', color: '#64748b' }}>No audit logs found</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #e2e8f0', transition: 'background-color 0.2s ease' }} onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }} onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{log.username || '-'}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: '#0c4a6e', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{log.action}</span>
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '600', color: '#0f172a' }}>{log.entity_type}</td>
                    <td style={{ padding: '14px 20px', fontSize: '12px', fontWeight: '500', color: '#64748b', fontFamily: 'monospace', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.entity_id || '-'}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: log.status === 'SUCCESS' ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{log.status}</span>
                    </td>
                    <td style={{ padding: '14px 20px', fontSize: '13px', fontWeight: '500', color: '#64748b' }}>{new Date(log.created_at).toLocaleString()}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <button onClick={() => setSelectedLog(log)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }} title="View Details">
                        <Eye size={16} color="#2563eb" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
            <p style={{ fontSize: '13px', fontWeight: '600', color: '#64748b', margin: 0 }}>
              Page {page} of {totalPages} ({summary.totalLogs.toLocaleString()} total records)
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 16px', borderRadius: '8px', backgroundColor: page === 1 ? '#e2e8f0' : '#0f172a', color: page === 1 ? '#94a3b8' : '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>
                <ChevronLeft size={16} />
                Previous
              </button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 16px', borderRadius: '8px', backgroundColor: page === totalPages ? '#e2e8f0' : '#0f172a', color: page === totalPages ? '#94a3b8' : '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==================== AUDIT DETAILS MODAL ==================== */}
      {selectedLog && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }} onClick={() => setSelectedLog(null)}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={20} color="#2563eb" />
                Audit Log Details
              </h3>
              <button onClick={() => setSelectedLog(null)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff', cursor: 'pointer' }}>
                <X size={16} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '20px', overflowY: 'auto', maxHeight: 'calc(90vh - 140px)' }}>
              {/* Info Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <User size={12} color="#64748b" />
                    <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>User</p>
                  </div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', margin: 0 }}>{selectedLog.username || '-'}</p>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Shield size={12} color="#64748b" />
                    <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>Action</p>
                  </div>
                  <span style={{ display: 'inline-flex', padding: '4px 10px', borderRadius: '6px', backgroundColor: '#0c4a6e', fontSize: '12px', fontWeight: '700', color: '#ffffff' }}>{selectedLog.action}</span>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <FileText size={12} color="#64748b" />
                    <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>Entity Type</p>
                  </div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', margin: 0 }}>{selectedLog.entity_type}</p>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Hash size={12} color="#64748b" />
                    <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>Entity ID</p>
                  </div>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#0f172a', margin: 0, fontFamily: 'monospace', wordBreak: 'break-all' }}>{selectedLog.entity_id || '-'}</p>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: '0 0 6px 0' }}>Status</p>
                  <span style={{ display: 'inline-flex', padding: '5px 12px', borderRadius: '9999px', backgroundColor: selectedLog.status === 'SUCCESS' ? '#059669' : '#dc2626', fontSize: '11px', fontWeight: '700', color: '#ffffff' }}>{selectedLog.status}</span>
                </div>

                <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <Clock size={12} color="#64748b" />
                    <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>Date & Time</p>
                  </div>
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', margin: 0 }}>{new Date(selectedLog.created_at).toLocaleString()}</p>
                </div>

                {selectedLog.ip_address && (
                  <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <Globe size={12} color="#64748b" />
                      <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>IP Address</p>
                    </div>
                    <p style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', margin: 0, fontFamily: 'monospace' }}>{selectedLog.ip_address}</p>
                  </div>
                )}

                {selectedLog.user_agent && (
                  <div style={{ padding: '14px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', gridColumn: selectedLog.ip_address ? undefined : '1 / -1' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <Monitor size={12} color="#64748b" />
                      <p style={{ fontSize: '10px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', margin: 0 }}>User Agent</p>
                    </div>
                    <p style={{ fontSize: '12px', fontWeight: '500', color: '#64748b', margin: 0, wordBreak: 'break-all' }}>{selectedLog.user_agent}</p>
                  </div>
                )}
              </div>

              {/* Previous Values */}
              {selectedLog.old_values && (typeof selectedLog.old_values === 'object' ? Object.keys(selectedLog.old_values).length > 0 : true) && (
                <div style={{ marginBottom: '20px' }}>
                  <p style={{ fontSize: '13px', fontWeight: '700', color: '#991b1b', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <XCircle size={14} color="#dc2626" />
                    Previous Values
                  </p>
                  {renderJsonValues(selectedLog.old_values, 'red')}
                </div>
              )}

              {/* New Values */}
              {selectedLog.new_values && (typeof selectedLog.new_values === 'object' ? Object.keys(selectedLog.new_values).length > 0 : true) && (
                <div>
                  <p style={{ fontSize: '13px', fontWeight: '700', color: '#166534', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={14} color="#16a34a" />
                    New Values
                  </p>
                  {renderJsonValues(selectedLog.new_values, 'green')}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 20px', borderTop: '1px solid #e2e8f0' }}>
              <button onClick={() => setSelectedLog(null)} style={{ padding: '10px 24px', borderRadius: '8px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}