// AvailableServicesGrid.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  CheckCircle,
  ArrowRight,
  Zap,
  Shield,
  Loader2,
  Search,
  Edit3,
} from 'lucide-react';
import type { ServiceType } from '@/services/service-types.service';
import type { CanRequestResponse } from '@/services/service-requests.service';

interface AvailableServicesGridProps {
  services: ServiceType[];
  loading: boolean;
  onSelectService: (
    service: ServiceType,
    canRequest: CanRequestResponse,
  ) => void;
  checkCanRequest: (serviceTypeId: string) => Promise<CanRequestResponse>;
  /**
   * Optional: when set to a service-type id, the grid will auto-trigger
   * the click handler for that service once it appears in the list.
   * Used by the My Documents "Request New Document" flow.
   * The parent should clear it after consumption.
   */
  prefillServiceTypeId?: string | null;
  /**
   * Optional: called after the prefill has been consumed so the parent
   * can clear its state (avoids re-triggering on every render).
   */
  onPrefillConsumed?: () => void;
}

export default function AvailableServicesGrid({
  services,
  loading,
  onSelectService,
  checkCanRequest,
  prefillServiceTypeId,
  onPrefillConsumed,
}: AvailableServicesGridProps) {
  const [search, setSearch] = useState('');
  const [checkingService, setCheckingService] = useState<string | null>(null);

  const filteredServices = services.filter(
    (s) =>
      search === '' ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.description?.toLowerCase().includes(search.toLowerCase()),
  );

  const handleServiceClick = async (service: ServiceType) => {
    setCheckingService(service.id);
    try {
      const result = await checkCanRequest(service.id);
      onSelectService(service, result);
    } catch (error) {
      console.error('Failed to check request eligibility:', error);
    } finally {
      setCheckingService(null);
    }
  };

  // Auto-open the request modal for the prefilled service type.
  // We only fire it once: when the service becomes available AND the
  // prefill id matches. We also bail out if `checkingService` is set,
  // to avoid double-triggering.
  useEffect(() => {
    if (!prefillServiceTypeId) return;
    if (loading) return;
    if (services.length === 0) return;
    if (checkingService) return;

    const target = services.find((s) => s.id === prefillServiceTypeId);
    if (!target) return;

    // Consume immediately so re-renders don't fire again.
    onPrefillConsumed?.();
    handleServiceClick(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillServiceTypeId, loading, services]);

  // ──────────── Styles (longhand borders only) ────────────
  const searchWrapperStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  const emptyStateStyle: React.CSSProperties = {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e2e8f0',
    borderRadius: '12px',
    padding: '60px',
    textAlign: 'center',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  };

  return (
    <div>
      {/* Search */}
      <div style={searchWrapperStyle}>
        <div style={{ position: 'relative' }}>
          <Search
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
            }}
            size={18}
          />
          <input
            type="text"
            placeholder="Search available services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              borderWidth: '1px',
              borderStyle: 'solid',
              borderColor: '#d1d5db',
              borderRadius: '10px',
              padding: '14px 16px 14px 46px',
              fontSize: '14px',
              fontWeight: '500',
              color: '#000000',
              outline: 'none',
              backgroundColor: '#ffffff',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Services Grid */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center' }}>
          <Loader2
            size={32}
            style={{
              color: '#6b7280',
              animation: 'spin 1s linear infinite',
              margin: '0 auto',
            }}
          />
          <p
            style={{
              marginTop: '16px',
              fontSize: '14px',
              color: '#64748b',
            }}
          >
            Loading available services...
          </p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div style={emptyStateStyle}>
          <FileText
            size={48}
            style={{ color: '#cbd5e1', margin: '0 auto 16px' }}
          />
          <p
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#64748b',
              margin: 0,
            }}
          >
            No services available
          </p>
          <p
            style={{
              fontSize: '13px',
              color: '#94a3b8',
              marginTop: '8px',
            }}
          >
            {search
              ? 'Try a different search term'
              : 'Contact HR for more information'}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '20px',
          }}
        >
          {filteredServices.map((service) => (
            <div
              key={service.id}
              onClick={() => handleServiceClick(service)}
              style={{
                backgroundColor: '#ffffff',
                borderWidth: '1px',
                borderStyle: 'solid',
                borderColor:
                  prefillServiceTypeId === service.id
                    ? '#3b82f6'
                    : '#e2e8f0',
                borderRadius: '14px',
                padding: '24px',
                cursor:
                  checkingService === service.id ? 'wait' : 'pointer',
                transition: 'all 0.2s ease',
                position: 'relative',
                overflow: 'hidden',
                boxShadow:
                  prefillServiceTypeId === service.id
                    ? '0 8px 25px rgba(59, 130, 246, 0.15)'
                    : '0 1px 3px rgba(0,0,0,0.06)',
                transform:
                  prefillServiceTypeId === service.id
                    ? 'translateY(-2px)'
                    : 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#3b82f6';
                e.currentTarget.style.boxShadow =
                  '0 8px 25px rgba(59, 130, 246, 0.15)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                if (prefillServiceTypeId !== service.id) {
                  e.currentTarget.style.borderColor = '#e2e8f0';
                  e.currentTarget.style.boxShadow =
                    '0 1px 3px rgba(0,0,0,0.06)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }
              }}
            >
              {/* Loading overlay when checking eligibility */}
              {checkingService === service.id && (
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(255,255,255,0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 10,
                    borderRadius: '14px',
                  }}
                >
                  <Loader2
                    size={24}
                    style={{
                      color: '#3b82f6',
                      animation: 'spin 1s linear infinite',
                    }}
                  />
                </div>
              )}

              {/* Top: Icon + Badges */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                }}
              >
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '12px',
                    backgroundColor: '#dbeafe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FileText size={24} style={{ color: '#1d4ed8' }} />
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '6px',
                    flexWrap: 'wrap',
                  }}
                >
                  {service.auto_generate && (
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#dcfce7',
                        color: '#16a34a',
                        fontSize: '10px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Zap size={10} />
                      Auto
                    </span>
                  )}
                  {service.requires_approval && (
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#fef3c7',
                        color: '#d97706',
                        fontSize: '10px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Shield size={10} />
                      Approval
                    </span>
                  )}
                  {!service.auto_generate && (
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        backgroundColor: '#e0e7ff',
                        color: '#4338ca',
                        fontSize: '10px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Edit3 size={10} />
                      Input
                    </span>
                  )}
                </div>
              </div>

              {/* Service Name */}
              <h3
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '16px',
                  fontWeight: '700',
                  color: '#0f172a',
                }}
              >
                {service.name}
              </h3>

              {/* Description */}
              {service.description && (
                <p
                  style={{
                    margin: '0 0 16px 0',
                    fontSize: '13px',
                    color: '#64748b',
                    lineHeight: 1.5,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {service.description}
                </p>
              )}

              {/* Bottom: Validity + Request button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '16px',
                  borderTopWidth: '1px',
                  borderTopStyle: 'solid',
                  borderTopColor: '#f1f5f9',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {service.validity_period_days ? (
                    <>
                      <Clock size={12} style={{ color: '#64748b' }} />
                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                        Valid for {service.validity_period_days} days
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle size={12} style={{ color: '#16a34a' }} />
                      <span style={{ fontSize: '11px', color: '#64748b' }}>
                        No expiry
                      </span>
                    </>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: '#3b82f6',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: '600' }}>
                    Request
                  </span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}