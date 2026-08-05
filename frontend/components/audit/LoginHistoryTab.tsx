'use client';

import { useEffect, useState, useCallback } from 'react';
import { getLoginHistory, exportLoginHistory } from '@/services/audit.service';
import type { LoginHistory, LoginHistorySummary, AuditDateRange } from '@/types/audit';
import {
  LogIn,
  CheckCircle,
  XCircle,
  Filter,
  ChevronLeft,
  ChevronRight,
  Globe,
  Monitor,
  Search,
  Calendar,
  Download,
  RefreshCw,
  Eye,
  X,
  Clock,
  User,
  AlertTriangle,
  Smartphone,
} from 'lucide-react';

const DATE_RANGE_OPTIONS: { value: AuditDateRange | ''; label: string }[] = [
  { value: '', label: 'All Time' },
  { value: '1d', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '90d', label: 'Last 90 Days' },
];

export default function LoginHistoryTab() {
  // Data state
  const [logs, setLogs] = useState<LoginHistory[]>([]);
  const [summary, setSummary] = useState<LoginHistorySummary>({
    totalAttempts: 0,
    successCount: 0,
    failedCount: 0,
  });

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 50;

  // Filter state
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState<AuditDateRange | ''>('');

  // UI state
  const [selectedLog, setSelectedLog] = useState<LoginHistory | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Load login history
  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getLoginHistory(page, limit, {
        search: search || undefined,
        status: status || undefined,
        range: range || undefined,
      });
      setLogs(response.data);
      setSummary(response.summary);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to load login history:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status, range]);

  // Load on filter change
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
      await exportLoginHistory({
        search: search || undefined,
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
    setStatus('');
    setRange('');
    setPage(1);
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
            <LogIn size={22} style={{ color: '#2563eb' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '700',
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                margin: 0,
              }}
            >
              Total Attempts
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '900',
                color: '#0f172a',
                margin: '4px 0 0 0',
              }}
            >
              {summary.totalAttempts.toLocaleString()}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dcfce7' }}>
            <CheckCircle size={22} style={{ color: '#16a34a' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '700',
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                margin: 0,
              }}
            >
              Successful
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '900',
                color: '#0f172a',
                margin: '4px 0 0 0',
              }}
            >
              {summary.successCount.toLocaleString()}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fee2e2' }}>
            <XCircle size={22} style={{ color: '#dc2626' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '700',
                color: '#64748b',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                margin: 0,
              }}
            >
              Failed
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '900',
                color: '#0f172a',
                margin: '4px 0 0 0',
              }}
            >
              {summary.failedCount.toLocaleString()}
            </h2>
          </div>
        </div>
      </div>

      {/* Filter Section */}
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
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} style={{ color: '#0f172a' }} />
            <h3
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
              }}
            >
              Search & Filter
            </h3>
          </div>
          <button
            onClick={handleResetFilters}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              fontSize: '12px',
              fontWeight: '600',
              color: '#64748b',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={12} />
            Reset
          </button>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          {/* Search Input */}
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
              placeholder="Search by username, name, IP address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              style={{
                width: '100%',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 40px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#0f172a',
                outline: 'none',
                backgroundColor: '#ffffff',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            style={{
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
              fontWeight: '500',
              color: '#0f172a',
              outline: 'none',
              backgroundColor: '#ffffff',
              minWidth: '150px',
              cursor: 'pointer',
            }}
          >
            <option value="">All Status</option>
            <option value="SUCCESS">Successful</option>
            <option value="FAILED">Failed</option>
          </select>

          {/* Date Range */}
          <div style={{ position: 'relative' }}>
            <Calendar
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
              size={14}
            />
            <select
              value={range}
              onChange={(e) => {
                setRange(e.target.value as AuditDateRange | '');
                setPage(1);
              }}
              style={{
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 36px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#0f172a',
                outline: 'none',
                backgroundColor: '#ffffff',
                minWidth: '160px',
                cursor: 'pointer',
              }}
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={handleSearch}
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
            }}
          >
            <Search size={14} />
            Search
          </button>

          <button
            onClick={handleExport}
            disabled={isExporting}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#059669',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              border: 'none',
              cursor: isExporting ? 'not-allowed' : 'pointer',
              opacity: isExporting ? 0.7 : 1,
            }}
          >
            <Download size={14} />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Login History Table */}
      <div
        style={{
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          overflow: 'hidden',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {['User', 'Status', 'IP Address', 'Device', 'Failure Reason', 'Date & Time', 'Actions'].map(
                  (header) => (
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
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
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
                    Loading...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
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
                    No login history found
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    style={{
                      borderBottom: '1px solid #e2e8f0',
                      transition: 'background-color 0.2s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    {/* User */}
                    <td style={{ padding: '14px 20px' }}>
                      <div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '13px',
                            fontWeight: '600',
                            color: '#0f172a',
                          }}
                        >
                          {log.users?.username || log.username_attempted || '-'}
                        </p>
                        {log.users?.employees?.full_name && (
                          <p
                            style={{
                              margin: '2px 0 0 0',
                              fontSize: '12px',
                              color: '#64748b',
                              fontWeight: '500',
                            }}
                          >
                            {log.users.employees.full_name}
                          </p>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td style={{ padding: '14px 20px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 12px',
                          borderRadius: '9999px',
                          backgroundColor:
                            log.login_status === 'SUCCESS' ? '#059669' : '#dc2626',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#ffffff',
                        }}
                      >
                        {log.login_status === 'SUCCESS' ? (
                          <CheckCircle size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        {log.login_status === 'SUCCESS' ? 'Success' : 'Failed'}
                      </span>
                    </td>

                    {/* IP Address */}
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Globe size={14} color="#64748b" />
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: '500',
                            color: '#0f172a',
                            fontFamily: 'monospace',
                          }}
                        >
                          {log.ip_address || '-'}
                        </span>
                      </div>
                    </td>

                    {/* Device */}
                    <td style={{ padding: '14px 20px', maxWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Monitor size={14} color="#64748b" style={{ flexShrink: 0 }} />
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: '500',
                            color: '#64748b',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {log.device_info || log.user_agent?.substring(0, 50) || '-'}
                        </span>
                      </div>
                    </td>

                    {/* Failure Reason */}
                    <td style={{ padding: '14px 20px', maxWidth: '200px' }}>
                      {log.failure_reason ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertTriangle
                            size={14}
                            color="#dc2626"
                            style={{ flexShrink: 0 }}
                          />
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: '600',
                              color: '#dc2626',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                            title={log.failure_reason}
                          >
                            {log.failure_reason}
                          </span>
                        </div>
                      ) : (
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: '500',
                            color: '#94a3b8',
                          }}
                        >
                          -
                        </span>
                      )}
                    </td>

                    {/* Date & Time */}
                    <td
                      style={{
                        padding: '14px 20px',
                        fontSize: '13px',
                        fontWeight: '500',
                        color: '#64748b',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {new Date(log.attempted_at).toLocaleString()}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '14px 20px' }}>
                      <button
                        onClick={() => setSelectedLog(log)}
                        style={{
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
                        }}
                        title="View Details"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#dbeafe';
                          e.currentTarget.style.borderColor = '#93c5fd';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#ffffff';
                          e.currentTarget.style.borderColor = '#e2e8f0';
                        }}
                      >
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
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderTop: '1px solid #e2e8f0',
              backgroundColor: '#f8fafc',
            }}
          >
            <p
              style={{
                fontSize: '13px',
                fontWeight: '600',
                color: '#64748b',
                margin: 0,
              }}
            >
              Page {page} of {totalPages} ({summary.totalAttempts.toLocaleString()}{' '}
              total records)
            </p>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor: page === 1 ? '#e2e8f0' : '#0f172a',
                  color: page === 1 ? '#94a3b8' : '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor: page === totalPages ? '#e2e8f0' : '#0f172a',
                  color: page === totalPages ? '#94a3b8' : '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ==================== LOGIN HISTORY DETAILS MODAL ==================== */}
      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '600px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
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
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#0f172a',
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <LogIn size={20} color="#2563eb" />
                Login Attempt Details
              </h3>
              <button
                onClick={() => setSelectedLog(null)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <X size={16} style={{ color: '#64748b' }} />
              </button>
            </div>

            {/* Modal Body */}
            <div
              style={{
                padding: '20px',
                overflowY: 'auto',
                maxHeight: 'calc(90vh - 140px)',
              }}
            >
              {/* Status Banner */}
              <div
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  backgroundColor:
                    selectedLog.login_status === 'SUCCESS' ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${selectedLog.login_status === 'SUCCESS' ? '#bbf7d0' : '#fecaca'}`,
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                {selectedLog.login_status === 'SUCCESS' ? (
                  <CheckCircle size={24} color="#16a34a" />
                ) : (
                  <XCircle size={24} color="#dc2626" />
                )}
                <div>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '700',
                      color:
                        selectedLog.login_status === 'SUCCESS'
                          ? '#166534'
                          : '#991b1b',
                      margin: 0,
                    }}
                  >
                    {selectedLog.login_status === 'SUCCESS'
                      ? 'Successful Login'
                      : 'Failed Login Attempt'}
                  </p>
                  <p
                    style={{
                      fontSize: '12px',
                      fontWeight: '500',
                      color:
                        selectedLog.login_status === 'SUCCESS'
                          ? '#16a34a'
                          : '#dc2626',
                      margin: '2px 0 0 0',
                    }}
                  >
                    {new Date(selectedLog.attempted_at).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Info Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <User size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      Username
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#0f172a',
                      margin: 0,
                    }}
                  >
                    {selectedLog.users?.username ||
                      selectedLog.username_attempted ||
                      '-'}
                  </p>
                </div>

                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <User size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      Full Name
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#0f172a',
                      margin: 0,
                    }}
                  >
                    {selectedLog.users?.employees?.full_name || '-'}
                  </p>
                </div>

                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <Globe size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      IP Address
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#0f172a',
                      margin: 0,
                      fontFamily: 'monospace',
                    }}
                  >
                    {selectedLog.ip_address || '-'}
                  </p>
                </div>

                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <Clock size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      Attempted At
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#0f172a',
                      margin: 0,
                    }}
                  >
                    {new Date(selectedLog.attempted_at).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Device Info */}
              {selectedLog.device_info && (
                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <Smartphone size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      Device Info
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '13px',
                      fontWeight: '500',
                      color: '#0f172a',
                      margin: 0,
                    }}
                  >
                    {selectedLog.device_info}
                  </p>
                </div>
              )}

              {/* User Agent */}
              {selectedLog.user_agent && (
                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#f8fafc',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    marginBottom: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <Monitor size={12} color="#64748b" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#64748b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      User Agent
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '12px',
                      fontWeight: '500',
                      color: '#64748b',
                      margin: 0,
                      wordBreak: 'break-all',
                    }}
                  >
                    {selectedLog.user_agent}
                  </p>
                </div>
              )}

              {/* Failure Reason */}
              {selectedLog.failure_reason && (
                <div
                  style={{
                    padding: '14px',
                    backgroundColor: '#fef2f2',
                    borderRadius: '8px',
                    border: '1px solid #fecaca',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      marginBottom: '6px',
                    }}
                  >
                    <AlertTriangle size={12} color="#dc2626" />
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: '700',
                        color: '#991b1b',
                        textTransform: 'uppercase',
                        margin: 0,
                      }}
                    >
                      Failure Reason
                    </p>
                  </div>
                  <p
                    style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#991b1b',
                      margin: 0,
                    }}
                  >
                    {selectedLog.failure_reason}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                padding: '16px 20px',
                borderTop: '1px solid #e2e8f0',
              }}
            >
              <button
                onClick={() => setSelectedLog(null)}
                style={{
                  padding: '10px 24px',
                  borderRadius: '8px',
                  backgroundColor: '#0f172a',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: '700',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}