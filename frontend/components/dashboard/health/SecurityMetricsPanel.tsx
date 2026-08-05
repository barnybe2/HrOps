'use client';

import { Shield, KeyRound, Clock, Mail, AlertTriangle } from 'lucide-react';
import type { CardType } from '@/types/dashboard.types';

interface Props {
  mustChangePassword: number;
  expiringPasswords: number;
  unverifiedEmails: number;
  lockedAccounts: number;
  onCardClick?: (card: CardType) => void;
}

export default function SecurityMetricsPanel({
  mustChangePassword,
  expiringPasswords,
  unverifiedEmails,
  lockedAccounts,
  onCardClick,
}: Props) {
  const handleClick = (card: CardType) => {
    if (onCardClick) {
      onCardClick(card);
    }
  };

  const getAlertLevel = (count: number, thresholds: { warn: number; danger: number }) => {
    if (count >= thresholds.danger) return 'danger';
    if (count >= thresholds.warn) return 'warning';
    return 'normal';
  };

  const getAlertStyles = (level: 'normal' | 'warning' | 'danger') => {
    switch (level) {
      case 'danger':
        return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626' };
      case 'warning':
        return { bg: '#fffbeb', border: '#fde68a', text: '#d97706' };
      default:
        return { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a' };
    }
  };

  const metrics = [
    {
      key: 'mustChangePassword' as CardType,
      label: 'Must Change Password',
      value: mustChangePassword,
      icon: KeyRound,
      iconBg: '#fee2e2',
      iconColor: '#dc2626',
      thresholds: { warn: 5, danger: 10 },
      description: 'Users required to change password',
    },
    {
      key: 'expiringPasswords' as CardType,
      label: 'Expiring Soon',
      value: expiringPasswords,
      icon: Clock,
      iconBg: '#fef3c7',
      iconColor: '#d97706',
      thresholds: { warn: 3, danger: 10 },
      description: 'Passwords expiring in 7 days',
    },
    {
      key: 'unverifiedEmails' as CardType,
      label: 'Unverified Emails',
      value: unverifiedEmails,
      icon: Mail,
      iconBg: '#dbeafe',
      iconColor: '#1d4ed8',
      thresholds: { warn: 5, danger: 20 },
      description: 'Users with unverified email',
    },
    {
      key: 'lockedAccounts' as CardType,
      label: 'Locked Accounts',
      value: lockedAccounts,
      icon: AlertTriangle,
      iconBg: '#fee2e2',
      iconColor: '#dc2626',
      thresholds: { warn: 1, danger: 5 },
      description: 'Accounts locked due to failed attempts',
    },
  ];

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
          alignItems: 'center',
          gap: '10px',
          marginBottom: '16px',
          paddingBottom: '14px',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            backgroundColor: '#fee2e2',
            flexShrink: 0,
          }}
        >
          <Shield size={17} style={{ color: '#dc2626' }} />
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
            Security Alerts
          </h2>
          <p
            style={{
              fontSize: '12px',
              fontWeight: '500',
              color: '#475569',
              margin: '2px 0 0 0',
            }}
          >
            Issues requiring attention
          </p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px',
        }}
      >
        {metrics.map((metric) => {
          const alertLevel = getAlertLevel(metric.value, metric.thresholds);
          const alertStyles = getAlertStyles(alertLevel);
          const IconComponent = metric.icon;

          return (
            <div
              key={metric.key}
              onClick={() => handleClick(metric.key)}
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: `1px solid ${alertStyles.border}`,
                backgroundColor: alertStyles.bg,
                cursor: onCardClick ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (onCardClick) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    flexShrink: 0,
                  }}
                >
                  <IconComponent size={16} style={{ color: metric.iconColor }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: '10px',
                      fontWeight: '600',
                      color: '#64748b',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      margin: 0,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {metric.label}
                  </p>
                  <p
                    style={{
                      fontSize: '20px',
                      fontWeight: '800',
                      color: alertStyles.text,
                      margin: '2px 0 0 0',
                      lineHeight: 1,
                    }}
                  >
                    {metric.value.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}