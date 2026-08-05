'use client';

import { useState } from 'react';
import { Server, Globe, Database, Shield, RefreshCw } from 'lucide-react';

type ServiceStatus = 'UP' | 'DOWN' | 'DEGRADED';

interface ServiceHealth {
  status: 'UP' | 'DOWN';
  latencyMs: number;
}

interface Props {
  api: ServiceHealth;
  database: ServiceHealth;
  authentication: ServiceHealth;
  lastUpdated?: Date | null;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function InfrastructurePanel({
  api,
  database,
  authentication,
  lastUpdated,
  onRefresh,
  isRefreshing = false,
}: Props) {
  // Determine effective status (UP, DOWN, or DEGRADED based on latency)
  const getEffectiveStatus = (service: ServiceHealth): ServiceStatus => {
    if (!service || service.status === 'DOWN') return 'DOWN';
    if (service.latencyMs > 200) return 'DEGRADED';
    return 'UP';
  };

  // Status badge styles
  const getStatusBadgeStyle = (status: ServiceStatus) => {
    let backgroundColor = '#059669'; // UP - green
    if (status === 'DOWN') backgroundColor = '#dc2626'; // red
    if (status === 'DEGRADED') backgroundColor = '#d97706'; // amber

    return {
      display: 'inline-flex',
      alignItems: 'center',
      borderRadius: '9999px',
      padding: '5px 12px',
      fontSize: '11px',
      fontWeight: '700' as const,
      color: '#ffffff',
      backgroundColor,
    };
  };

  // Icon background based on status
  const getIconBg = (status: ServiceStatus) => {
    if (status === 'DOWN') return '#fee2e2';
    if (status === 'DEGRADED') return '#fef3c7';
    return '#dcfce7';
  };

  // Icon color based on status
  const getIconColor = (status: ServiceStatus) => {
    if (status === 'DOWN') return '#dc2626';
    if (status === 'DEGRADED') return '#d97706';
    return '#16a34a';
  };

  // Latency color coding
  const getLatencyStyle = (ms: number): { color: string; label: string } => {
    if (ms < 50) return { color: '#059669', label: 'excellent' };
    if (ms < 100) return { color: '#16a34a', label: 'good' };
    if (ms < 200) return { color: '#d97706', label: 'moderate' };
    return { color: '#dc2626', label: 'slow' };
  };

  // Format latency display
  const formatLatency = (ms: number) => {
    if (ms < 1) return '<1ms';
    return `${ms}ms`;
  };

  // Format "last updated" time
  const formatLastUpdated = (date: Date | null | undefined): string => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    
    if (diffSec < 5) return 'Just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    return `${Math.floor(diffSec / 3600)}h ago`;
  };

  // Render a service row
  const renderServiceRow = (
    label: string,
    service: ServiceHealth,
    IconComponent: React.ComponentType<{ size: number; style: React.CSSProperties }>,
    isLast: boolean = false
  ) => {
    const effectiveStatus = getEffectiveStatus(service);
    const latency = service?.latencyMs ?? 0;
    const latencyStyle = getLatencyStyle(latency);

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          marginBottom: isLast ? '0' : '8px',
          transition: 'background-color 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f8fafc';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#ffffff';
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '30px',
              height: '30px',
              borderRadius: '8px',
              backgroundColor: getIconBg(effectiveStatus),
              flexShrink: 0,
            }}
          >
            <IconComponent size={15} style={{ color: getIconColor(effectiveStatus) }} />
          </div>
          <div>
            <span
              style={{
                fontSize: '13px',
                fontWeight: '600',
                color: '#000000',
                display: 'block',
              }}
            >
              {label}
            </span>
            {effectiveStatus !== 'DOWN' && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '500',
                  color: latencyStyle.color,
                }}
              >
                {formatLatency(latency)} ({latencyStyle.label})
              </span>
            )}
            {effectiveStatus === 'DOWN' && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: '500',
                  color: '#dc2626',
                }}
              >
                Service unavailable
              </span>
            )}
          </div>
        </div>
        <span style={getStatusBadgeStyle(effectiveStatus)}>{effectiveStatus}</span>
      </div>
    );
  };

  return (
    <div
      style={{
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '10px',
              backgroundColor: '#dbeafe',
              flexShrink: 0,
            }}
          >
            <Server size={17} style={{ color: '#1d4ed8' }} />
          </div>
          <div>
            <h2
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: '#0f172a',
                margin: 0,
              }}
            >
              Infrastructure Health
            </h2>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#475569',
                margin: '2px 0 0 0',
              }}
            >
              Real-time service status • Updated {formatLastUpdated(lastUpdated)}
            </p>
          </div>
        </div>

        {/* Refresh Button */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              backgroundColor: isRefreshing ? '#f1f5f9' : '#ffffff',
              color: isRefreshing ? '#94a3b8' : '#475569',
              fontSize: '12px',
              fontWeight: '600',
              cursor: isRefreshing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              if (!isRefreshing) {
                e.currentTarget.style.backgroundColor = '#f1f5f9';
                e.currentTarget.style.borderColor = '#cbd5e1';
              }
            }}
            onMouseLeave={(e) => {
              if (!isRefreshing) {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }
            }}
          >
            <RefreshCw
              size={14}
              style={{
                animation: isRefreshing ? 'spin 1s linear infinite' : 'none',
              }}
            />
            {isRefreshing ? 'Checking...' : 'Refresh'}
          </button>
        )}
      </div>

      {/* Status Legend */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px',
          padding: '8px 12px',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e2e8f0',
        }}
      >
        <span style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>
          Status:
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#059669',
            }}
          />
          <span style={{ fontSize: '10px', fontWeight: '500', color: '#475569' }}>UP</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#d97706',
            }}
          />
          <span style={{ fontSize: '10px', fontWeight: '500', color: '#475569' }}>DEGRADED</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#dc2626',
            }}
          />
          <span style={{ fontSize: '10px', fontWeight: '500', color: '#475569' }}>DOWN</span>
        </div>
      </div>

      {/* Service Rows */}
      {renderServiceRow('API', api, Globe)}
      {renderServiceRow('Database', database, Database)}
      {renderServiceRow('Authentication', authentication, Shield, true)}

      {/* CSS for spin animation */}
      <style jsx global>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}