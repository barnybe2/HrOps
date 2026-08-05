'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  ClipboardList,
  CheckSquare,
  Loader2,
} from 'lucide-react';
import PermissionGuard from '@/components/auth/PermissionGuard';

import {
  getAvailableServices,
  type ServiceType,
} from '@/services/service-types.service';
import {
  getMyServiceRequests,
  getMyDocuments,
  createServiceRequest,
  canRequestService,
  revokeServiceRequest,
  type ServiceRequest,
  type CreateServiceRequestDto,
  type CanRequestResponse,
  type RevokeServiceRequestDto,
} from '@/services/service-requests.service';

import AvailableServicesGrid from '@/components/service-management/AvailableServicesGrid';
import ServiceRequestModal from '@/components/service-management/ServiceRequestModal';
import MyDocumentsTable from '@/components/service-management/MyDocumentsTable';
import RevokeDocumentModal from '@/components/service-management/RevokeDocumentModal';

type Tab = 'available' | 'my-requests' | 'my-documents';

const TABS: Array<{ key: Tab; label: string; icon: any; description: string }> = [
  { key: 'available', label: 'Available Services', icon: FileText, description: 'Browse and request official documents and HR services' },
  { key: 'my-requests', label: 'My Requests', icon: ClipboardList, description: 'Track the status of your submitted service requests' },
  { key: 'my-documents', label: 'My Documents', icon: CheckSquare, description: 'View and manage your completed documents' },
];

