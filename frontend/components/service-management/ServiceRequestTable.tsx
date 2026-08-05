// components/ServiceRequestTable.tsx
'use client';

import { useState } from 'react';
import {
  Search,
  Filter,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  ThumbsUp,
  Loader2,
  FileText,
  User,
  RotateCcw,
  Send,
} from 'lucide-react';
import type { ServiceRequest } from '@/services/service-requests.service';
import ViewServiceRequestModal from './ViewServiceRequestModal';

interface ServiceRequestTableProps {
  requests: ServiceRequest[];
  loading: boolean;
  onReview: (request: ServiceRequest) => void;
  onView?: (request: ServiceRequest) => void;
}

export default function ServiceRequestTable({
  requests,
  loading,
  onReview,
  onView,
}: ServiceRequestTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // View modal state
  const [viewRequest, setViewRequest] = useState<ServiceRequest | null>(null);

  const filteredRequests = requests.filter((req) => {
    const employee = req.employees_service_requests_employee_idToemployees;
    const matchesSearch =
      search === '' ||
      employee?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      employee?.employee_code?.toLowerCase().includes(search.toLowerCase()) ||
      req.request_reference?.toLowerCase().includes(search.toLowerCase()) ||
      req.service_types?.name?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const stats = {
    total: requests.length,
    pending: requests.filter(
      (r) => r.status === 'PENDING' || r.status === 'PENDING_HR_HEAD',
    ).length,
    pendingRevocation: requests.filter(
      (r) => r.status === 'PENDING_REVOCATION',
    ).length,
    completed: requests.filter((r) => r.status === 'COMPLETED').length,
    rejected: requests.filter((r) => r.status === 'REJECTED').length,
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string; icon: any }> = {
      PENDING: { bg: '#fef3c7', color: '#92400e', icon: Clock },
      PENDING_HR_HEAD: { bg: '#e0e7ff', color: '#4338ca', icon: Send },
      PENDING_REVOCATION: { bg: '#fce7f3', color: '#9d174d', icon: RotateCcw },
      APPROVED: { bg: '#dcfce7', color: '#166534', icon: CheckCircle },
      COMPLETED: { bg: '#dcfce7', color: '#166534', icon: CheckCircle },
      REJECTED: { bg: '#fee2e2', color: '#991b1b', icon: XCircle },
      REVOKED: { bg: '#fce7f3', color: '#9d174d', icon: RotateCcw },
    };
    const style = styles[status] || styles.PENDING;
    const Icon = style.icon;
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          borderRadius: '9999px',
          backgroundColor: style.bg,
          padding: '5px 12px',
          fontSize: '11px',
          fontWeight: '700',
          color: style.color,
        }}
      >
        <Icon size={12} />
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const cardStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 20px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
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
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  };

  const handleViewClick = (e: React.MouseEvent, request: ServiceRequest) => {
    e.preventDefault();
    e.stopPropagation();
    if (onView) {
      onView(request);
    } else {
      setViewRequest(request);
    }
  };

  const handleReviewClick = (e: React.MouseEvent, request: ServiceRequest) => {
    e.preventDefault();
    e.stopPropagation();
    onReview(request);
  };

  return (
    <div>
      {/* Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#dbeafe' }}>
            <FileText size={22} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Total
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {stats.total}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fef3c7' }}>
            <Clock size={22} style={{ color: '#d97706' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Pending
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {stats.pending}
            </h2>
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ ...iconBoxStyle, backgroundColor: '#fce7f3' }}>
            <RotateCcw size={22} style={{ color: '#9d174d' }} />
          </div>
          <div>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Revocation
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {stats.pendingRevocation}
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
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Completed
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {stats.completed}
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
                fontWeight: '600',
                color: '#000000',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              Rejected
            </p>
            <h2
              style={{
                fontSize: '28px',
                fontWeight: '800',
                color: '#000000',
                margin: '6px 0 0 0',
              }}
            >
              {stats.rejected}
            </h2>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#e2e8f0',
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
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          <Filter size={16} style={{ color: '#000000' }} />
          <h3
            style={{
              fontSize: '16px',
              fontWeight: '700',
              color: '#000000',
              margin: 0,
            }}
          >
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
              placeholder="Search by employee, reference, or service..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor: '#d1d5db',
                borderRadius: '8px',
                padding: '10px 12px 10px 40px',
                fontSize: '13px',
                fontWeight: '500',
                color: '#000000',
                outline: 'none',
                backgroundColor: '#ffffff',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '13px',
              fontWeight: '500',
              color: '#000000',
              outline: 'none',
              backgroundColor: '#ffffff',
              minWidth: '200px',
            }}
          >
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="PENDING_HR_HEAD">Pending HR Head</option>
            <option value="PENDING_REVOCATION">Pending Revocation</option>
            <option value="APPROVED">Approved</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected</option>
            <option value="REVOKED">Revoked</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '12px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#0f172a' }}>
                {[
                  'Reference',
                  'Employee',
                  'Service',
                  'Purpose',
                  'Status',
                  'Requested',
                  'Actions',
                ].map((header) => (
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
                  <td
                    colSpan={7}
                    style={{ padding: '48px 20px', textAlign: 'center' }}
                  >
                    <Loader2
                      size={24}
                      style={{
                        color: '#6b7280',
                        animation: 'spin 1s linear infinite',
                      }}
                    />
                  </td>
                </tr>
              ) : filteredRequests.length === 0 ? (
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
                    No requests found
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const employee =
                    req.employees_service_requests_employee_idToemployees;
                  
                  // Can review standard requests OR revocation requests
                  const canReview =
                    req.status === 'PENDING' ||
                    req.status === 'PENDING_HR_HEAD' ||
                    req.status === 'PENDING_REVOCATION';

                  const isRevocationReview = req.status === 'PENDING_REVOCATION';

                  return (
                    <tr
                      key={req.id}
                      style={{
                        borderBottomWidth: '1px',
                        borderBottomStyle: 'solid',
                        borderBottomColor: '#e2e8f0',
                        transition: 'background-color 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#dbeafe';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontSize: '12px',
                            fontWeight: '600',
                            color: '#1f2937',
                          }}
                        >
                          {req.request_reference || '-'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                          }}
                        >
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              backgroundColor: '#dbeafe',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <User size={14} style={{ color: '#1d4ed8' }} />
                          </div>
                          <div>
                            <p
                              style={{
                                margin: 0,
                                fontSize: '13px',
                                fontWeight: '600',
                                color: '#1f2937',
                              }}
                            >
                              {employee?.full_name || '-'}
                            </p>
                            <p
                              style={{
                                margin: '2px 0 0 0',
                                fontSize: '11px',
                                color: '#64748b',
                              }}
                            >
                              {employee?.employee_code || '-'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            borderRadius: '6px',
                            backgroundColor: '#eff6ff',
                            padding: '5px 12px',
                            fontSize: '11px',
                            fontWeight: '700',
                            color: '#2563eb',
                          }}
                        >
                          {req.service_types?.name || '-'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '12px',
                            color: '#64748b',
                            maxWidth: '200px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={req.purpose || ''}
                        >
                          {req.purpose || '-'}
                        </p>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        {getStatusBadge(req.status)}
                      </td>
                      <td
                        style={{
                          padding: '14px 20px',
                          fontSize: '12px',
                          color: '#64748b',
                        }}
                      >
                        {new Date(req.requested_at).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <button
                            onClick={(e) => handleViewClick(e, req)}
                            title="View Details"
                            type="button"
                            style={actionButtonStyle}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#f1f5f9';
                              e.currentTarget.style.borderColor = '#3b82f6';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#ffffff';
                              e.currentTarget.style.borderColor = '#e2e8f0';
                            }}
                          >
                            <Eye size={16} style={{ color: '#3b82f6' }} />
                          </button>
                          {canReview && (
                            <button
                              onClick={(e) => handleReviewClick(e, req)}
                              title={isRevocationReview ? 'Review Revocation' : 'Review Request'}
                              type="button"
                              style={{
                                ...actionButtonStyle,
                                backgroundColor: isRevocationReview ? '#fdf2f8' : '#ffffff',
                                borderColor: isRevocationReview ? '#f9a8d4' : '#e2e8f0',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = isRevocationReview ? '#fce7f3' : '#f0fdf4';
                                e.currentTarget.style.borderColor = isRevocationReview ? '#ec4899' : '#16a34a';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = isRevocationReview ? '#fdf2f8' : '#ffffff';
                                e.currentTarget.style.borderColor = isRevocationReview ? '#f9a8d4' : '#e2e8f0';
                              }}
                            >
                              {isRevocationReview ? (
                                <RotateCcw size={16} style={{ color: '#ec4899' }} />
                              ) : (
                                <ThumbsUp size={16} style={{ color: '#16a34a' }} />
                              )}
                            </button>
                          )}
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

      {/* View Modal */}
      <ViewServiceRequestModal
        open={!!viewRequest}
        request={viewRequest}
        onClose={() => setViewRequest(null)}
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