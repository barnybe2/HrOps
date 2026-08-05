'use client';

import { Users, MonitorSmartphone, Smartphone, Clock } from 'lucide-react';
import type { CardType } from '@/types/dashboard.types';

interface Props {
  totalActive: number;
  rememberMeSessions: number;
  regularSessions: number;
  onCardClick?: (card: CardType) => void;
}

export default function SessionMetricsPanel({
  totalActive,
  rememberMeSessions,
  regularSessions,
  onCardClick,
}: Props) {
  const handleClick = () => {
    if (onCardClick) {
      onCardClick('activeSessions');
    }
  };

  const rememberMePercentage =
    totalActive > 0 ? Math.round((rememberMeSessions / totalActive) * 100) : 0;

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
            backgroundColor: '#dbeafe',
            flexShrink: 0,
          }}
        >
          <Users size={17} style={{ color: '#1d4ed8' }} />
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
            Active Sessions
          </h2>
          <p
            style={{
              fontSize: '12px',
              fontWeight: '500',
              color: '#475569',
              margin: '2px 0 0 0',
            }}
          >
            Current user sessions
          </p>
        </div>
      </div>

      {/* Total Sessions - Clickable */}
      <div
        onClick={handleClick}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          borderRadius: '10px',
          backgroundColor: '#f0f9ff',
          border: '1px solid #bae6fd',
          marginBottom: '12px',
          cursor: onCardClick ? 'pointer' : 'default',
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          if (onCardClick) {
            e.currentTarget.style.backgroundColor = '#e0f2fe';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#f0f9ff';
          e.currentTarget.style.transform = 'translateY(0)';
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <p
            style={{
              fontSize: '36px',
              fontWeight: '800',
              color: '#0369a1',
              margin: 0,
              lineHeight: 1,
            }}
          >
            {totalActive.toLocaleString()}
          </p>
          <p
            style={{
              fontSize: '12px',
              fontWeight: '600',
              color: '#0284c7',
              margin: '4px 0 0 0',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Total Active
          </p>
        </div>
      </div>

      {/* Session Breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '10px',
        }}
      >
        {/* Remember Me Sessions */}
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: '#fef3c7',
            border: '1px solid #fde68a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Clock size={14} style={{ color: '#d97706' }} />
            <span
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#92400e',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Remember Me
            </span>
          </div>
          <p
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: '#d97706',
              margin: 0,
              lineHeight: 1,
            }}
          >
            {rememberMeSessions.toLocaleString()}
          </p>
          <p
            style={{
              fontSize: '10px',
              fontWeight: '500',
              color: '#92400e',
              margin: '4px 0 0 0',
            }}
          >
            {rememberMePercentage}% of total
          </p>
        </div>

        {/* Regular Sessions */}
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: '#dcfce7',
            border: '1px solid #bbf7d0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <MonitorSmartphone size={14} style={{ color: '#16a34a' }} />
            <span
              style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#166534',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Regular
            </span>
          </div>
          <p
            style={{
              fontSize: '22px',
              fontWeight: '800',
              color: '#16a34a',
              margin: 0,
              lineHeight: 1,
            }}
          >
            {regularSessions.toLocaleString()}
          </p>
          <p
            style={{
              fontSize: '10px',
              fontWeight: '500',
              color: '#166534',
              margin: '4px 0 0 0',
            }}
          >
            {100 - rememberMePercentage}% of total
          </p>
        </div>
      </div>
    </div>
  );
}