export default function EmployeeServicesPage() {
  const [activeTab, setActiveTab] = useState<Tab>('available');
  const [loading, setLoading] = useState(true);

  const [availableServices, setAvailableServices] = useState<ServiceType[]>([]);
  const [myRequests, setMyRequests] = useState<ServiceRequest[]>([]);
  const [myDocuments, setMyDocuments] = useState<ServiceRequest[]>([]);

  const [selectedService, setSelectedService] = useState<ServiceType | null>(null);
  const [canRequestInfo, setCanRequestInfo] = useState<CanRequestResponse | null>(null);
  const [showRequestModal, setShowRequestModal] = useState(false);

  const [revokingDocument, setRevokingDocument] = useState<ServiceRequest | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [services, requests, docs] = await Promise.all([
        getAvailableServices(),
        getMyServiceRequests(),
        getMyDocuments(),
      ]);
      setAvailableServices(services);
      setMyRequests(requests);
      setMyDocuments(docs);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSelectService = (service: ServiceType, canRequest: CanRequestResponse) => {
    setSelectedService(service);
    setCanRequestInfo(canRequest);
    setShowRequestModal(true);
  };

  const handleCheckCanRequest = async (serviceTypeId: string): Promise<CanRequestResponse> => {
    return canRequestService(serviceTypeId);
  };

  const handleCreateRequest = async (data: CreateServiceRequestDto) => {
    await createServiceRequest(data);
    await loadData();
    setShowRequestModal(false);
    setSelectedService(null);
    setCanRequestInfo(null);
    setActiveTab('my-requests');
  };

  const handleRevokeDocument = async (data: RevokeServiceRequestDto, file: File) => {
    await revokeServiceRequest(data, file);
    await loadData();
    setRevokingDocument(null);
    setActiveTab('my-documents');
  };

  const handleDownloadDocument = (doc: ServiceRequest) => {
    alert('Download feature will be implemented with document generation');
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; color: string }> = {
      PENDING: { bg: '#fef3c7', color: '#92400e' },
      PENDING_HR_HEAD: { bg: '#e0e7ff', color: '#4338ca' },
      COMPLETED: { bg: '#f0fdf4', color: '#166534' },
      REJECTED: { bg: '#fef2f2', color: '#991b1b' },
      REVOKED: { bg: '#fdf2f8', color: '#9d174d' },
      PENDING_REVOCATION: { bg: '#fdf2f8', color: '#9d174d' },
    };
    const style = styles[status] || styles.PENDING;
    return (
      <span style={{
        display: 'inline-flex',
        borderRadius: '4px',
        backgroundColor: style.bg,
        padding: '2px 8px',
        fontSize: '10px',
        fontWeight: '700',
        color: style.color,
      }}>
        {status.replace(/_/g, ' ')}
      </span>
    );
  };

  const pendingCount = myRequests.filter(
    (r) => r.status === 'PENDING' || r.status === 'PENDING_HR_HEAD',
  ).length;

  const currentTab = TABS.find((t) => t.key === activeTab);

  return (
    <PermissionGuard permission="REQUEST_SERVICES">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Page Header */}
        <div>
          <h1 style={{
            fontSize: '22px',
            fontWeight: '800',
            color: '#0a0f1a',
            margin: '0 0 4px 0',
            letterSpacing: '-0.02em',
          }}>
            Document Services
          </h1>
          <p style={{
            fontSize: '13px',
            color: '#64748b',
            fontWeight: '500',
            margin: 0,
          }}>
            Request official documents and track your requests
          </p>
        </div>

        {/* Tabs + Context Bar */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          overflow: 'hidden',
          boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
        }}>
          {/* Tab buttons */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0',
            borderBottom: '1px solid #f1f5f9',
            backgroundColor: '#f8fafc',
            padding: '0 4px',
            overflowX: 'auto',
          }}>
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const Icon = tab.icon;
              const showBadge =
                (tab.key === 'my-requests' && pendingCount > 0) ||
                (tab.key === 'my-documents' && myDocuments.length > 0);
              const badgeValue = tab.key === 'my-requests' ? pendingCount : myDocuments.length;

              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  type="button"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '12px 18px',
                    fontSize: '12px',
                    fontWeight: isActive ? '700' : '500',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    backgroundColor: 'transparent',
                    color: isActive ? '#0f172a' : '#64748b',
                    whiteSpace: 'nowrap',
                    borderBottom: isActive ? '2px solid #0a0f1a' : '2px solid transparent',
                    marginBottom: '-1px',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = '#1f2937';
                      e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.02)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = '#64748b';
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <Icon size={14} style={{ color: isActive ? '#1d4ed8' : '#94a3b8', transition: 'color 0.15s' }} />
                  {tab.label}
                  {showBadge && (
                    <span style={{
                      padding: '1px 6px',
                      borderRadius: '4px',
                      backgroundColor: tab.key === 'my-requests'
                        ? (isActive ? '#fef3c7' : '#fef2f2')
                        : (isActive ? '#f0fdf4' : '#f1f5f9'),
                      color: tab.key === 'my-requests'
                        ? (isActive ? '#92400e' : '#dc2626')
                        : (isActive ? '#166534' : '#64748b'),
                      fontSize: '10px',
                      fontWeight: '700',
                      lineHeight: '16px',
                    }}>
                      {badgeValue}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active tab description bar */}
          {currentTab && (
            <div style={{
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#ffffff',
            }}>
              <currentTab.icon size={13} color="#1d4ed8" />
              <p style={{
                margin: 0,
                fontSize: '12px',
                color: '#64748b',
                fontWeight: '500',
              }}>
                {currentTab.description}
              </p>
            </div>
          )}
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'available' && (
            <AvailableServicesGrid
              services={availableServices}
              loading={loading}
              onSelectService={handleSelectService}
              checkCanRequest={handleCheckCanRequest}
            />
          )}

          {activeTab === 'my-requests' && (
            <div>
              {loading ? (
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '48px',
                  textAlign: 'center',
                }}>
                  <Loader2 size={24} style={{ color: '#94a3b8', animation: 'spin 1s linear infinite', margin: '0 auto' }} />
                </div>
              ) : myRequests.length === 0 ? (
                <div style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '48px',
                  textAlign: 'center',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                }}>
                  <ClipboardList size={36} style={{ color: '#e2e8f0', margin: '0 auto 12px' }} />
                  <p style={{ fontSize: '14px', fontWeight: '600', color: '#64748b', margin: '0 0 4px' }}>
                    No requests yet
                  </p>
                  <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                    Go to &quot;Available Services&quot; to make your first request
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {myRequests.map((req) => (
                    <div
                      key={req.id}
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '14px 16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                        transition: 'all 0.15s ease',
                        gap: '12px',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#cbd5e1';
                        e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.06)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#e2e8f0';
                        e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          backgroundColor: '#eff6ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <FileText size={16} style={{ color: '#1d4ed8' }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px', flexWrap: 'wrap' }}>
                            <h4 style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>
                              {req.service_types?.name}
                            </h4>
                            {getStatusBadge(req.status)}
                          </div>
                          <p style={{ margin: 0, fontSize: '11px', color: '#64748b' }}>
                            Ref: <span style={{ fontFamily: 'monospace', fontWeight: '600', color: '#475569' }}>{req.request_reference}</span>
                            <span style={{ margin: '0 6px', color: '#e2e8f0' }}>•</span>
                            {new Date(req.requested_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </p>
                          {req.purpose && (
                            <p style={{
                              margin: '3px 0 0', fontSize: '11px', color: '#94a3b8',
                              maxWidth: '380px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>
                              {req.purpose}
                            </p>
                          )}
                          {req.rejection_reason && (
                            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#dc2626', fontWeight: '600' }}>
                              Reason: {req.rejection_reason}
                            </p>
                          )}
                          {req.status === 'PENDING_REVOCATION' && req.revocation_letter_name && (
                            <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#9d174d', fontWeight: '500' }}>
                              Revocation letter: {req.revocation_letter_name}
                            </p>
                          )}
                        </div>
                      </div>

                      <p style={{
                        fontSize: '10px',
                        color: '#94a3b8',
                        textAlign: 'right',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        fontWeight: '500',
                      }}>
                        {new Date(req.requested_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'my-documents' && (
            <MyDocumentsTable
              documents={myDocuments}
              loading={loading}
              onDownload={handleDownloadDocument}
              onRevoke={(doc) => setRevokingDocument(doc)}
            />
          )}
        </div>
      </div>

      {/* Modals */}
      <ServiceRequestModal
        open={showRequestModal}
        service={selectedService}
        canRequestInfo={canRequestInfo}
        onClose={() => { setShowRequestModal(false); setSelectedService(null); setCanRequestInfo(null); }}
        onSubmit={handleCreateRequest}
      />

      <RevokeDocumentModal
        open={!!revokingDocument}
        document={revokingDocument}
        onClose={() => setRevokingDocument(null)}
        onSubmit={handleRevokeDocument}
      />

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </PermissionGuard>
  );
}