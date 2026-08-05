'use client';

import {
  Server,
  Activity,
  Clock,
  Cpu,
  HardDrive,
  Globe,
  Database,
  Shield,
  Zap,
  RefreshCw,
} from 'lucide-react';
import type { SystemInfo, InfrastructureHealth, ServiceStatus } from '@/types/dashboard.types';

interface Props {
  system: SystemInfo;
  infrastructure: InfrastructureHealth;
}

export default function SystemInfoPanel({ system, infrastructure }: Props) {
  // Format uptime
  const formatUptime = (seconds: number): string => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  // Format memory
  const formatMemory = (mb: number): string => {
    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(1)} GB`;
    }
    return `${mb} MB`;
  };

  // Format timestamp
  const formatLastChecked = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  // Get status color
  const getStatusColor = (status: ServiceStatus) => {
    switch (status) {
      case 'UP':
        return { bg: '#dcfce7', text: '#16a34a', border: '#bbf7d0', dot: '#22c55e' };
      case 'DEGRADED':
        return { bg: '#fef3c7', text: '#d97706', border: '#fde68a', dot: '#f59e0b' };
      case 'DOWN':
        return { bg: '#fee2e2', text: '#dc2626', border: '#fecaca', dot: '#ef4444' };
      default:
        return { bg: '#f1f5f9', text: '#64748b', border: '#e2e8f0', dot: '#94a3b8' };
    }
  };

  // Get usage color based on percentage
  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return '#dc2626';
    if (percentage >= 70) return '#d97706';
    return '#16a34a';
  };

  // Get environment badge color
  const getEnvColor = (env: string) => {
    switch (env.toLowerCase()) {
      case 'production':
        return { bg: '#dcfce7', text: '#16a34a', border: '#bbf7d0' };
      case 'staging':
        return { bg: '#fef3c7', text: '#d97706', border: '#fde68a' };
      default:
        return { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' };
    }
  };

  const envColors = getEnvColor(system.environment);

  return (
    <div
      style={{
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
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
              System Status
            </h2>
            <p
              style={{
                fontSize: '12px',
                fontWeight: '500',
                color: '#475569',
                margin: '2px 0 0 0',
              }}
            >
              Real-time metrics
            </p>
          </div>
        </div>

        {/* Live Indicator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '9999px',
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#22c55e',
              animation: 'pulse 2s infinite',
            }}
          />
          <span style={{ fontSize: '10px', fontWeight: '700', color: '#16a34a' }}>
            LIVE
          </span>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Service Status Section */}
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <p
            style={{
              fontSize: '10px',
              fontWeight: '700',
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              margin: '0 0 10px 0',
            }}
          >
            Service Health
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* API Status */}
            {(() => {
              const colors = getStatusColor(infrastructure.api.status);
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: colors.bg,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={14} style={{ color: colors.text }} />
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                      API Server
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: colors.dot,
                      }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: '700', color: colors.text }}>
                      {infrastructure.api.status}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Database Status */}
            {(() => {
              const colors = getStatusColor(infrastructure.database.status);
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: colors.bg,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Database size={14} style={{ color: colors.text }} />
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                      Database
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>
                      {infrastructure.database.latencyMs}ms
                    </span>
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: colors.dot,
                      }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: '700', color: colors.text }}>
                      {infrastructure.database.status}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Auth Status */}
            {(() => {
              const colors = getStatusColor(infrastructure.authentication.status);
              return (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: colors.bg,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Shield size={14} style={{ color: colors.text }} />
                    <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                      Authentication
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10px', color: '#64748b' }}>
                      {infrastructure.authentication.latencyMs}ms
                    </span>
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: colors.dot,
                      }}
                    />
                    <span style={{ fontSize: '11px', fontWeight: '700', color: colors.text }}>
                      {infrastructure.authentication.status}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Resource Usage Section */}
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <p
            style={{
              fontSize: '10px',
              fontWeight: '700',
              color: '#64748b',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              margin: '0 0 10px 0',
            }}
          >
            Resource Usage
          </p>

          {/* CPU Usage */}
          <div style={{ marginBottom: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Cpu size={14} style={{ color: '#64748b' }} />
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  CPU ({system.cpuUsage.cores} cores)
                </span>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: getUsageColor(system.cpuUsage.percentage),
                }}
              >
                {system.cpuUsage.percentage}%
              </span>
            </div>
            <div
              style={{
                height: '8px',
                backgroundColor: '#e2e8f0',
                borderRadius: '4px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(system.cpuUsage.percentage, 100)}%`,
                  backgroundColor: getUsageColor(system.cpuUsage.percentage),
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <p style={{ fontSize: '10px', color: '#64748b', margin: '4px 0 0 0' }}>
              Load: {system.cpuUsage.loadAverage.join(' / ')}
            </p>
          </div>

          {/* Memory Usage */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HardDrive size={14} style={{ color: '#64748b' }} />
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  Memory
                </span>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: '700',
                  color: getUsageColor(system.memoryUsage.percentage),
                }}
              >
                {system.memoryUsage.percentage}%
              </span>
            </div>
            <div
              style={{
                height: '8px',
                backgroundColor: '#e2e8f0',
                borderRadius: '4px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(system.memoryUsage.percentage, 100)}%`,
                  backgroundColor: getUsageColor(system.memoryUsage.percentage),
                  borderRadius: '4px',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <p style={{ fontSize: '10px', color: '#64748b', margin: '4px 0 0 0' }}>
              {formatMemory(system.memoryUsage.used)} / {formatMemory(system.memoryUsage.total)} (Free: {formatMemory(system.memoryUsage.free)})
            </p>
          </div>
        </div>

        {/* Server Info */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
          }}
        >
          {/* Environment */}
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: envColors.bg,
              border: `1px solid ${envColors.border}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
              <Zap size={10} style={{ color: envColors.text }} />
              <span style={{ fontSize: '9px', fontWeight: '600', color: envColors.text, textTransform: 'uppercase' }}>
                Environment
              </span>
            </div>
            <p style={{ fontSize: '13px', fontWeight: '700', color: envColors.text, margin: 0 }}>
              {system.environment.toUpperCase()}
            </p>
          </div>

          {/* Version */}
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
              <Activity size={10} style={{ color: '#16a34a' }} />
              <span style={{ fontSize: '9px', fontWeight: '600', color: '#16a34a', textTransform: 'uppercase' }}>
                Version
              </span>
            </div>
            <p style={{ fontSize: '13px', fontWeight: '700', color: '#16a34a', margin: 0 }}>
              v{system.version}
            </p>
          </div>

          {/* Uptime */}
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: '#fef3c7',
              border: '1px solid #fde68a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
              <Clock size={10} style={{ color: '#d97706' }} />
              <span style={{ fontSize: '9px', fontWeight: '600', color: '#d97706', textTransform: 'uppercase' }}>
                Uptime
              </span>
            </div>
            <p style={{ fontSize: '13px', fontWeight: '700', color: '#d97706', margin: 0 }}>
              {formatUptime(system.uptime)}
            </p>
          </div>

          {/* Node.js */}
          <div
            style={{
              padding: '10px',
              borderRadius: '8px',
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
              <Server size={10} style={{ color: '#475569' }} />
              <span style={{ fontSize: '9px', fontWeight: '600', color: '#475569', textTransform: 'uppercase' }}>
                Node.js
              </span>
            </div>
            <p style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a', margin: 0 }}>
              {system.nodeVersion}
            </p>
          </div>
        </div>
      </div>

      {/* CSS for pulse animation */}
      <style jsx global>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}